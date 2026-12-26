/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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

export interface FestivalConfig {
  year: number;
  editionLabelHi: string;
  editionLabelEn: string;
  isTimingsVerified: boolean;
  verificationNoteHi: string;
  liveStreamUrl: string;
  controlRoomPhone: string;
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
  controlRoomPhone: '112',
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
