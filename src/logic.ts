import { PROVIDERS, type Provider, type ServiceId, type ServiceRating } from './data';
import { etaMinutes, haversineKm } from './geo';
import type { Persisted } from './state';

export type Ranked = Provider & {
    distanceKm: number;
    etaMin: number;
    rating: { value: number; count: number } | null;
    isSelf: boolean;
};

/** The provider profile the user registered in provider mode, ranked beside the seeded ones. */
export function selfAsProvider(data: Persisted): Provider | null {
    const profile = data.provider;
    if (!profile) return null;
    const services: Partial<Record<ServiceId, ServiceRating>> = {};
    for (const id of profile.services) services[id] = { r: 0, n: 0 };
    return {
        id: 'self',
        name: profile.name || 'حسابك',
        role: 'مقدم خدمة جديد',
        years: 0,
        area: profile.area,
        lat: profile.lat,
        lon: profile.lon,
        available: profile.available,
        urgent: true,
        transport: profile.transport,
        speed: profile.transport === 'موتوسيكل' ? 24 : 17,
        prep: 10,
        services,
        bio: 'الحساب اللي سجلته من وضع مقدم الخدمة.',
    };
}

export function serviceRating(provider: Provider, serviceId: ServiceId | null, ratings: Persisted['ratings']) {
    const offered = Object.values(provider.services);
    const baseCount = serviceId ? provider.services[serviceId]?.n ?? 0 : offered.reduce((total, entry) => total + (entry?.n ?? 0), 0);
    const baseSum = serviceId
        ? (provider.services[serviceId]?.r ?? 0) * baseCount
        : offered.reduce((total, entry) => total + (entry?.r ?? 0) * (entry?.n ?? 0), 0);
    const mine = ratings.filter((rating) => rating.providerId === provider.id && (serviceId ? rating.serviceId === serviceId : true));
    const count = baseCount + mine.length;
    if (count === 0) return null;
    const sum = baseSum + mine.reduce((total, rating) => total + rating.stars, 0);
    return { value: sum / count, count };
}

export function rankProviders(data: Persisted, serviceId: ServiceId | null, emergency: boolean): Ranked[] {
    const self = selfAsProvider(data);
    const pool = self ? [...PROVIDERS, self] : [...PROVIDERS];
    return pool
        .filter((provider) => provider.available)
        .filter((provider) => (serviceId ? Boolean(provider.services[serviceId]) : true))
        .filter((provider) => (emergency ? provider.urgent : true))
        .map((provider) => {
            const distanceKm = haversineKm(data.patient, provider);
            return {
                ...provider,
                distanceKm,
                etaMin: etaMinutes(distanceKm, provider, emergency),
                rating: serviceRating(provider, serviceId, data.ratings),
                isSelf: provider.id === 'self',
            };
        })
        .sort((a, b) => (emergency ? a.etaMin - b.etaMin || a.distanceKm - b.distanceKm : a.distanceKm - b.distanceKm));
}

export function providerById(data: Persisted, id: string | null): Ranked | null {
    if (!id) return null;
    const ranked = rankProviders(data, null, false);
    const found = ranked.find((provider) => provider.id === id);
    if (found) return found;
    const self = selfAsProvider(data);
    if (self && self.id === id) {
        const distanceKm = haversineKm(data.patient, self);
        return { ...self, distanceKm, etaMin: etaMinutes(distanceKm, self, false), rating: null, isSelf: true };
    }
    return null;
}

export function sinceText(timestamp: number): string {
    const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000));
    if (minutes < 1) return 'دلوقتي';
    if (minutes === 1) return 'من دقيقة';
    if (minutes < 60) return `من ${minutes} دقيقة`;
    const hours = Math.round(minutes / 60);
    return hours === 1 ? 'من ساعة' : `من ${hours} ساعات`;
}
