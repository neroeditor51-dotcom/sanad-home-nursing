export type LatLon = { lat: number; lon: number };

const toRad = (value: number) => (value * Math.PI) / 180;

/** Great-circle distance in kilometres. */
export function haversineKm(a: LatLon, b: LatLon): number {
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Minutes until the provider reaches the patient: preparation plus travel at the provider's city speed. */
export function etaMinutes(distanceKm: number, provider: { speed: number; prep: number }, emergency: boolean): number {
    const prep = emergency ? Math.min(provider.prep, 4) : provider.prep;
    const speed = emergency ? provider.speed * 1.15 : provider.speed;
    return Math.max(4, Math.round(prep + (distanceKm / speed) * 60));
}

export function formatKm(km: number): string {
    if (km < 1) return `${Math.round(km * 1000)} متر`;
    return `${km.toFixed(1)} كم`;
}

export function formatEta(minutes: number): string {
    if (minutes < 60) return `${minutes} دقيقة`;
    const rest = minutes % 60;
    if (minutes < 120) return rest ? `ساعة و${rest} دقيقة` : 'ساعة';
    if (minutes < 180) return rest ? `ساعتين و${rest} دقيقة` : 'ساعتين';
    return 'أكتر من 3 ساعات';
}

/** Web Mercator world pixel position at a zoom level, on a 256px tile grid. */
export function project(point: LatLon, zoom: number): { x: number; y: number } {
    const n = 2 ** zoom;
    const x = ((point.lon + 180) / 360) * n * 256;
    const lat = Math.max(-85.05, Math.min(85.05, point.lat));
    const y = ((1 - Math.log(Math.tan(toRad(lat)) + 1 / Math.cos(toRad(lat))) / Math.PI) / 2) * n * 256;
    return { x, y };
}

export function unproject(pixel: { x: number; y: number }, zoom: number): LatLon {
    const n = 2 ** zoom;
    const lon = (pixel.x / (n * 256)) * 360 - 180;
    const y = 0.5 - pixel.y / (n * 256);
    const lat = 90 - (360 * Math.atan(Math.exp(-y * 2 * Math.PI))) / Math.PI;
    return { lat, lon };
}

/** The nearest listed area to a point, so a tapped map still reads as a familiar neighbourhood. */
export function nearestAreaName(point: LatLon, areas: { name: string; lat: number; lon: number }[]): string {
    let best = areas[0];
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const area of areas) {
        const distance = haversineKm(point, area);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = area;
        }
    }
    return best?.name ?? '';
}
