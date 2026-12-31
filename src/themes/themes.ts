import type { ThemeId } from '../domain/types';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  motifLabel: string;
  metaThemeColor: string;
  swatches: [string, string, string, string];
  chartColors: {
    primary: string;
    secondary: string;
    accent: string;
    muted: string;
    grid: string;
    fajr: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  };
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  matcha: {
    id: 'matcha',
    name: 'Matcha',
    tagline: 'Peaceful Garden',
    description: 'Sage green, warm matcha, and soft cream with botanical leaves and florals.',
    motifLabel: 'Botanical leaves & florals',
    metaThemeColor: '#638462',
    swatches: ['#F7F5EE', '#DCE8D5', '#88A883', '#567555'],
    chartColors: {
      primary: '#5E825C',
      secondary: '#9BB894',
      accent: '#C9A86A',
      muted: '#C8CFC1',
      grid: '#E4E9DF',
      fajr: '#789B9E',
      dhuhr: '#638462',
      asr: '#A9B87A',
      maghrib: '#C9966B',
      isha: '#5C6F82',
    },
  },
  'baby-pink': {
    id: 'baby-pink',
    name: 'Baby Pink',
    tagline: 'Soft Journal',
    description: 'Blush pink, pastel rose, and ivory adorned with delicate bows, blossoms, and hearts.',
    motifLabel: 'Bows, flowers & hearts',
    metaThemeColor: '#C47791',
    swatches: ['#FDF7F8', '#F8E3EA', '#E4A8BC', '#B86A84'],
    chartColors: {
      primary: '#C2728D',
      secondary: '#E7B3C4',
      accent: '#D8A27F',
      muted: '#DFCCD2',
      grid: '#F2E2E7',
      fajr: '#A688B8',
      dhuhr: '#C2728D',
      asr: '#DF9BA8',
      maghrib: '#D89682',
      isha: '#876B8E',
    },
  },
  'baby-blue': {
    id: 'baby-blue',
    name: 'Baby Blue',
    tagline: 'Dreamy Sky',
    description: 'Powder blue, crisp white, and soft lavender accents with clouds, stars, and moons.',
    motifLabel: 'Clouds, stars & moons',
    metaThemeColor: '#5D89B8',
    swatches: ['#F3F8FD', '#DFECF9', '#99BEE2', '#5680AE'],
    chartColors: {
      primary: '#5A85B5',
      secondary: '#A5B4DB',
      accent: '#8D86C9',
      muted: '#C8D6E6',
      grid: '#E2ECF6',
      fajr: '#6BA3BE',
      dhuhr: '#5A85B5',
      asr: '#8D9FD6',
      maghrib: '#A98CC4',
      isha: '#4C648F',
    },
  },
  coffee: {
    id: 'coffee',
    name: 'Coffee',
    tagline: 'Cozy Minimalist',
    description: 'Mocha brown, caramel, warm beige, and cream for a calm, timeless planner feel.',
    motifLabel: 'Warm minimalist linen',
    metaThemeColor: '#7C5A44',
    swatches: ['#F6F1EA', '#EAE0D2', '#C59A73', '#7A5741'],
    chartColors: {
      primary: '#7A5741',
      secondary: '#C59A73',
      accent: '#A07B5B',
      muted: '#D3C5B6',
      grid: '#EAE0D5',
      fajr: '#8B8E94',
      dhuhr: '#7A5741',
      asr: '#B98E63',
      maghrib: '#A76A54',
      isha: '#5B4940',
    },
  },
};

export const THEME_LIST: ThemeDefinition[] = [
  THEMES.matcha,
  THEMES['baby-pink'],
  THEMES['baby-blue'],
  THEMES.coffee,
];

export function applyThemeToDocument(
  themeId: ThemeId,
  options?: { highContrast?: boolean; reducedMotion?: boolean }
): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', themeId);

  if (options?.highContrast) {
    root.setAttribute('data-contrast', 'high');
  } else {
    root.removeAttribute('data-contrast');
  }

  if (options?.reducedMotion) {
    root.setAttribute('data-reduced-motion', 'true');
  } else {
    root.removeAttribute('data-reduced-motion');
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEMES[themeId].metaThemeColor);
  }
}
