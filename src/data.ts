export type ServiceId = 'cannula' | 'iv' | 'injection' | 'catheter' | 'dressing' | 'blood' | 'stitches' | 'vitals';

export type Service = { id: ServiceId; name: string; note: string; minutes: number };

export const SERVICES: Service[] = [
    { id: 'cannula', name: 'تركيب كانيولا', note: 'كانيولا وريدية بمحلول تعقيم', minutes: 20 },
    { id: 'iv', name: 'محلول وريدي', note: 'محلول ملح أو جلوكوز بالتنقيط', minutes: 40 },
    { id: 'injection', name: 'حقن عضل أو وريد', note: 'حقنة بالجرعة الموصوفة', minutes: 15 },
    { id: 'catheter', name: 'تركيب قسطرة بولية', note: 'قسطرة نسائية أو رجالية', minutes: 30 },
    { id: 'dressing', name: 'غيار جروح', note: 'تنظيف الجرح وتغيير الغيار', minutes: 25 },
    { id: 'blood', name: 'سحب عينات وتحاليل', note: 'سحب دم للتحاليل المعملية', minutes: 15 },
    { id: 'stitches', name: 'فك غرز', note: 'فك غرز الجروح السطحية', minutes: 20 },
    { id: 'vitals', name: 'متابعة علامات حيوية', note: 'ضغط وسكر وأكسجين لكبار السن', minutes: 30 },
];

export const serviceById = (id: ServiceId | null | undefined): Service | undefined => SERVICES.find((service) => service.id === id);

export type ServiceRating = { r: number; n: number };

export type Provider = {
    id: string;
    name: string;
    role: string;
    years: number;
    area: string;
    lat: number;
    lon: number;
    available: boolean;
    urgent: boolean;
    transport: 'موتوسيكل' | 'عربية';
    speed: number;
    prep: number;
    services: Partial<Record<ServiceId, ServiceRating>>;
    bio: string;
};

export const PROVIDERS: Provider[] = [
    {
        id: 'p1', name: 'منى عبد الرحمن', role: 'ممرضة منزلية معتمدة', years: 9, area: 'مدينة نصر',
        lat: 30.0555, lon: 31.3520, available: true, urgent: true, transport: 'موتوسيكل', speed: 24, prep: 7,
        services: { cannula: { r: 4.9, n: 38 }, iv: { r: 4.8, n: 41 }, dressing: { r: 4.9, n: 27 }, blood: { r: 4.7, n: 22 } },
        bio: 'تسع سنين تمريض منزلي، متخصصة في الكانيولا والمحاليل للأطفال وكبار السن.',
    },
    {
        id: 'p2', name: 'محمود السيد', role: 'فني تمريض', years: 6, area: 'مصر الجديدة',
        lat: 30.0870, lon: 31.3300, available: true, urgent: false, transport: 'عربية', speed: 17, prep: 10,
        services: { catheter: { r: 4.7, n: 19 }, dressing: { r: 4.6, n: 31 }, vitals: { r: 4.8, n: 14 }, stitches: { r: 4.5, n: 9 } },
        bio: 'غيار جروح وقسطرة ومتابعة علامات حيوية، بيتحرك بعربيته وبياخد حالات في مصر الجديدة ومدينة نصر.',
    },
    {
        id: 'p3', name: 'هبة فؤاد', role: 'ممرضة منزلية معتمدة', years: 11, area: 'المعادي',
        lat: 29.9602, lon: 31.2569, available: true, urgent: true, transport: 'موتوسيكل', speed: 24, prep: 6,
        services: { cannula: { r: 4.8, n: 52 }, injection: { r: 4.9, n: 44 }, blood: { r: 4.8, n: 37 }, iv: { r: 4.7, n: 28 }, vitals: { r: 4.9, n: 21 } },
        bio: 'أكتر من ١٠ سنين في المعادي وحلوان، سحب عينات وحقن وتركيب كانيولا.',
    },
    {
        id: 'p4', name: 'كريم عبد الله', role: 'فني تمريض', years: 4, area: 'المهندسين',
        lat: 30.0390, lon: 31.2005, available: true, urgent: false, transport: 'عربية', speed: 17, prep: 9,
        services: { catheter: { r: 4.5, n: 12 }, stitches: { r: 4.4, n: 8 }, dressing: { r: 4.6, n: 17 } },
        bio: 'قسطرة وغيار وفك غرز، مواعيده مرنة آخر النهار.',
    },
    {
        id: 'p5', name: 'سارة الجندي', role: 'ممرضة منزلية معتمدة', years: 7, area: 'الزمالك',
        lat: 30.0605, lon: 31.2210, available: true, urgent: true, transport: 'موتوسيكل', speed: 24, prep: 8,
        services: { injection: { r: 4.9, n: 33 }, cannula: { r: 4.7, n: 26 }, iv: { r: 4.8, n: 19 } },
        bio: 'حقن ومحاليل في الزمالك وجاردن سيتي ووسط البلد.',
    },
    {
        id: 'p6', name: 'أحمد فتحي', role: 'فني تمريض', years: 8, area: 'شبرا الخيمة',
        lat: 30.1280, lon: 31.2440, available: false, urgent: false, transport: 'عربية', speed: 17, prep: 12,
        services: { vitals: { r: 4.6, n: 23 }, dressing: { r: 4.7, n: 29 }, catheter: { r: 4.5, n: 11 } },
        bio: 'متابعة كبار السن وغيار الجروح في شبرا والخصوص.',
    },
    {
        id: 'p7', name: 'نهى رفعت', role: 'ممرضة منزلية معتمدة', years: 5, area: 'التجمع الخامس',
        lat: 30.0080, lon: 31.4910, available: true, urgent: true, transport: 'عربية', speed: 17, prep: 9,
        services: { iv: { r: 4.9, n: 17 }, cannula: { r: 4.8, n: 21 }, blood: { r: 4.7, n: 13 }, vitals: { r: 4.8, n: 9 } },
        bio: 'التجمع الخامس والقاهرة الجديدة، محاليل وكانيولا وسحب عينات.',
    },
    {
        id: 'p8', name: 'يوسف حمدي', role: 'فني تمريض', years: 3, area: '6 أكتوبر',
        lat: 29.9285, lon: 30.9200, available: true, urgent: false, transport: 'عربية', speed: 17, prep: 11,
        services: { injection: { r: 4.6, n: 14 }, dressing: { r: 4.5, n: 11 }, blood: { r: 4.4, n: 7 } },
        bio: 'حقن وغيار في ٦ أكتوبر والشيخ زايد.',
    },
    {
        id: 'p9', name: 'إيمان صابر', role: 'ممرضة منزلية معتمدة', years: 10, area: 'حلوان',
        lat: 29.8500, lon: 31.3300, available: true, urgent: true, transport: 'موتوسيكل', speed: 24, prep: 8,
        services: { cannula: { r: 4.9, n: 47 }, iv: { r: 4.8, n: 33 }, catheter: { r: 4.7, n: 18 }, stitches: { r: 4.8, n: 15 }, vitals: { r: 4.9, n: 25 } },
        bio: 'عشر سنين في حلوان والمعادي، رعاية كبار السن والكانيولا.',
    },
];

