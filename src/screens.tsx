import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from '@instinct/files';
import { AREAS, DEMO_REQUESTS, PATIENT_DEFAULT, PROVIDERS, SERVICES, serviceById, type ServiceId } from './data';
import { etaMinutes, formatEta, formatKm, haversineKm, nearestAreaName } from './geo';
import { MapView, type MapPin } from './MapView';
import { bookingStatusLabel, useApp, type Booking, type BookingStatus } from './state';
import { providerById, rankProviders, selfAsProvider, sinceText, type Ranked } from './logic';
import { Avatar, Badge, Field, Note, PhotoUpload, ServiceIcon, StarPicker, Stars, Toggle } from './ui';

/* ------------------------------------------------------------------ shared parts */

function useLocate(onFound: (point: { lat: number; lon: number }) => void) {
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const locate = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setMessage('المتصفح ده مش بيسمح بتحديد الموقع. اختار منطقتك أو دوس على الخريطة.');
            return;
        }
        setBusy(true);
        setMessage('');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setBusy(false);
                onFound({ lat: position.coords.latitude, lon: position.coords.longitude });
                setMessage('خدنا موقعك من المتصفح.');
            },
            () => {
                setBusy(false);
                setMessage('مقدرناش نوصل لموقعك من المتصفح. اختار منطقتك من القايمة أو دوس على الخريطة.');
            },
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
        );
    };
    return { locate, message, busy };
}

export function EmergencyBar() {
    const { emergency, setEmergency } = useApp();
    if (!emergency) return null;
    return (
        <div className="med-emergency-bar" role="status">
            <span className="med-pulse" aria-hidden="true" />
            <span className="med-emergency-bar-text">وضع الطوارئ شغال: أقرب المقدمين المتاحين بأسرع وصول.</span>
            <button type="button" className="med-link-btn" onClick={() => setEmergency(false)}>إلغاء</button>
        </div>
    );
}

function LocationPicker({ value, onChange }: { value: { lat: number; lon: number; area: string }; onChange: (next: { lat: number; lon: number; area: string }) => void }) {
    const { locate, message, busy } = useLocate((point) => onChange({ ...point, area: nearestAreaName(point, AREAS) }));
    return (
        <div className="med-picker">
            <MapView
                center={value}
                pins={[{ id: 'me', lat: value.lat, lon: value.lon, kind: 'patient' }]}
                onPick={(point) => onChange({ ...point, area: nearestAreaName(point, AREAS) })}
                controls
                interactive
                height={230}
                caption="دوس على الخريطة تحدد مكانك بالظبط، أو اختار منطقتك من تحت."
            />
            <div className="med-chips med-chips-wrap">
                {AREAS.map((area) => (
                    <button key={area.name} type="button" className={`med-chip${area.name === value.area ? ' is-on' : ''}`} aria-pressed={area.name === value.area} onClick={() => onChange({ lat: area.lat, lon: area.lon, area: area.name })}>
                        {area.name}
                    </button>
                ))}
            </div>
            <button type="button" className="med-btn med-btn-secondary" onClick={locate} disabled={busy}>{busy ? 'بندوّر على موقعك…' : 'استخدم موقعي الحالي'}</button>
            <p className="med-meta">المنطقة المختارة: <bdi>{value.area}</bdi> · <bdi>{value.lat.toFixed(4)}, {value.lon.toFixed(4)}</bdi></p>
            {message ? <p className="med-note">{message}</p> : null}
        </div>
    );
}

function ProviderCard({ provider, emergency, selected, onSelect }: { provider: Ranked; emergency: boolean; selected: boolean; onSelect: () => void }) {
    const navigate = useNavigate();
    const { setProviderId, setServiceId, serviceId } = useApp();
    const open = () => { setProviderId(provider.id); navigate('/provider'); };
    return (
        <article className={`med-prov${selected ? ' is-selected' : ''}${emergency ? ' is-urgent' : ''}`}>
            <button type="button" className="med-prov-head" onClick={open}>
                <Avatar name={provider.name} tone={emergency ? 'red' : 'teal'} />
                <span className="med-prov-id">
                    <span className="med-prov-name">
                        {provider.name}
                        {provider.isSelf ? <Badge tone="muted">أنت</Badge> : null}
                        {emergency ? <Badge tone="red">استجابة فورية</Badge> : null}
                    </span>
                    <span className="med-prov-role">{provider.role}{provider.years ? ` · ${provider.years} سنين خبرة` : ''}</span>
                    <span className="med-prov-rate">
                        {provider.rating ? <Stars value={provider.rating.value} count={provider.rating.count} /> : <span className="med-meta">لسه مفيش تقييمات</span>}
                        <span className="med-meta">{provider.area}</span>
                    </span>
                </span>
            </button>
            <dl className="med-prov-stats">
                <div><dt>المسافة منك</dt><dd>{formatKm(provider.distanceKm)}</dd></div>
                <div><dt>{emergency ? 'أسرع وصول' : 'وقت الوصول'}</dt><dd className={emergency ? 'is-red' : 'is-teal'}>{formatEta(provider.etaMin)}</dd></div>
                <div><dt>الحالة</dt><dd>{provider.available ? 'متاح الآن' : 'مش متاح'}</dd></div>
            </dl>
            <div className="med-prov-actions">
                <Link className={`med-btn ${emergency ? 'med-btn-emergency' : 'med-btn-primary'}`} to="/booking" onClick={() => { setProviderId(provider.id); if (serviceId && !provider.services[serviceId]) setServiceId(null); }}>
                    {emergency ? 'استدعاء' : 'احجز الزيارة'}
                </Link>
                <button type="button" className="med-btn med-btn-ghost" onClick={open}>التفاصيل</button>
            </div>
        </article>
    );
}

