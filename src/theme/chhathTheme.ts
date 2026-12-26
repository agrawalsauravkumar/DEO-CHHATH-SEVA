/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * DEO CHHATH SEVA — "DEOARK SANDSTONE & VERMILION DAWN"
 * Unique Heritage Design System for Deo Surya Mandir, Bihar
 * NEXTGEN DEVBHOOMI FOUNDATION — "रास्ता भी • सहायता भी • सेवा भी"
 */

export const CHHATH_THEME = {
  branding: {
    appName: 'DEO CHHATH SEVA',
    tagline: 'रास्ता भी • सहायता भी • सेवा भी',
    organization: 'NEXTGEN DEVBHOOMI FOUNDATION',
    subTitleHi: 'देव छठ सेवा • NEXTGEN DEVBHOOMI FOUNDATION',
    initiativeTitleHi: 'सार्वजनिक सेवा पहल',
    locationHi: 'देव • औरंगाबाद • बिहार',
  },

  tokens: {
    royalBlue: '#171D38',
    riverBlue: '#22294D',
    sunriseSaffron: '#C85518',
    deepSaffron: '#A93F0B',
    goldenYellow: '#E7C266',
    cream: '#FAF4EA',
    deepRed: '#A92638',
    leafGreen: '#126165',
    white: '#FFFDF9',

    softIvory: '#FFFDF9',
    charcoal: '#1E1916',
    slateMuted: '#4B4038',
    stoneSubtle: '#786B61',
    borderGold: 'rgba(201, 154, 46, 0.38)',
    borderBlue: 'rgba(23, 29, 56, 0.22)',
  },

  typography: {
    hindiFont: "'Noto Sans Devanagari', 'Nirmala UI', sans-serif",
    englishFont: "'Inter', 'Noto Sans Devanagari', sans-serif",
    fontFamily: "'Noto Sans Devanagari', 'Inter', 'Nirmala UI', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },

  colors: {
    primary: {
      DEFAULT: '#171D38',
      river: '#22294D',
      light: '#126165',
      dark: '#0F1326',
      contrast: '#FFFDF9',
    },
    secondary: {
      DEFAULT: '#C85518',
      deep: '#A93F0B',
      light: '#DE6E26',
      dark: '#8C3105',
      contrast: '#FFFDF9',
    },
    accent: {
      DEFAULT: '#E7C266',
      light: '#F3DC9B',
      dark: '#C99A2E',
      contrast: '#171D38',
    },
    green: {
      DEFAULT: '#126165',
      light: '#1E7F84',
      dark: '#0E4B4E',
      contrast: '#FFFDF9',
    },
    background: {
      DEFAULT: '#FAF4EA',
      soft: '#FFFDF9',
      card: '#FFFDF9',
    },
    emergency: {
      DEFAULT: '#A92638',
      light: '#C83246',
      dark: '#7F1828',
      contrast: '#FFFDF9',
    },
    success: {
      DEFAULT: '#126165',
      badge: '#E7F3F2',
      border: '#72B4B7',
      text: '#0E4B4E',
    },
    warning: {
      DEFAULT: '#C99A2E',
      badge: '#FBF3DE',
      border: '#E7C266',
      text: '#6E4E12',
    },
    offline: {
      DEFAULT: '#786B61',
      badge: '#F4EDE2',
      border: '#D9CBB8',
      text: '#4B4038',
    },
    online: {
      DEFAULT: '#126165',
      badge: '#E7F3F2',
      border: '#72B4B7',
      text: '#0E4B4E',
    },
    verified: {
      badge: '#ECEEF7',
      border: '#22294D',
      text: '#171D38',
      icon: '#126165',
    },
  },
} as const;

export type ChhathThemeType = typeof CHHATH_THEME;
