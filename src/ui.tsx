import React, { useRef, useState } from 'react';
import type { ServiceId } from './data';

/* ---------------------------------------------------------------- service icons */

const PATHS: Record<ServiceId, React.ReactNode> = {
    cannula: <><path d="M4 20 14 10" /><path d="M12 4l8 8" /><path d="M9 7l8 8" /><path d="M17 15l3-3" /></>,
    iv: <><rect x="8" y="3" width="8" height="10" rx="2" /><path d="M12 13v6" /><path d="M9 19h6" /><path d="M10 6h4" /></>,
    injection: <><path d="M3 21l4-1 9-9-3-3-9 9z" /><path d="M14 5l5 5" /><path d="M17 3l4 4" /><path d="M8 14l2 2" /></>,
    catheter: <><path d="M4 5v6a5 5 0 0 0 5 5h6a4 4 0 0 1 4 4" /><circle cx="4" cy="4" r="1.4" /><path d="M13 12v4" /></>,
    dressing: <><rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)" /><circle cx="9.6" cy="14.4" r="0.7" /><circle cx="11.4" cy="12.6" r="0.7" /><circle cx="13.2" cy="10.8" r="0.7" /></>,
    blood: <><path d="M9 3h6" /><path d="M10 3v13a3 3 0 0 0 3 3h1a3 3 0 0 0 3-3V6" /><path d="M13 3v13" /><path d="M17 21h-4" /></>,
    stitches: <><circle cx="7" cy="7" r="2.6" /><circle cx="17" cy="7" r="2.6" /><path d="M9 8.5 15 19" /><path d="M15 8.5 9 19" /></>,
    vitals: <><path d="M3 12h3l2-5 3 10 2.5-6 2 3h5" /></>,
};

export function ServiceIcon({ id, size = 22 }: { id: ServiceId; size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{PATHS[id]}</svg>;
}

/* ---------------------------------------------------------------- small parts */

export function Avatar({ name, tone = 'teal', size = 44 }: { name: string; tone?: 'teal' | 'red' | 'ink'; size?: number }) {
    const parts = name.replace(/^(د\.|أ\.)\s*/, '').split(/\s+/).filter(Boolean);
    const initials = (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '');
    return <span className={`med-avatar med-avatar-${tone}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{initials}</span>;
}

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
    const percent = Math.max(0, Math.min(100, (value / 5) * 100));
    const star = 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9z';
    return (
        <span className="med-stars" dir="ltr">
            <span className="med-stars-track" style={{ width: size * 5 + 4 * 2 }}>
                {[0, 1, 2, 3, 4].map((index) => (
                    <svg key={index} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={star} fill="none" stroke="var(--ds-ink-4)" strokeWidth="1.4" /></svg>
                ))}
                <span className="med-stars-fill" style={{ width: `${percent}%` }}>
                    {[0, 1, 2, 3, 4].map((index) => (
                        <svg key={index} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={star} fill="#d8b76a" /></svg>
                    ))}
                </span>
            </span>
            <span className="med-stars-value"><bdi>{value.toFixed(1)}</bdi>{typeof count === 'number' ? <span className="med-stars-count"> ({count})</span> : null}</span>
        </span>
    );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (next: number) => void }) {
    return (
        <div className="med-star-picker" role="group" aria-label="تقييم الخدمة">
            {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" className={`med-star-btn${star <= value ? ' is-on' : ''}`} aria-pressed={star <= value} aria-label={`${star} من 5`} onClick={() => onChange(star)}>
                    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9z" fill={star <= value ? '#d8b76a' : 'none'} stroke={star <= value ? '#d8b76a' : 'var(--ds-ink-4)'} strokeWidth="1.4" /></svg>
                </button>
            ))}
        </div>
    );
}

export function Toggle({ label, checked, onChange, tone = 'teal' }: { label: string; checked: boolean; onChange: (next: boolean) => void; tone?: 'teal' | 'red' }) {
    return (
        <button type="button" role="switch" aria-checked={checked} className={`med-toggle med-toggle-${tone}${checked ? ' is-on' : ''}`} onClick={() => onChange(!checked)}>
            <span className="med-toggle-track" aria-hidden="true"><span className="med-toggle-knob" /></span>
            <span className="med-toggle-label">{label}</span>
        </button>
    );
}

export function Field({ label, value, onChange, placeholder, multiline, hint, inputMode, dir }: { label: string; value: string; onChange: (next: string) => void; placeholder?: string; multiline?: boolean; hint?: string; inputMode?: 'text' | 'tel'; dir?: 'ltr' | 'rtl' }) {
    const shared = { value, placeholder, dir, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value) };
    return (
        <label className="med-field">
            <span className="med-field-label">{label}</span>
            {multiline ? <textarea rows={3} {...shared} /> : <input type="text" inputMode={inputMode} {...shared} />}
            {hint ? <span className="med-field-hint">{hint}</span> : null}
        </label>
    );
}

/** Reads a picked image, shrinks it for display, and hands back a data URL. Session only. */
export function PhotoUpload({ label, hint, value, onChange }: { label: string; hint: string; value: string | null; onChange: (next: string | null) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const read = async (file: File) => {
        setBusy(true);
        setError('');
        try {
            const dataUrl = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(new Error('read'));
                reader.readAsDataURL(file);
            });
            const shrunk = await new Promise<string>((resolve) => {
                const image = new Image();
                image.onload = () => {
                    try {
                        const scale = Math.min(1, 760 / Math.max(image.width, image.height));
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(image.width * scale));
                        canvas.height = Math.max(1, Math.round(image.height * scale));
                        const context = canvas.getContext('2d');
                        if (!context) return resolve(dataUrl);
                        context.drawImage(image, 0, 0, canvas.width, canvas.height);
                        resolve(canvas.toDataURL('image/jpeg', 0.72));
                    } catch {
                        resolve(dataUrl);
                    }
                };
                image.onerror = () => resolve(dataUrl);
                image.src = dataUrl;
            });
            onChange(shrunk);
        } catch {
            setError('مقدرناش نقرا الصورة، جرّب صورة تانية.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="med-upload">
            <div className="med-upload-head">
                <span className="med-field-label">{label}</span>
                <span className="med-upload-hint">{hint}</span>
            </div>
            {value ? (
                <div className="med-upload-preview">
                    <img src={value} alt={`${label} المرفوعة`} />
                    <div className="med-upload-actions">
                        <button type="button" className="med-btn med-btn-ghost" onClick={() => input.current?.click()}>{busy ? 'بيتحمّل…' : 'غيّر الصورة'}</button>
                        <button type="button" className="med-btn med-btn-ghost med-btn-danger-text" onClick={() => onChange(null)}>امسحها</button>
                    </div>
                </div>
            ) : (
                <button type="button" className="med-upload-drop" onClick={() => input.current?.click()}>{busy ? 'بيتحمّل…' : 'ارفع صورة'}<span>JPG أو PNG من كاميرا الموبايل</span></button>
            )}
            <input ref={input} type="file" accept="image/*" className="med-visually-hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void read(file); event.target.value = ''; }} />
            {error ? <p className="med-error">{error}</p> : null}
        </div>
    );
}

export function Badge({ children, tone = 'teal' }: { children: React.ReactNode; tone?: 'teal' | 'red' | 'muted' }) {
    return <span className={`med-badge med-badge-${tone}`}>{children}</span>;
}

export function Note({ children }: { children: React.ReactNode }) {
    return <p className="med-note">{children}</p>;
}
