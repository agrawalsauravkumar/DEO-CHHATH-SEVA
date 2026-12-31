/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AppThemeId =
  | 'sandstone-dawn'
  | 'surya-kund-teal'
  | 'sandhya-arghya'
  | 'usha-prabhat'
  | 'ratra-deepotsav'
  | 'genda-utsav'
  | 'kashi-kesar';

export interface AppThemeOption {
  id: AppThemeId;
  nameHi: string;
  nameEn: string;
  descriptionHi: string;
  descriptionEn: string;
  primary: string;
  secondary: string;
  accent: string;
  canvas: string;
  isDark?: boolean;
}

export const APP_THEME_OPTIONS: readonly AppThemeOption[] = [
  {
    id: 'sandstone-dawn',
    nameHi: 'देवार्क पाषाण व सिंदूर सूर्योदय',
    nameEn: 'Deoark Sandstone Dawn',
    descriptionHi: 'मिडनाइट इंडिगो, मंदिर पत्थर टेराकोटा और एंटीक पीतल (डिफ़ॉल्ट)',
    descriptionEn: 'Midnight indigo, temple terracotta & antique brass (default)',
    primary: '#171D38',
    secondary: '#C85518',
    accent: '#E7C266',
    canvas: '#FAF4EA',
  },
  {
    id: 'surya-kund-teal',
    nameHi: 'सूर्य कुंड नीर व स्वर्ण कलश',
    nameEn: 'Surya Kund Teal',
    descriptionHi: 'पावन सरोवर जेड-टीएल, प्रभात ताम्र और स्वच्छ मिस्ट आइवरी',
    descriptionEn: 'Sacred pond jade-teal, dawn copper & soft mist ivory',
    primary: '#0C3B42',
    secondary: '#B86F1A',
    accent: '#DFBE6F',
    canvas: '#F2F7F6',
  },
  {
    id: 'sandhya-arghya',
    nameHi: 'संध्या अर्घ्य रॉयल केसर',
    nameEn: 'Sandhya Arghya Saffron',
    descriptionHi: 'गोधूलि प्लम-मैरून, अस्ताचल केसर और उष्ण रेत पृष्ठभूमि',
    descriptionEn: 'Twilight plum-maroon, sunset saffron & warm sand canvas',
    primary: '#3B1829',
    secondary: '#CF5F1C',
    accent: '#ECC875',
    canvas: '#FBF3E8',
  },
  {
    id: 'usha-prabhat',
    nameHi: 'उषा अर्घ्य स्वर्ण प्रभात',
    nameEn: 'Usha Golden Dawn',
    descriptionHi: 'गहरा मंदिर कांस्य, उदीयमान सिंदूर व धूप-अनुकूल मोती कैनवास',
    descriptionEn: 'Deep temple bronze, sunrise vermilion & sunlit ivory canvas',
    primary: '#3E2314',
    secondary: '#D44E15',
    accent: '#DFA428',
    canvas: '#FFFBF2',
  },
  {
    id: 'ratra-deepotsav',
    nameHi: 'रात्रि दीपोत्सव (डार्क मोड)',
    nameEn: 'Ratra Deepotsav (Dark)',
    descriptionHi: 'गहरी निशा नील, दिया एम्बर और आँखों को सुकून देने वाला नाइट मोड',
    descriptionEn: 'Deep midnight indigo, diya amber & eye-friendly night mode',
    primary: '#0C0F1D',
    secondary: '#F59E0B',
    accent: '#F3DC9B',
    canvas: '#0A0E1B',
    isDark: true,
  },
  {
    id: 'genda-utsav',
    nameHi: 'गेंदा व आम्रपल्लव उत्सव',
    nameEn: 'Marigold & Mango Leaf',
    descriptionHi: 'तोरण आम्रपल्लव हरा, ताज़ा गेंदा केसरिया और हल्दी स्वर्ण',
    descriptionEn: 'Festive mango-leaf emerald, marigold orange & turmeric gold',
    primary: '#0F4C3A',
    secondary: '#D96B16',
    accent: '#EAB308',
    canvas: '#F4F8F2',
  },
  {
    id: 'kashi-kesar',
    nameHi: 'देवार्क कुमकुम राजसी',
    nameEn: 'Deoark Royal Kumkum',
    descriptionHi: 'राजसी कुमकुम सिंदूरी, मंदिर स्वर्ण और कोमल गुलाब-आइवरी',
    descriptionEn: 'Royal kumkum crimson, temple gold & soft rose-ivory',
    primary: '#5C1420',
    secondary: '#C99A2E',
    accent: '#ECC875',
    canvas: '#FDF4F0',
  },
];

