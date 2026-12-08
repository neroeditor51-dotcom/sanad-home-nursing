import React from 'react';
import { Closing, FileCard, Header, NavLink, Route, Routes, useLocation } from '@instinct/files';
import { AppProvider, useApp } from './state';
import {
    AccountScreen,
    BookingScreen,
    BookingsScreen,
    ConfirmedScreen,
    EmergencyBar,
    HomeScreen,
    NearbyScreen,
    ProviderModeScreen,
    ProviderScreen,
    ServicesScreen,
} from './screens';

function currentPath(): string {
    try {
        const location = useLocation() as { pathname?: string; hash?: string };
        const hash = location?.hash ?? '';
        if (hash.startsWith('#/')) return hash.slice(1);
        return location?.pathname ?? '/';
    } catch {
        return '/';
    }
}

function Shell() {
    const { data } = useApp();
    const path = currentPath();
    return (
        <FileCard lang="ar" dir="rtl">
            <Header
                title="سند — تمريض منزلي قريب منك"
                fact={`موقعك: ${data.patient.area}`}
                factKnown
                intro={path === '/' ? 'اختار الخدمة اللي محتاجها وحدّد موقعك، وهنعرض لك الممرضين القريبين منك بالمسافة ووقت الوصول.' : undefined}
            />
            <nav className="med-tabs" aria-label="أقسام التطبيق">
                <NavLink to="/" end>الرئيسية</NavLink>
                <NavLink to="/nearby">الأقرب ليك</NavLink>
                <NavLink to="/bookings">حجوزاتي</NavLink>
                <NavLink to="/account">حسابي</NavLink>
            </nav>
            <EmergencyBar />
            <Routes>
                <Route path="/" element={<HomeScreen />} />
                <Route path="/services" element={<ServicesScreen />} />
                <Route path="/nearby" element={<NearbyScreen />} />
                <Route path="/provider" element={<ProviderScreen />} />
                <Route path="/booking" element={<BookingScreen />} />
                <Route path="/confirmed" element={<ConfirmedScreen />} />
                <Route path="/bookings" element={<BookingsScreen />} />
                <Route path="/account" element={<AccountScreen />} />
                <Route path="/provider-mode" element={<ProviderModeScreen />} />
            </Routes>
            <Closing>نسخة تجريبية: الممرضين والتقييمات والطلبات بيانات وهمية، ومفيش دفع ولا تحقق حقيقي من الأوراق في النسخة دي.</Closing>
        </FileCard>
    );
}

export function App() {
    return (
        <AppProvider>
            <Shell />
        </AppProvider>
    );
}
