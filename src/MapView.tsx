import React, { useEffect, useMemo, useRef, useState } from 'react';
import { project, unproject, type LatLon } from './geo';

export type MapPin = {
    id: string;
    lat: number;
    lon: number;
    kind: 'patient' | 'provider' | 'selected';
    label?: string;
    onClick?: () => void;
};

const TILE = 256;
const BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile';
const LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile';

const tileCache = new Map<string, string>();

function TileImage({ url, left, top, onFail }: { url: string; left: number; top: number; onFail: () => void }) {
    const [src, setSrc] = useState<string | null>(() => tileCache.get(url) ?? null);
    useEffect(() => {
        if (src) return;
        let live = true;
        fetch(url, { mode: 'cors' })
            .then((response) => {
                if (!response.ok) throw new Error(String(response.status));
                return response.blob();
            })
            .then((blob) => {
                const objectUrl = URL.createObjectURL(blob);
                tileCache.set(url, objectUrl);
                if (live) setSrc(objectUrl);
            })
            .catch(() => { if (live) onFail(); });
        return () => { live = false; };
    }, [url, src]);
    if (!src) return null;
    return <img className="med-map-tile" src={src} alt="" aria-hidden="true" draggable={false} style={{ left, top }} />;
}

export function MapView({
    center,
    zoom: initialZoom = 13,
    height = 220,
    pins,
    onPick,
    controls = false,
    interactive = false,
    caption,
    fitCount = 0,
    minZoom = 12,
}: {
    center: LatLon;
    zoom?: number;
    height?: number;
    pins: MapPin[];
    onPick?: (point: LatLon) => void;
    controls?: boolean;
    interactive?: boolean;
    caption?: string;
    fitCount?: number;
    minZoom?: number;
}) {
    const box = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [manualZoom, setManualZoom] = useState<number | null>(null);
    const [tilesFailed, setTilesFailed] = useState(false);

    useEffect(() => { setManualZoom(null); }, [initialZoom, center.lat, center.lon]);

    useEffect(() => {
        const element = box.current;
        if (!element) return;
        setWidth(element.clientWidth);
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // A static render has no layout, so fall back to a phone-width column until the box is measured.
    const surfaceWidth = width || 342;

    // Zoom out until the nearest pins fit, so a map of the city is not just the pin you are standing on.
    const fittedZoom = useMemo(() => {
        const considered = fitCount > 0 ? pins.slice(0, fitCount + 1) : pins;
        if (considered.length < 2) return initialZoom;
        for (let candidate = initialZoom; candidate >= minZoom; candidate -= 1) {
            const middle = project(center, candidate);
            const fits = considered.every((pin) => {
                const pixel = project(pin, candidate);
                return Math.abs(pixel.x - middle.x) <= surfaceWidth / 2 - 22 && Math.abs(pixel.y - middle.y) <= height / 2 - 22;
            });
            if (fits) return candidate;
        }
        return minZoom;
    }, [pins, center.lat, center.lon, initialZoom, surfaceWidth, height, fitCount, minZoom]);

    const zoom = manualZoom ?? fittedZoom;

    const view = useMemo(() => {
        const middle = project(center, zoom);
        const originX = middle.x - surfaceWidth / 2;
        const originY = middle.y - height / 2;
        const tiles: { key: string; z: number; x: number; y: number; left: number; top: number }[] = [];
        {
            const firstX = Math.floor(originX / TILE);
            const lastX = Math.floor((originX + surfaceWidth) / TILE);
            const firstY = Math.floor(originY / TILE);
            const lastY = Math.floor((originY + height) / TILE);
            for (let x = firstX; x <= lastX; x += 1) {
                for (let y = firstY; y <= lastY; y += 1) {
                    tiles.push({ key: `${zoom}/${x}/${y}`, z: zoom, x, y, left: x * TILE - originX, top: y * TILE - originY });
                }
            }
        }
        return { originX, originY, tiles };
    }, [center.lat, center.lon, zoom, surfaceWidth, height]);

    const pinPosition = (pin: MapPin) => {
        const pixel = project(pin, zoom);
        return { left: pixel.x - view.originX, top: pixel.y - view.originY };
    };

    const metersPerPixel = (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) / 2 ** zoom;
    const scaleKm = Math.round((88 * metersPerPixel) / 100) / 10;

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
        if (!onPick) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const pixel = { x: view.originX + (event.clientX - rect.left), y: view.originY + (event.clientY - rect.top) };
        onPick(unproject(pixel, zoom));
    };

    return (
        <div className={`med-map${interactive ? ' is-interactive' : ''}`}>
            <div ref={box} className="med-map-surface" style={{ height }} onClick={handleClick} role={onPick ? 'button' : undefined} tabIndex={onPick ? 0 : undefined} aria-label={onPick ? 'اضغط على الخريطة لتحديد الموقع' : undefined}>
                {!tilesFailed
                    ? view.tiles.map((tile) => (
                        <React.Fragment key={tile.key}>
                            <TileImage url={`${BASE}/${tile.z}/${tile.y}/${tile.x}`} left={tile.left} top={tile.top} onFail={() => setTilesFailed(true)} />
                            <TileImage url={`${LABELS}/${tile.z}/${tile.y}/${tile.x}`} left={tile.left} top={tile.top} onFail={() => undefined} />
                        </React.Fragment>
                    ))
                    : <div className="med-map-fallback" aria-hidden="true" />}

                {pins.map((pin) => {
                    const position = pinPosition(pin);
                    const style = { left: position.left, top: position.top };
                    if (pin.kind === 'patient') {
                        return (
                            <span key={pin.id} className="med-pin med-pin-patient" style={style}>
                                <span className="med-pin-halo" aria-hidden="true" />
                                <span className="med-pin-dot" aria-hidden="true" />
                                <span className="med-pin-tag">موقعك</span>
                            </span>
                        );
                    }
                    const className = `med-pin med-pin-provider${pin.kind === 'selected' ? ' is-selected' : ''}`;
                    if (pin.onClick) {
                        return <button key={pin.id} type="button" className={className} style={style} onClick={(event) => { event.stopPropagation(); pin.onClick?.(); }} aria-label={pin.label}>{pin.label}</button>;
                    }
                    return <span key={pin.id} className={className} style={style}>{pin.label}</span>;
                })}

                {controls ? (
                    <div className="med-map-zoom" onClick={(event) => event.stopPropagation()}>
                        <button type="button" onClick={() => setManualZoom(Math.min(16, zoom + 1))} aria-label="تقرّب">+</button>
                        <button type="button" onClick={() => setManualZoom(Math.max(10, zoom - 1))} aria-label="تبعّد">−</button>
                    </div>
                ) : null}

                <span className="med-map-scale" dir="ltr"><span className="med-map-scale-bar" />{scaleKm} km</span>
                <span className="med-map-credit" dir="ltr">© Esri, HERE, Garmin, © OpenStreetMap</span>
            </div>
            {tilesFailed ? <p className="med-map-note">الخريطة مش محمّلة على الشبكة دي، والمسافات محسوبة من الإحداثيات.</p> : null}
            {caption ? <p className="med-map-caption">{caption}</p> : null}
        </div>
    );
}