export const VALID_APP_THEMES: readonly AppThemeId[] = [
  'sandstone-dawn',
  'surya-kund-teal',
  'sandhya-arghya',
  'usha-prabhat',
  'ratra-deepotsav',
  'genda-utsav',
  'kashi-kesar',
];

export function resolvePraharTheme(date: Date = new Date()): AppThemeId {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const totalMinutes = hour * 60 + minute;
    if (totalMinutes >= 300 && totalMinutes < 720) return 'usha-prabhat';     // 05:00 – 11:59 IST
    if (totalMinutes >= 720 && totalMinutes < 990) return 'sandstone-dawn';   // 12:00 – 16:29 IST
    if (totalMinutes >= 990 && totalMinutes < 1200) return 'sandhya-arghya';  // 16:30 – 19:59 IST
    return 'ratra-deepotsav';                                                 // 20:00 – 04:59 IST (Dark Mode)
  } catch {
    return 'sandstone-dawn';
  }
}

export function isValidAppTheme(value: unknown): value is AppThemeId {
  return typeof value === 'string' && VALID_APP_THEMES.includes(value as AppThemeId);
}

export interface FestivalDayConfig {
  dayNumber: 1 | 2 | 3 | 4;
  key: 'nahay-khay' | 'kharna' | 'sandhya-arghya' | 'usha-arghya';
  nameHi: string;
  nameEn: string;
  shortLabelHi: string;
  dateLabelHi: string;
  tithiHi: string;
  taglineHi: string;
  descriptionHi: string;
  arghyaTime?: string;
  arghyaType?: 'SANDHYA' | 'USHA';
  direction: 'WEST' | 'EAST' | 'NONE';
  isoTimestamp: string;
}

export interface DonationConfig {
  enabled: boolean;
  upiId: string;
  payeeName: string;
  qrImageUrl: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
  cinNumber?: string;
  registeredAddress?: string;
  foundationPan?: string;
  reg12aNumber?: string;
  reg80gNumber: string;
  csrRegNumber?: string;
  acceptsCsr?: boolean;
  signatoryName?: string;
  signatoryTitle?: string;
  taxBenefitNoteHi: string;
  taxBenefitNoteEn: string;
  contactPhone: string;
  contactEmail: string;
}

export const DEFAULT_DONATION_CONFIG: DonationConfig = {
  enabled: true,
  upiId: '',
  payeeName: 'NEXTGEN DEVBHOOMI FOUNDATION',
  qrImageUrl: '/images/donation/nextgen-upi-qr.png',
  bankName: 'State Bank of India (SBI)',
  accountHolder: 'NEXTGEN DEVBHOOMI FOUNDATION',
  accountNumber: '45515098565',
  ifscCode: 'SBIN0012605',
  branchName: '',
  cinNumber: 'U88900BR2026NPL085587',
  registeredAddress: 'Deo, Aurangabad, Bihar - 824202',
  foundationPan: '',
  reg12aNumber: '',
  reg80gNumber: '',
  csrRegNumber: '',
  acceptsCsr: true,
  signatoryName: 'Saurav Agrawal',
  signatoryTitle: 'Director',
  taxBenefitNoteHi:
    'सभी तीर्थ सेवाएँ पूर्णतः निःशुल्क हैं। सेवा सहयोग पूरी तरह स्वैच्छिक है। संस्था 12A, 80G एवं CSR सहयोग हेतु पात्र है (आयकर नियमों एवं पात्रता के अधीन)।',
  taxBenefitNoteEn:
    'All pilgrimage services are completely free. Contributions are strictly voluntary. The Foundation welcomes eligible donations & CSR funding (12A & 80G subject to Income Tax Act rules).',
  contactPhone: '',
  contactEmail: 'nextgendevbhoomi@gmail.com',
};

export type CrowdLevel = 'UNKNOWN' | 'LOW' | 'MODERATE' | 'HIGH';

export interface CrowdSpotConfig {
  id: string;
  labelHi: string;
  labelEn: string;
  level: CrowdLevel;
  noteHi?: string;
}