function ServiceChips({ value, onChange, counts }: { value: ServiceId | null; onChange: (next: ServiceId | null) => void; counts?: Record<string, number> }) {
    return (
        <div className="med-chips" role="group" aria-label="فلترة بالخدمة">
            <button type="button" className={`med-chip${value === null ? ' is-on' : ''}`} aria-pressed={value === null} onClick={() => onChange(null)}>كل الخدمات</button>
            {SERVICES.map((service) => (
                <button key={service.id} type="button" className={`med-chip${value === service.id ? ' is-on' : ''}`} aria-pressed={value === service.id} onClick={() => onChange(service.id)}>
                    {service.name}{counts ? <span className="med-chip-count"> {counts[service.id] ?? 0}</span> : null}
                </button>
            ))}
        </div>
    );
}

/* ------------------------------------------------------------------ home */

export function HomeScreen() {
    const { data, emergency, setEmergency, setServiceId } = useApp();
    const navigate = useNavigate();
    const ranked = useMemo(() => rankProviders(data, null, false), [data]);
    const nearest = ranked.slice(0, 3);
    const withinTen = ranked.filter((provider) => provider.distanceKm <= 10).length;

    const pins: MapPin[] = [
        { id: 'me', lat: data.patient.lat, lon: data.patient.lon, kind: 'patient' },
        ...nearest.map((provider, index) => ({ id: provider.id, lat: provider.lat, lon: provider.lon, kind: 'provider' as const, label: String(index + 1) })),
    ];

    return (
        <div className="med-screen">
            <section className="med-card med-loc">
                <div className="med-row-between">
                    <div>
                        <p className="med-eyebrow">موقعك الحالي</p>
                        <p className="med-loc-name">{data.patient.area}</p>
                    </div>
                    <Link className="med-btn med-btn-ghost med-btn-sm" to="/account">تغيير الموقع</Link>
                </div>
                <MapView center={data.patient} pins={pins} height={190} fitCount={3} />
                <p className="med-meta"><bdi>{withinTen}</bdi> مقدم خدمة في نطاق 10 كم منك، والأقرب على بعد <bdi>{formatKm(nearest[0]?.distanceKm ?? 0)}</bdi>.</p>
            </section>

            <button type="button" className={`med-emergency${emergency ? ' is-on' : ''}`} onClick={() => { setEmergency(true); navigate('/nearby'); }}>
                <span className="med-emergency-top">
                    <span className="med-pulse" aria-hidden="true" />
                    <span className="med-emergency-title">حالة طارئة؟</span>
                </span>
                <span className="med-emergency-sub">بنعرض لك أقرب الممرضين المتاحين بأسرع وقت وصول، والأولوية لهم على باقي الطلبات.</span>
                <span className="med-emergency-cta">استدعاء عاجل</span>
            </button>

            <section>
                <div className="med-row-between med-section-head">
                    <h2 className="med-h2">اختار الخدمة</h2>
                    <Link className="med-link" to="/services">كل الخدمات</Link>
                </div>
                <div className="med-service-grid">
                    {SERVICES.map((service) => {
                        const best = rankProviders(data, service.id, false)[0];
                        return (
                            <Link key={service.id} className="med-service" to="/nearby" onClick={() => { setServiceId(service.id); setEmergency(false); }}>
                                <span className="med-service-icon"><ServiceIcon id={service.id} /></span>
                                <span className="med-service-name">{service.name}</span>
                                <span className="med-service-meta">{best ? `أقرب مقدم ${formatKm(best.distanceKm)}` : 'مفيش مقدم متاح'}</span>
                            </Link>
                        );
                    })}
                </div>
            </section>

            <section>
                <div className="med-row-between med-section-head">
                    <h2 className="med-h2">الأقرب ليك</h2>
                    <Link className="med-link" to="/nearby">شوف الكل</Link>
                </div>
                <div className="med-list">
                    {nearest.map((provider) => <ProviderCard key={provider.id} provider={provider} emergency={false} selected={false} onSelect={() => undefined} />)}
                </div>
            </section>
        </div>
    );
}

/* ------------------------------------------------------------------ services */