export type Area = { name: string; lat: number; lon: number };

export const AREAS: Area[] = [
    { name: 'مدينة نصر', lat: 30.0511, lon: 31.3656 },
    { name: 'مصر الجديدة', lat: 30.0875, lon: 31.3340 },
    { name: 'المعادي', lat: 29.9602, lon: 31.2569 },
    { name: 'المهندسين', lat: 30.0380, lon: 31.2000 },
    { name: 'الزمالك', lat: 30.0600, lon: 31.2200 },
    { name: 'وسط البلد', lat: 30.0444, lon: 31.2357 },
    { name: 'شبرا الخيمة', lat: 30.1286, lon: 31.2422 },
    { name: 'التجمع الخامس', lat: 30.0080, lon: 31.4913 },
    { name: '6 أكتوبر', lat: 29.9285, lon: 30.9188 },
    { name: 'الشيخ زايد', lat: 30.0130, lon: 30.9800 },
    { name: 'حلوان', lat: 29.8500, lon: 31.3333 },
    { name: 'العبور', lat: 30.2200, lon: 31.4700 },
];

export const PATIENT_DEFAULT = {
    name: 'أحمد',
    phone: '010 0000 0000',
    area: 'مدينة نصر',
    lat: 30.0511,
    lon: 31.3656,
};

export type DemoRequest = { id: string; serviceId: ServiceId; patient: string; lat: number; lon: number; urgent: boolean; when: string };

export const DEMO_REQUESTS: DemoRequest[] = [
    { id: 'r1', serviceId: 'cannula', patient: 'حالة في شارع عباس العقاد', lat: 30.0580, lon: 31.3400, urgent: false, when: 'من 10 دقايق' },
    { id: 'r2', serviceId: 'iv', patient: 'حالة في الحي العاشر', lat: 30.0620, lon: 31.3300, urgent: true, when: 'حالًا' },
    { id: 'r3', serviceId: 'dressing', patient: 'حالة في مدينة نصر، الحي السابع', lat: 30.0470, lon: 31.3600, urgent: false, when: 'من 25 دقيقة' },
];