export interface SevaImpactConfig {
  enabled: boolean;
  pilgrimsAssisted: number;
  prasadDistributed: number;
  activeVolunteers: number;
  freeCamps: number;
}

export const DEFAULT_CROWD_SPOTS: CrowdSpotConfig[] = [
  { id: 'surya-kund', labelHi: 'सूर्य कुंड घाट', labelEn: 'Surya Kund Ghat', level: 'UNKNOWN' },
  { id: 'rudra-kund', labelHi: 'रुद्र कुंड घाट', labelEn: 'Rudra Kund Ghat', level: 'UNKNOWN' },
  { id: 'temple-gate', labelHi: 'सूर्य मंदिर मुख्य द्वार', labelEn: 'Temple Main Gate', level: 'UNKNOWN' },
  { id: 'parking-p1', labelHi: 'पार्किंग P1 (हाई स्कूल)', labelEn: 'Parking P1 (High School)', level: 'UNKNOWN' },
  { id: 'parking-p2', labelHi: 'पार्किंग P2 (डिग्री कॉलेज)', labelEn: 'Parking P2 (Degree College)', level: 'UNKNOWN' },
  { id: 'parking-p3', labelHi: 'पार्किंग P3 (अंबा मोड़)', labelEn: 'Parking P3 (Amba Mor)', level: 'UNKNOWN' },
];

export const DEFAULT_SEVA_IMPACT: SevaImpactConfig = {
  enabled: false,
  pilgrimsAssisted: 0,
  prasadDistributed: 0,
  activeVolunteers: 0,
  freeCamps: 0,
};

export interface FestivalConfig {
  year: number;
  editionLabelHi: string;
  editionLabelEn: string;
  isTimingsVerified: boolean;
  verificationNoteHi: string;
  liveStreamUrl: string;
  controlRoomPhone: string;
  activeTheme?: AppThemeId;
  autoThemeByTime?: boolean;
  showLiveDarshanBanner?: boolean;
  noticeTickerHi?: string;
  noticeTickerEn?: string;
  heroWelcomeHi?: string;
  heroWelcomeEn?: string;
  donation?: DonationConfig;
  crowdSpots?: CrowdSpotConfig[];
  sevaImpact?: SevaImpactConfig;
  updatedAt: string;
  days: FestivalDayConfig[];
}