export function ServicesScreen() {
    const { data, setServiceId, setEmergency } = useApp();
    const navigate = useNavigate();
    return (
        <div className="med-screen">
            <p className="med-lede">ثمان خدمات تمريض منزلية. اختار الخدمة، وهنعرض لك المقدمين اللي بيعملوها مرتبين بالمسافة من موقعك.</p>
            <ul className="med-service-list">
                {SERVICES.map((service) => {
                    const providers = rankProviders(data, service.id, false);
                    return (
                        <li key={service.id}>
                            <button type="button" className="med-service-row" onClick={() => { setServiceId(service.id); setEmergency(false); navigate('/nearby'); }}>
                                <span className="med-service-icon"><ServiceIcon id={service.id} size={20} /></span>
                                <span className="med-service-row-text">
                                    <span className="med-service-name">{service.name}</span>
                                    <span className="med-meta">{service.note} · حوالي {service.minutes} دقيقة</span>
                                </span>
                                <span className="med-service-row-count">
                                    <bdi>{providers.length}</bdi> مقدم
                                    {providers[0] ? <span className="med-meta">أقربهم {formatKm(providers[0].distanceKm)}</span> : <span className="med-meta">مش متاح دلوقتي</span>}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            <Note>الأسعار مش موجودة في النسخة دي، والدفع كاش أو محفظة اتشال بالكامل.</Note>
        </div>
    );
}

/* ------------------------------------------------------------------ nearby */

export function NearbyScreen() {
    const { data, emergency, setEmergency, serviceId, setServiceId, setProviderId } = useApp();
    const [selected, setSelected] = useState<string | null>(null);
    const navigate = useNavigate();
    const ranked = useMemo(() => rankProviders(data, serviceId, emergency), [data, serviceId, emergency]);
    const service = serviceById(serviceId);

    const offDuty = useMemo(() => PROVIDERS.filter((provider) => !provider.available && (serviceId ? Boolean(provider.services[serviceId]) : true)), [serviceId]);

    const counts = useMemo(() => {
        const result: Record<string, number> = {};
        for (const item of SERVICES) result[item.id] = rankProviders(data, item.id, emergency).length;
        return result;
    }, [data, emergency]);

    const pins: MapPin[] = [
        { id: 'me', lat: data.patient.lat, lon: data.patient.lon, kind: 'patient' },
        ...ranked.map((provider) => ({
            id: provider.id,
            lat: provider.lat,
            lon: provider.lon,
            kind: (selected === provider.id ? 'selected' : 'provider') as MapPin['kind'],
            label: String(ranked.indexOf(provider) + 1),
            onClick: () => setSelected(provider.id),
        })),
    ];

    return (
        <div className="med-screen">
            <div className="med-row-between med-section-head">
                <h2 className="med-h2">{emergency ? 'أقرب استجابة طارئة' : 'المقدمين القريبين منك'}</h2>
                <Toggle label="طارئ" tone="red" checked={emergency} onChange={(next) => { setEmergency(next); setSelected(null); }} />
            </div>

            <ServiceChips value={serviceId} onChange={(next) => { setServiceId(next); setSelected(null); }} counts={counts} />

            <p className="med-meta med-sort-line">
                {emergency
                    ? 'مرتبين بأسرع وقت وصول، والمتاحين للطوارئ بس.'
                    : service
                        ? `مرتبين بالمسافة من ${data.patient.area}، والخدمة: ${service.name}.`
                        : `مرتبين بالمسافة من ${data.patient.area}.`}
            </p>

            <MapView center={data.patient} pins={pins} height={230} fitCount={5} caption="الرقم على الخريطة هو ترتيب المقدم في القايمة." />

            {ranked.length === 0 ? (
                <div className="med-empty">
                    <p>مفيش مقدم متاح للخدمة دي دلوقتي.</p>
                    <p className="med-meta">جرّب تشيل فلتر الخدمة أو تقفل وضع الطوارئ، أو اختار خدمة تانية.</p>
                </div>
            ) : (
                <div className="med-list">
                    {ranked.map((provider) => (
                        <ProviderCard
                            key={provider.id}
                            provider={provider}
                            emergency={emergency}
                            selected={selected === provider.id}
                            onSelect={() => setSelected(provider.id)}
                        />
                    ))}
                </div>
            )}

            {serviceId ? (
                <button type="button" className="med-btn med-btn-secondary med-wide" onClick={() => { setServiceId(null); setSelected(null); }}>
                    شيل فلتر الخدمة
                </button>
            ) : null}
            {offDuty.length > 0 ? <p className="med-meta">{offDuty.length === 1 ? 'فيه مقدم واحد' : `فيه ${offDuty.length} مقدمين`} مش متاح دلوقتي ومش ظاهرين في القايمة.</p> : null}
            <Note>المسافات محسوبة من إحداثيات موقعك لموقع كل مقدم، ووقت الوصول تقديري على متوسط سرعة الحركة في القاهرة.</Note>
            <button type="button" className="med-visually-hidden" onClick={() => navigate('/')} aria-hidden="true" tabIndex={-1}>رجوع</button>
        </div>
    );
}

/* ------------------------------------------------------------------ provider detail */

export function ProviderScreen() {
    const { data, providerId, serviceId, setServiceId, emergency, setEmergency } = useApp();
    const navigate = useNavigate();
    const provider = providerById(data, providerId);

    if (!provider) {
        return (
            <div className="med-screen">
                <div className="med-empty">
                    <p>مفيش مقدم خدمة مختار.</p>
                    <Link className="med-btn med-btn-primary" to="/nearby">شوف المقدمين القريبين</Link>
                </div>
            </div>
        );
    }

    const offered = SERVICES.filter((service) => provider.services[service.id]);
    const effectiveService = serviceId && provider.services[serviceId] ? serviceId : offered[0]?.id ?? null;
    const distanceKm = haversineKm(data.patient, provider);
    const etaMin = etaMinutes(distanceKm, provider, emergency);
    const overall = provider.rating ?? null;

    return (
        <div className="med-screen">
            <Link className="med-back" to="/nearby">رجوع للقايمة</Link>

            <section className="med-card med-prov-hero">
                <div className="med-prov-hero-top">
                    <Avatar name={provider.name} size={56} tone={emergency ? 'red' : 'teal'} />
                    <div>
                        <h2 className="med-h2">{provider.name}</h2>
                        <p className="med-meta">{provider.role}{provider.years ? ` · ${provider.years} سنين خبرة` : ''}</p>
                        <p className="med-meta">{provider.area} · {provider.transport}</p>
                    </div>
                </div>
                {overall ? <Stars value={overall.value} count={overall.count} /> : <p className="med-meta">مفيش تقييمات لسه.</p>}
                <dl className="med-facts">
                    <div><dt>المسافة منك</dt><dd>{formatKm(distanceKm)}</dd></div>
                    <div><dt>{emergency ? 'أسرع وصول' : 'وقت الوصول'}</dt><dd className={emergency ? 'is-red' : 'is-teal'}>{formatEta(etaMin)}</dd></div>
                    <div><dt>الحالة</dt><dd>{provider.available ? 'متاح الآن' : 'مش متاح'}</dd></div>
                </dl>
                <MapView
                    center={data.patient}
                    pins={[
                        { id: 'me', lat: data.patient.lat, lon: data.patient.lon, kind: 'patient' },
                        { id: provider.id, lat: provider.lat, lon: provider.lon, kind: 'selected', label: '1' },
                    ]}
                    height={200}
                    caption="موقع المقدم بالنسبة لك."
                />
                <p className="med-body">{provider.bio}</p>
            </section>

            <section>
                <h3 className="med-h3">الخدمات وتقييمها</h3>
                <ul className="med-rate-list">
                    {offered.map((service) => {
                        const rating = provider.rating && serviceId === service.id ? provider.rating : null;
                        const own = provider.services[service.id];
                        const shown = rating ?? (own ? { value: own.r, count: own.n } : null);
                        return (
                            <li key={service.id}>
                                <button type="button" className={`med-rate-row${effectiveService === service.id ? ' is-on' : ''}`} onClick={() => setServiceId(service.id)}>
                                    <span className="med-service-icon"><ServiceIcon id={service.id} size={20} /></span>
                                    <span className="med-service-row-text">
                                        <span className="med-service-name">{service.name}</span>
                                        <span className="med-meta">{service.note} · {service.minutes} دقيقة</span>
                                    </span>
                                    <span className="med-service-row-count">
                                        {shown ? <Stars value={shown.value} count={shown.count} size={12} /> : <span className="med-meta">جديد</span>}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </section>

            <div className="med-cta-row">
                <Link className={`med-btn med-wide ${emergency ? 'med-btn-emergency' : 'med-btn-primary'}`} to="/booking" onClick={() => { if (effectiveService) setServiceId(effectiveService); }}>
                    {emergency ? 'استدعاء عاجل' : 'احجز الزيارة'}
                </Link>
                <button type="button" className="med-btn med-btn-ghost" onClick={() => { setEmergency(!emergency); }}>{emergency ? 'إلغاء وضع الطوارئ' : 'خليها طارئة'}</button>
            </div>
            <Note>الترخيص والبطاقة بيتراجعوا يدويًا في النسخة الحقيقية. هنا بنعرضهم بس من غير تحقق.</Note>
            <button type="button" className="med-visually-hidden" onClick={() => navigate('/')} aria-hidden="true" tabIndex={-1}>رجوع</button>
        </div>
    );
}

/* ------------------------------------------------------------------ booking */

export function BookingScreen() {
    const { data, providerId, serviceId, emergency, setEmergency, update, setServiceId } = useApp();
    const navigate = useNavigate();
    const provider = providerById(data, providerId);
    const [address, setAddress] = useState(data.patient.area);
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');

    if (!provider) {
        return (
            <div className="med-screen">
                <div className="med-empty">
                    <p>اختار مقدم خدمة الأول.</p>
                    <Link className="med-btn med-btn-primary" to="/nearby">شوف المقدمين القريبين</Link>
                </div>
            </div>
        );
    }

    const offered = SERVICES.filter((service) => provider.services[service.id]);
    const effectiveService = serviceId && provider.services[serviceId] ? serviceId : offered[0]?.id ?? null;
    const service = serviceById(effectiveService);
    const distanceKm = haversineKm(data.patient, provider);
    const etaMin = etaMinutes(distanceKm, provider, emergency);

    const confirm = () => {
        if (!effectiveService || !service) {
            setError('اختار الخدمة الأول.');
            return;
        }
        const booking: Booking = {
            id: `SN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
            providerId: provider.id,
            providerName: provider.name,
            serviceId: effectiveService,
            emergency,
            createdAt: Date.now(),
            distanceKm,
            etaMin,
            address,
            notes,
            status: 'requested',
        };
        update((previous) => ({ ...previous, bookings: [booking, ...previous.bookings] }));
        navigate('/confirmed');
    };

    return (
        <div className="med-screen">
            <Link className="med-back" to="/provider">رجوع للمقدم</Link>
            <h2 className="med-h2">تأكيد الطلب</h2>

            <section className={`med-card${emergency ? ' med-card-urgent' : ''}`}>
                <div className="med-row-between">
                    <div>
                        <p className="med-eyebrow">الخدمة</p>
                        <p className="med-strong">{service ? service.name : 'اختار خدمة'}</p>
                    </div>
                    <Toggle label="طارئ" tone="red" checked={emergency} onChange={setEmergency} />
                </div>
                {offered.length > 1 ? (
                    <div className="med-chips med-chips-wrap">
                        {offered.map((item) => (
                            <button key={item.id} type="button" className={`med-chip${effectiveService === item.id ? ' is-on' : ''}`} aria-pressed={effectiveService === item.id} onClick={() => setServiceId(item.id)}>{item.name}</button>
                        ))}
                    </div>
                ) : null}
                <dl className="med-facts">
                    <div><dt>المقدم</dt><dd>{provider.name}</dd></div>
                    <div><dt>المسافة</dt><dd>{formatKm(distanceKm)}</dd></div>
                    <div><dt>{emergency ? 'أسرع وصول' : 'وقت الوصول'}</dt><dd className={emergency ? 'is-red' : 'is-teal'}>{formatEta(etaMin)}</dd></div>
                    <div><dt>مدة الزيارة</dt><dd>{service ? `${service.minutes} دقيقة` : '—'}</dd></div>
                </dl>
            </section>

            <Field label="العنوان بالتفصيل" value={address} onChange={setAddress} placeholder="الشارع ورقم العمارة والدور" hint="الحي والشارع ورقم العمارة والدور." />
            <Field label="ملاحظات للمقدم" value={notes} onChange={setNotes} multiline placeholder="مثال: المريض كبير في السن، الدور الرابع من غير أسانسير." />

            {emergency ? <p className="med-warn">وضع الطوارئ: الطلب هيتوجّه لأقرب مقدم متاح فورًا، وممكن يتغيّر المقدم لو واحد أقرب فضل متاح.</p> : null}
            {error ? <p className="med-error">{error}</p> : null}

            <button type="button" className={`med-btn med-wide ${emergency ? 'med-btn-emergency' : 'med-btn-primary'}`} onClick={confirm}>
                {emergency ? 'استدعاء عاجل الآن' : 'تأكيد الطلب'}
            </button>
            <Note>مفيش دفع في النسخة دي: الكاش والمحافظ الإلكترونية اتشالوا بالكامل.</Note>
        </div>
    );
}

/* ------------------------------------------------------------------ confirmed */

export function ConfirmedScreen() {
    const { data } = useApp();
    const booking = data.bookings[0];
    if (!booking) {
        return (
            <div className="med-screen">
                <div className="med-empty"><p>مفيش طلب لسه.</p><Link className="med-btn med-btn-primary" to="/nearby">اختار مقدم</Link></div>
            </div>
        );
    }
    const service = serviceById(booking.serviceId);
    const emergency = booking.emergency;

    return (
        <div className="med-screen">
            <section className={`med-confirm${emergency ? ' is-urgent' : ''}`}>
                <span className={`med-confirm-mark${emergency ? ' med-pulse' : ''}`} aria-hidden="true">{emergency ? '!' : '✓'}</span>
                <h2 className="med-confirm-title">{emergency ? 'تم استدعاء أقرب ممرض' : 'تم إرسال طلبك'}</h2>
                <p className="med-confirm-sub">
                    {emergency
                        ? 'الطلب اتوجّه لأقرب مقدم خدمة متاح، وهيتم التواصل معاك في أقرب وقت.'
                        : 'المقدم هيأكد الطلب، وتقدر تتابع الحالة من حجوزاتي.'}
                </p>
                <p className="med-confirm-eta">{formatEta(booking.etaMin)}</p>
                <p className="med-confirm-eta-label">{emergency ? 'أسرع وصول متوقع' : 'وقت الوصول المتوقع'}</p>
            </section>

            <section className="med-card">
                <dl className="med-facts">
                    <div><dt>رقم الطلب</dt><dd><bdi>{booking.id}</bdi></dd></div>
                    <div><dt>الخدمة</dt><dd>{service?.name ?? '—'}</dd></div>
                    <div><dt>المقدم</dt><dd>{booking.providerName}</dd></div>
                    <div><dt>المسافة</dt><dd>{formatKm(booking.distanceKm)}</dd></div>
                    <div><dt>العنوان</dt><dd>{booking.address}</dd></div>
                </dl>
            </section>

            <div className="med-cta-row">
                <Link className="med-btn med-btn-primary med-wide" to="/bookings">متابعة الحجز</Link>
                <Link className="med-btn med-btn-ghost" to="/">الرئيسية</Link>
            </div>
            <Note>الحالة بتتحدّث بمحاكاة في النسخة التجريبية، مفيش مقدم حقيقي بيستقبل الطلب.</Note>
        </div>
    );
}

/* ------------------------------------------------------------------ bookings */

const STATUS_STEPS: BookingStatus[] = ['requested', 'accepted', 'onway', 'done'];

function Timeline({ status }: { status: BookingStatus }) {
    const current = STATUS_STEPS.indexOf(status);
    return (
        <ol className="med-timeline">
            {STATUS_STEPS.map((step, index) => (
                <li key={step} className={index <= current ? 'is-done' : ''}>
                    <span className="med-timeline-dot" aria-hidden="true" />
                    <span>{bookingStatusLabel(step)}</span>
                </li>
            ))}
        </ol>
    );
}

function RatingBox({ booking }: { booking: Booking }) {
    const { update } = useApp();
    const [stars, setStars] = useState(0);
    const [note, setNote] = useState('');
    const service = serviceById(booking.serviceId);
    const submit = () => {
        if (!stars) return;
        update((previous) => ({
            ...previous,
            ratings: [...previous.ratings, { providerId: booking.providerId, serviceId: booking.serviceId, stars }],
            bookings: previous.bookings.map((item) => (item.id === booking.id ? { ...item, rating: { stars, note } } : item)),
        }));
    };
    if (booking.rating) {
        return (
            <div className="med-rate-done">
                <Stars value={booking.rating.stars} />
                <span className="med-meta">تقييمك للخدمة اتحفظ.</span>
            </div>
        );
    }
    return (
        <div className="med-rate-box">
            <p className="med-strong">قيّم {service?.name ?? 'الخدمة'}</p>
            <StarPicker value={stars} onChange={setStars} />
            <Field label="ملاحظة (اختياري)" value={note} onChange={setNote} placeholder="الخدمة كانت كويسة؟" />
            <button type="button" className="med-btn med-btn-primary med-btn-sm" onClick={submit} disabled={!stars}>احفظ التقييم</button>
        </div>
    );
}

export function BookingsScreen() {
    const { data, update } = useApp();
    const navigate = useNavigate();
    const advance = (booking: Booking) => {
        const next: BookingStatus = booking.status === 'requested' ? 'accepted' : booking.status === 'accepted' ? 'onway' : 'done';
        update((previous) => ({ ...previous, bookings: previous.bookings.map((item) => (item.id === booking.id ? { ...item, status: next } : item)) }));
    };
    const nextLabel = (status: BookingStatus) => (status === 'requested' ? 'محاكاة قبول المقدم' : status === 'accepted' ? 'محاكاة وصول المقدم' : 'محاكاة إن الزيارة تمت');

    return (
        <div className="med-screen">
            <h2 className="med-h2">حجوزاتي</h2>
            {data.bookings.length === 0 ? (
                <div className="med-empty">
                    <p>مفيش حجوزات لسه.</p>
                    <Link className="med-btn med-btn-primary" to="/nearby">اختار مقدم خدمة</Link>
                </div>
            ) : (
                <div className="med-list">
                    {data.bookings.map((booking) => {
                        const service = serviceById(booking.serviceId);
                        return (
                            <article key={booking.id} className={`med-card med-booking${booking.emergency ? ' med-card-urgent' : ''}`}>
                                <div className="med-row-between">
                                    <div>
                                        <p className="med-eyebrow">{booking.emergency ? 'طلب طارئ' : 'طلب عادي'} · {sinceText(booking.createdAt)}</p>
                                        <p className="med-strong">{service?.name ?? 'خدمة'}</p>
                                        <p className="med-meta">{booking.providerName} · <bdi>{formatKm(booking.distanceKm)}</bdi> · الوصول <bdi>{formatEta(booking.etaMin)}</bdi></p>
                                    </div>
                                    <span className={`med-status med-status-${booking.status}`}>{bookingStatusLabel(booking.status)}</span>
                                </div>
                                <Timeline status={booking.status} />
                                <p className="med-meta">رقم الطلب <bdi>{booking.id}</bdi> · {booking.address}</p>
                                {booking.status !== 'done' ? (
                                    <button type="button" className="med-btn med-btn-secondary med-btn-sm" onClick={() => advance(booking)}>{nextLabel(booking.status)}</button>
                                ) : <RatingBox booking={booking} />}
                            </article>
                        );
                    })}
                </div>
            )}
            <Note>الحالات هنا بتتغيّر بأزرار المحاكاة، لأن مفيش سيرفر بيوصل الطلب لمقدم حقيقي.</Note>
            <button type="button" className="med-visually-hidden" onClick={() => navigate('/')} aria-hidden="true" tabIndex={-1}>رجوع</button>
        </div>
    );
}

/* ------------------------------------------------------------------ account */

export function AccountScreen() {
    const { data, update, reset, photos, setPhoto, storageNote } = useApp();
    const [draft, setDraft] = useState({ ...data.patient });
    const [savedMessage, setSavedMessage] = useState('');
    const save = () => {
        update((previous) => ({ ...previous, patient: { ...draft } }));
        setSavedMessage('تم حفظ بياناتك وموقعك.');
    };

    return (
        <div className="med-screen">
            <h2 className="med-h2">حسابي</h2>
            <section className="med-card">
                <Field label="الاسم" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
                <Field label="رقم الموبايل" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} inputMode="tel" dir="ltr" />
                <p className="med-field-label">موقعك</p>
                <LocationPicker value={{ lat: draft.lat, lon: draft.lon, area: draft.area }} onChange={(next) => setDraft({ ...draft, ...next })} />
                <button type="button" className="med-btn med-btn-primary med-wide" onClick={save}>حفظ التغييرات</button>
                {savedMessage ? <p className="med-ok">{savedMessage}</p> : null}
            </section>

            <section className="med-card">
                <h3 className="med-h3">بطاقة الرقم القومي</h3>
                <PhotoUpload label="صورة البطاقة" hint="الوش والضهر في صورة واحدة" value={photos.patientId} onChange={(value) => setPhoto('patientId', value)} />
                <Note>الصورة بتفضل في الجلسة دي بس. مفيش تحقق حقيقي من البطاقة في النسخة التجريبية.</Note>
            </section>

            <section className="med-card">
                <h3 className="med-h3">وضع مقدم الخدمة</h3>
                <p className="med-meta">سجّل كمقدم خدمة، حدّد موقعك وخدماتك، وشوف الطلبات القريبة منك.</p>
                <Link className="med-btn med-btn-secondary med-wide" to="/provider-mode">{data.provider ? 'افتح لوحة مقدم الخدمة' : 'سجّل كمقدم خدمة'}</Link>
            </section>

            <section className="med-card">
                <h3 className="med-h3">النسخة التجريبية</h3>
                <p className="med-meta">كل المقدمين والتقييمات بيانات وهمية. بياناتك انت مفيش سيرفر بيستقبلها، وبتفضل على جهازك بس.</p>
                {storageNote ? <p className="med-note">{storageNote}</p> : null}
                <button type="button" className="med-btn med-btn-ghost med-btn-danger-text" onClick={() => { reset(); setDraft({ ...PATIENT_DEFAULT }); setSavedMessage(''); }}>رجّع البيانات التجريبية</button>
            </section>
        </div>
    );
}

/* ------------------------------------------------------------------ provider mode */

export function ProviderModeScreen() {
    const { data, update, photos, setPhoto } = useApp();
    const profile = data.provider;
    const [draft, setDraft] = useState(() => ({
        name: profile?.name ?? '',
        area: profile?.area ?? data.patient.area,
        lat: profile?.lat ?? data.patient.lat,
        lon: profile?.lon ?? data.patient.lon,
        services: profile?.services ?? [],
        available: profile?.available ?? true,
        transport: profile?.transport ?? ('موتوسيكل' as 'موتوسيكل' | 'عربية'),
    }));
    const [error, setError] = useState('');
    const verified = Boolean(photos.licence && photos.providerId);

    const toggleService = (id: ServiceId) => {
        setDraft((previous) => ({ ...previous, services: previous.services.includes(id) ? previous.services.filter((item) => item !== id) : [...previous.services, id] }));
    };

    const submit = () => {
        if (!draft.name.trim()) { setError('اكتب اسمك.'); return; }
        if (draft.services.length === 0) { setError('اختار خدمة واحدة على الأقل.'); return; }
        setError('');
        update((previous) => ({ ...previous, provider: { ...draft, name: draft.name.trim() } }));
    };

    if (!profile) {
        return (
            <div className="med-screen">
                <Link className="med-back" to="/account">رجوع للحساب</Link>
                <h2 className="med-h2">تسجيل مقدم خدمة</h2>
                <p className="med-lede">سجّل بياناتك، حدّد موقعك على الخريطة، واختار الخدمات اللي بتقدمها. بعدها هتظهر للمرضى مرتب حسب المسافة منهم.</p>

                <Field label="الاسم" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} placeholder="اكتب اسمك الثلاثي" />
                <p className="med-field-label">موقعك</p>
                <LocationPicker value={{ lat: draft.lat, lon: draft.lon, area: draft.area }} onChange={(next) => setDraft({ ...draft, ...next })} />

                <p className="med-field-label">الخدمات اللي بتقدمها</p>
                <div className="med-chips med-chips-wrap">
                    {SERVICES.map((service) => (
                        <button key={service.id} type="button" className={`med-chip${draft.services.includes(service.id) ? ' is-on' : ''}`} aria-pressed={draft.services.includes(service.id)} onClick={() => toggleService(service.id)}>{service.name}</button>
                    ))}
                </div>

                <p className="med-field-label">وسيلة الانتقال</p>
                <div className="med-chips">
                    {(['موتوسيكل', 'عربية'] as const).map((transport) => (
                        <button key={transport} type="button" className={`med-chip${draft.transport === transport ? ' is-on' : ''}`} aria-pressed={draft.transport === transport} onClick={() => setDraft({ ...draft, transport })}>{transport}</button>
                    ))}
                </div>

                <PhotoUpload label="كارنيه الترخيص" hint="صورة الكارنيه من قدام" value={photos.licence} onChange={(value) => setPhoto('licence', value)} />
                <PhotoUpload label="بطاقة الرقم القومي" hint="صورة البطاقة" value={photos.providerId} onChange={(value) => setPhoto('providerId', value)} />

                {error ? <p className="med-error">{error}</p> : null}
                <button type="button" className="med-btn med-btn-primary med-wide" onClick={submit}>سجّل كمقدم خدمة</button>
                <Note>الصور بتتعرض زي ما هي من غير تحقق حقيقي، وبتفضل في الجلسة دي بس.</Note>
            </div>
        );
    }

    const self = selfAsProvider(data);
    const myRatings = data.ratings.filter((rating) => rating.providerId === 'self');
    const requests = DEMO_REQUESTS.map((request) => {
        const distanceKm = haversineKm({ lat: draft.lat, lon: draft.lon }, request);
        return { ...request, distanceKm, etaMin: etaMinutes(distanceKm, { speed: draft.transport === 'موتوسيكل' ? 24 : 17, prep: 10 }, request.urgent), accepted: data.accepted.includes(request.id) };
    }).filter((request) => draft.services.includes(request.serviceId));

    const setAvailable = (next: boolean) => {
        setDraft({ ...draft, available: next });
        update((previous) => (previous.provider ? { ...previous, provider: { ...previous.provider, available: next } } : previous));
    };
    const saveLocation = () => update((previous) => (previous.provider ? { ...previous, provider: { ...previous.provider, lat: draft.lat, lon: draft.lon, area: draft.area } } : previous));

    return (
        <div className="med-screen">
            <Link className="med-back" to="/account">رجوع للحساب</Link>
            <div className="med-row-between med-section-head">
                <h2 className="med-h2">لوحة مقدم الخدمة</h2>
                <Toggle label={draft.available ? 'متاح الآن' : 'مش متاح'} checked={draft.available} onChange={setAvailable} />
            </div>
            <p className="med-meta">{profile.name} · {profile.area} · {profile.transport} · {profile.services.length} خدمات{verified ? ' · موثّق (تجريبي)' : ' · التحقق ناقص'}</p>

            <section className="med-card">
                <h3 className="med-h3">موقعي</h3>
                <LocationPicker value={{ lat: draft.lat, lon: draft.lon, area: draft.area }} onChange={(next) => setDraft({ ...draft, ...next })} />
                <button type="button" className="med-btn med-btn-primary med-wide" onClick={saveLocation}>حدّث موقعي للمرضى</button>
                <p className="med-meta">موقعك الحالي اللي المرضى بيشوفوه: <bdi>{profile.area}</bdi> · <bdi>{profile.lat.toFixed(4)}, {profile.lon.toFixed(4)}</bdi></p>
            </section>

            <section className="med-card">
                <h3 className="med-h3">خدماتي</h3>
                <div className="med-chips med-chips-wrap">
                    {SERVICES.map((service) => (
                        <button
                            key={service.id}
                            type="button"
                            className={`med-chip${profile.services.includes(service.id) ? ' is-on' : ''}`}
                            aria-pressed={profile.services.includes(service.id)}
                            onClick={() => {
                                const nextServices = profile.services.includes(service.id) ? profile.services.filter((item) => item !== service.id) : [...profile.services, service.id];
                                setDraft({ ...draft, services: nextServices });
                                update((previous) => (previous.provider ? { ...previous, provider: { ...previous.provider, services: nextServices } } : previous));
                            }}
                        >
                            {service.name}
                        </button>
                    ))}
                </div>
                <div className="med-rate-summary">
                    <p className="med-field-label">تقييمي على الخدمات</p>
                    {myRatings.length === 0 ? <p className="med-meta">لسه مفيش تقييمات من المرضى. التقييم بيظهر بعد أول زيارة مكتملة.</p> : (
                        <ul className="med-plain-list">
                            {profile.services.map((id) => {
                                const mine = myRatings.filter((rating) => rating.serviceId === id);
                                if (!mine.length) return null;
                                const average = mine.reduce((total, rating) => total + rating.stars, 0) / mine.length;
                                return <li key={id}><span>{serviceById(id)?.name}</span><Stars value={average} count={mine.length} /></li>;
                            })}
                        </ul>
                    )}
                </div>
            </section>

            <section className="med-card">
                <h3 className="med-h3">الترخيص والبطاقة</h3>
                <PhotoUpload label="كارنيه الترخيص" hint="بيتعرض للمرضى كتحقق تجريبي" value={photos.licence} onChange={(value) => setPhoto('licence', value)} />
                <PhotoUpload label="بطاقة الرقم القومي" hint="صورة البطاقة" value={photos.providerId} onChange={(value) => setPhoto('providerId', value)} />
            </section>

            <section>
                <h3 className="med-h3">طلبات قريبة منك</h3>
                {requests.length === 0 ? <p className="med-meta">مفيش طلبات على خدماتك دلوقتي.</p> : (
                    <div className="med-list">
                        {requests.map((request) => (
                            <article key={request.id} className={`med-card${request.urgent ? ' med-card-urgent' : ''}`}>
                                <div className="med-row-between">
                                    <div>
                                        <p className="med-eyebrow">{request.urgent ? 'طلب طارئ' : 'طلب عادي'} · {request.when}</p>
                                        <p className="med-strong">{serviceById(request.serviceId)?.name}</p>
                                        <p className="med-meta">{request.patient}</p>
                                    </div>
                                    <div className="med-request-stats">
                                        <span>{formatKm(request.distanceKm)}</span>
                                        <span className="is-teal">{formatEta(request.etaMin)}</span>
                                    </div>
                                </div>
                                {request.accepted ? <p className="med-ok">قبلت الطلب (محاكاة).</p> : (
                                    <button type="button" className="med-btn med-btn-secondary med-btn-sm" onClick={() => update((previous) => ({ ...previous, accepted: [...previous.accepted, request.id] }))}>اقبل الطلب</button>
                                )}
                            </article>
                        ))}
                    </div>
                )}
                <Note>الطلبات دي بيانات تجريبية، ومفيش مريض حقيقي بيبعتلك.</Note>
            </section>
            {self ? <p className="med-meta">حسابك ظاهر للمرضى باسم «{self.name}» في قايمة الأقرب ليك.</p> : null}
        </div>
    );
}
