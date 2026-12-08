import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocalState } from '@instinct/files';
import type { ServiceId } from './data';
import { PATIENT_DEFAULT } from './data';

export type BookingStatus = 'requested' | 'accepted' | 'onway' | 'done';

export type Booking = {
    id: string;
    providerId: string;
    providerName: string;
    serviceId: ServiceId;
    emergency: boolean;
    createdAt: number;
    distanceKm: number;
    etaMin: number;
    address: string;
    notes: string;
    status: BookingStatus;
    rating?: { stars: number; note: string };
};

export type Patient = { name: string; phone: string; area: string; lat: number; lon: number };

export type ProviderProfile = {
    name: string;
    area: string;
    lat: number;
    lon: number;
    services: ServiceId[];
    available: boolean;
    transport: 'موتوسيكل' | 'عربية';
};

export type Persisted = {
    patient: Patient;
    bookings: Booking[];
    provider: ProviderProfile | null;
    ratings: { providerId: string; serviceId: ServiceId; stars: number }[];
    accepted: string[];
};

const EMPTY: Persisted = { patient: PATIENT_DEFAULT, bookings: [], provider: null, ratings: [], accepted: [] };

type PhotoKey = 'patientId' | 'licence' | 'providerId';

type AppContext = {
    data: Persisted;
    update: (change: (previous: Persisted) => Persisted) => void;
    reset: () => void;
    storageReady: boolean;
    storageNote: string;
    photos: Record<PhotoKey, string | null>;
    setPhoto: (key: PhotoKey, value: string | null) => void;
    emergency: boolean;
    setEmergency: (value: boolean) => void;
    serviceId: ServiceId | null;
    setServiceId: (value: ServiceId | null) => void;
    providerId: string | null;
    setProviderId: (value: string | null) => void;
};

const Context = createContext<AppContext | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
    const stored = useLocalState('sanad.v1', EMPTY) as unknown as [Persisted, (value: Persisted) => void, { ready: boolean; message?: string }];
    const [storedValue, setStoredValue, saved] = stored;
    const [data, setData] = useState<Persisted>(EMPTY);
    const adopted = useRef(false);

    useEffect(() => {
        if (saved?.ready && !adopted.current) {
            adopted.current = true;
            if (storedValue && storedValue.patient) setData({ ...EMPTY, ...storedValue });
        }
    }, [saved?.ready, storedValue]);

    const update = (change: (previous: Persisted) => Persisted) => {
        setData((previous) => {
            const next = change(previous);
            if (saved?.ready) {
                try {
                    setStoredValue(next);
                } catch {
                    /* storage refused: the session copy stays authoritative */
                }
            }
            return next;
        });
    };

    const reset = () => {
        setData(EMPTY);
        if (saved?.ready) {
            try {
                setStoredValue(EMPTY);
            } catch {
                /* ignore */
            }
        }
    };

    const [photos, setPhotos] = useState<Record<PhotoKey, string | null>>({ patientId: null, licence: null, providerId: null });
    const setPhoto = (key: PhotoKey, value: string | null) => setPhotos((previous) => ({ ...previous, [key]: value }));

    const [emergency, setEmergency] = useState(false);
    const [serviceId, setServiceId] = useState<ServiceId | null>(null);
    const [providerId, setProviderId] = useState<string | null>(null);

    const value: AppContext = {
        data,
        update,
        reset,
        storageReady: Boolean(saved?.ready),
        storageNote: saved?.ready || /loading/i.test(saved?.message ?? '') ? '' : 'الحفظ التلقائي مش متاح في المتصفح ده، والبيانات هتفضل في الصفحة دي بس.',
        photos,
        setPhoto,
        emergency,
        setEmergency,
        serviceId,
        setServiceId,
        providerId,
        setProviderId,
    };

    return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp(): AppContext {
    const context = useContext(Context);
    if (!context) throw new Error('useApp must be used inside AppProvider');
    return context;
}

export function bookingStatusLabel(status: BookingStatus): string {
    if (status === 'requested') return 'بانتظار تأكيد المقدم';
    if (status === 'accepted') return 'المقدم قبل الطلب';
    if (status === 'onway') return 'في الطريق إليك';
    return 'الزيارة تمت';
}