export const DEFAULT_FESTIVAL_CONFIG: FestivalConfig = {
  year: 2027,
  editionLabelHi: 'देव छठ महापर्व सेवा २०२७',
  editionLabelEn: 'Deo Chhath Mahaparv Seva 2027',
  isTimingsVerified: false,
  verificationNoteHi:
    'अनुमानित पंचांग तिथियाँ (2–5 नवंबर 2027)। सटीक अर्घ्य समय जिला प्रशासन और स्थानीय पंचांग के अनुसार सत्यापित होने पर यहाँ अपडेट किया जाएगा।',
  liveStreamUrl: '',
  controlRoomPhone: '06186-224200',
  activeTheme: 'sandstone-dawn',
  autoThemeByTime: false,
  showLiveDarshanBanner: true,
  noticeTickerHi: '',
  noticeTickerEn: '',
  heroWelcomeHi:
    'देव की पावन धरती पर आपका हार्दिक स्वागत है। छठ व्रतियों एवं श्रद्धालुओं की सेवा में समर्पित। आपकी यात्रा सुरक्षित और मंगलमय हो।',
  heroWelcomeEn:
    'Welcome to the sacred land of Deo. Dedicated public service for all Chhath Vratis and pilgrims. May your pilgrimage be peaceful and blessed.',
  donation: DEFAULT_DONATION_CONFIG,
  crowdSpots: DEFAULT_CROWD_SPOTS,
  sevaImpact: DEFAULT_SEVA_IMPACT,
  updatedAt: '2026-12-25T00:00:00.000Z',
  days: [
    {
      dayNumber: 1,
      key: 'nahay-khay',
      nameHi: 'नहाय-खाय (Nahay-Khay)',
      nameEn: 'Nahay-Khay (Sacred Cleansing)',
      shortLabelHi: 'नहाय-खाय',
      dateLabelHi: '2 नवंबर 2027',
      tithiHi: 'कार्तिक शुक्ल चतुर्थी',
      taglineHi: 'पवित्र स्नान एवं कद्दू-भात का सात्विक प्रसाद',
      descriptionHi:
        'सरोवरों में पवित्र स्नान के उपरांत शुद्ध अरवा चावल, चना दाल एवं कद्दू (लौकी) का प्रसाद ग्रहण किया जाता है।',
      direction: 'NONE',
      isoTimestamp: '2027-11-02T12:00:00+05:30',
    },
    {
      dayNumber: 2,
      key: 'kharna',
      nameHi: 'खरना / लोहंडा (Kharna)',
      nameEn: 'Kharna (36-Hour Nirjala Vrata Begins)',
      shortLabelHi: 'खरना',
      dateLabelHi: '3 नवंबर 2027',
      tithiHi: 'कार्तिक शुक्ल पंचमी',
      taglineHi: 'सायंकाल रसियाव-रोटी का पावन प्रसाद ग्रहण',
      descriptionHi:
        'दिनभर निर्जला उपवास के बाद सांध्यकाल गुड़ की खीर (रसियाव) और रोटी का नैवेद्य अर्पित कर 36-घंटे का निर्जला व्रत प्रारंभ होता है।',
      arghyaTime: '05:18 PM',
      direction: 'WEST',
      isoTimestamp: '2027-11-03T17:18:00+05:30',
    },
    {
      dayNumber: 3,
      key: 'sandhya-arghya',
      nameHi: 'सांध्य अर्घ्य (पहला अर्घ्य)',
      nameEn: 'Sandhya Arghya (Sunset Offering)',
      shortLabelHi: 'सांध्य अर्घ्य',
      dateLabelHi: '4 नवंबर 2027',
      tithiHi: 'कार्तिक शुक्ल षष्ठी',
      taglineHi: 'अस्ताचलगामी भगवान भास्कर को पहला अर्घ्य',
      descriptionHi:
        'सूर्य कुंड व रुद्र कुंड के पवित्र जल में खड़े होकर डूबते हुए सूर्य देव को सूप-दउरा से अर्घ्य अर्पण।',
      arghyaTime: '05:17 PM',
      arghyaType: 'SANDHYA',
      direction: 'WEST',
      isoTimestamp: '2027-11-04T17:17:00+05:30',
    },
    {
      dayNumber: 4,
      key: 'usha-arghya',
      nameHi: 'उषा अर्घ्य व पारण (दूसरा अर्घ्य)',
      nameEn: 'Usha Arghya & Paran (Sunrise Offering)',
      shortLabelHi: 'उषा अर्घ्य',
      dateLabelHi: '5 नवंबर 2027',
      tithiHi: 'कार्तिक शुक्ल सप्तमी',
      taglineHi: 'उदीयमान भुवन भास्कर को प्रातःकालीन अर्घ्य',
      descriptionHi:
        'प्रातःकाल लालिमा बिखरते सूर्य देव को कच्चा दूध और गंगाजल से अर्घ्य देकर 36 घंटे के महाव्रत का पारण।',
      arghyaTime: '06:01 AM',
      arghyaType: 'USHA',
      direction: 'EAST',
      isoTimestamp: '2027-11-05T06:01:00+05:30',
    },
  ],
};

export function isValidFestivalConfig(value: unknown): value is FestivalConfig {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.year !== 'number' ||
    !Number.isInteger(candidate.year) ||
    candidate.year < 2025 ||
    candidate.year > 2050
  ) {
    return false;
  }
  if (!Array.isArray(candidate.days) || candidate.days.length !== 4) return false;
  return candidate.days.every((day) => {
    if (!day || typeof day !== 'object') return false;
    const d = day as Record<string, unknown>;
    return (
      typeof d.isoTimestamp === 'string' &&
      Number.isFinite(Date.parse(d.isoTimestamp)) &&
      typeof d.nameHi === 'string' &&
      d.nameHi.trim().length > 0
    );
  });
}

export function sanitizeFestivalStreamUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidUpiId(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(trimmed);
}

export function sanitizeDonationQrUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300);
  }
  return sanitizeFestivalStreamUrl(trimmed).slice(0, 500);
}

export function sanitizeDonationConfig(raw: unknown): DonationConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawUpi = String(src.upiId || '').trim();
  const safeIfsc = String(src.ifscCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 11);
  const safeAccount = String(src.accountNumber || '')
    .replace(/[^0-9 -]/g, '')
    .trim()
    .slice(0, 24);
  const safeEmail = String(src.contactEmail || DEFAULT_DONATION_CONFIG.contactEmail)
    .trim()
    .slice(0, 120);
  const safePhone = String(src.contactPhone || '')
    .replace(/[^0-9+ -]/g, '')
    .trim()
    .slice(0, 20);

  return {
    enabled: src.enabled !== false,
    upiId: isValidUpiId(rawUpi) ? rawUpi : '',
    payeeName: String(src.payeeName || DEFAULT_DONATION_CONFIG.payeeName).trim().slice(0, 100),
    qrImageUrl: sanitizeDonationQrUrl(String(src.qrImageUrl || DEFAULT_DONATION_CONFIG.qrImageUrl)),
    bankName: String(src.bankName || '').trim().slice(0, 100),
    accountHolder: String(src.accountHolder || DEFAULT_DONATION_CONFIG.accountHolder).trim().slice(0, 120),
    accountNumber: safeAccount,
    ifscCode: safeIfsc,
    branchName: String(src.branchName || '').trim().slice(0, 120),
    cinNumber: String(src.cinNumber || DEFAULT_DONATION_CONFIG.cinNumber || '')
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .trim()
      .slice(0, 30),
    registeredAddress: String(
      src.registeredAddress || DEFAULT_DONATION_CONFIG.registeredAddress || ''
    )
      .trim()
      .slice(0, 220),
    foundationPan: String(src.foundationPan || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .trim()
      .slice(0, 12),
    reg12aNumber: String(src.reg12aNumber || '')
      .toUpperCase()
      .replace(/[^A-Z0-9/-]/g, '')
      .trim()
      .slice(0, 40),
    reg80gNumber: String(src.reg80gNumber || '')
      .toUpperCase()
      .replace(/[^A-Z0-9/-]/g, '')
      .trim()
      .slice(0, 40),
    csrRegNumber: String(src.csrRegNumber || '')
      .toUpperCase()
      .replace(/[^A-Z0-9/-]/g, '')
      .trim()
      .slice(0, 40),
    acceptsCsr: src.acceptsCsr !== false,
    signatoryName: String(src.signatoryName || DEFAULT_DONATION_CONFIG.signatoryName || '')
      .trim()
      .slice(0, 80),
    signatoryTitle: String(src.signatoryTitle || DEFAULT_DONATION_CONFIG.signatoryTitle || '')
      .trim()
      .slice(0, 80),
    taxBenefitNoteHi: String(src.taxBenefitNoteHi || DEFAULT_DONATION_CONFIG.taxBenefitNoteHi)
      .trim()
      .slice(0, 500),
    taxBenefitNoteEn: String(src.taxBenefitNoteEn || DEFAULT_DONATION_CONFIG.taxBenefitNoteEn)
      .trim()
      .slice(0, 500),
    contactPhone: safePhone,
    contactEmail: safeEmail.includes('@') ? safeEmail : DEFAULT_DONATION_CONFIG.contactEmail,
  };
}

const VALID_CROWD_LEVELS = new Set<CrowdLevel>(['UNKNOWN', 'LOW', 'MODERATE', 'HIGH']);

export function sanitizeCrowdSpots(raw: unknown): CrowdSpotConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_CROWD_SPOTS;
  return DEFAULT_CROWD_SPOTS.map((base) => {
    const match = raw.find(
      (item) => item && typeof item === 'object' && (item as Record<string, unknown>).id === base.id
    ) as Record<string, unknown> | undefined;
    const rawLevel = String(match?.level || 'UNKNOWN').toUpperCase() as CrowdLevel;
    return {
      ...base,
      level: VALID_CROWD_LEVELS.has(rawLevel) ? rawLevel : 'UNKNOWN',
      noteHi: String(match?.noteHi || '').trim().slice(0, 80) || undefined,
    };
  });
}

export function sanitizeSevaImpact(raw: unknown): SevaImpactConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const safeCount = (v: unknown) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(Math.round(n), 100000000);
  };
  return {
    enabled: Boolean(src.enabled),
    pilgrimsAssisted: safeCount(src.pilgrimsAssisted),
    prasadDistributed: safeCount(src.prasadDistributed),
    activeVolunteers: safeCount(src.activeVolunteers),
    freeCamps: safeCount(src.freeCamps),
  };
}
