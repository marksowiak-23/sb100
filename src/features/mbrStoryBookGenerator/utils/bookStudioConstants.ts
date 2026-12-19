/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StoryBookChapterInput {
  mbrStoryId: string;
  title: string;
  subtitle?: string | null;
  partTitle: string;
  partSortOrder: number;
  chapterSortOrder: number;
  content: string;
  photoUrl?: string | null;
  photoCaption?: string | null;
  includePhoto: boolean;
  publishedDate?: string | null;
}

export interface TrimSpec {
  label: string;
  width: number;
  height: number;
  insideMargin: number;
  outsideMargin: number;
  topMargin: number;
  bottomMargin: number;
}

export const TRIM_SPECS: Record<string, TrimSpec> = {
  TRADE_6X9: {
    label: 'Trade Paperback (6" x 9")',
    width: 432,
    height: 648,
    insideMargin: 58,
    outsideMargin: 44,
    topMargin: 52,
    bottomMargin: 54,
  },
  ROYAL_614X921: {
    label: 'Royal Hardcover (6.14" x 9.21")',
    width: 442.08,
    height: 663.12,
    insideMargin: 60,
    outsideMargin: 46,
    topMargin: 54,
    bottomMargin: 56,
  },
  DIGEST_55X85: {
    label: 'Pocket Digest (5.5" x 8.5")',
    width: 396,
    height: 612,
    insideMargin: 52,
    outsideMargin: 40,
    topMargin: 48,
    bottomMargin: 50,
  },
  EXEC_725X105: {
    label: 'Executive Keepsake (7.25" x 10.5")',
    width: 522,
    height: 756,
    insideMargin: 64,
    outsideMargin: 50,
    topMargin: 58,
    bottomMargin: 60,
  },
  LETTER_85X11: {
    label: 'US Letter (8.5" x 11")',
    width: 612,
    height: 792,
    insideMargin: 68,
    outsideMargin: 54,
    topMargin: 62,
    bottomMargin: 64,
  },
  A4: {
    label: 'A4 International (210mm x 297mm)',
    width: 595.28,
    height: 841.89,
    insideMargin: 66,
    outsideMargin: 52,
    topMargin: 62,
    bottomMargin: 64,
  },
};

export interface CoverThemePalette {
  name: string;
  bgRgb: [number, number, number];
  secondaryBgRgb: [number, number, number];
  accentRgb: [number, number, number];
  textRgb: [number, number, number];
  mutedTextRgb: [number, number, number];
  bgHex: string;
  accentHex: string;
  textHex: string;
}

export const COVER_THEME_PALETTES: Record<string, CoverThemePalette> = {
  AMBER: {
    name: 'Warm Amber & Cream',
    bgRgb: [251, 247, 238],
    secondaryBgRgb: [242, 233, 216],
    accentRgb: [180, 118, 42],
    textRgb: [41, 32, 24],
    mutedTextRgb: [115, 96, 76],
    bgHex: '#FBF7EE',
    accentHex: '#B4762A',
    textHex: '#292018',
  },
  NAVY_GOLD: {
    name: 'Heirloom Navy & Gold',
    bgRgb: [20, 34, 56],
    secondaryBgRgb: [30, 48, 76],
    accentRgb: [212, 175, 95],
    textRgb: [248, 245, 238],
    mutedTextRgb: [188, 198, 214],
    bgHex: '#142238',
    accentHex: '#D4AF5F',
    textHex: '#F8F5EE',
  },
  BURGUNDY: {
    name: 'Royal Burgundy',
    bgRgb: [74, 21, 33],
    secondaryBgRgb: [96, 30, 45],
    accentRgb: [218, 184, 120],
    textRgb: [252, 248, 242],
    mutedTextRgb: [214, 192, 196],
    bgHex: '#4A1521',
    accentHex: '#DAB878',
    textHex: '#FCF8F2',
  },
  EMERALD: {
    name: 'Forest Emerald',
    bgRgb: [22, 53, 43],
    secondaryBgRgb: [32, 70, 57],
    accentRgb: [201, 169, 106],
    textRgb: [246, 244, 238],
    mutedTextRgb: [182, 201, 193],
    bgHex: '#16352B',
    accentHex: '#C9A96A',
    textHex: '#F6F4EE',
  },
  SLATE: {
    name: 'Midnight Slate',
    bgRgb: [38, 44, 54],
    secondaryBgRgb: [52, 60, 72],
    accentRgb: [186, 196, 210],
    textRgb: [248, 250, 252],
    mutedTextRgb: [176, 184, 196],
    bgHex: '#262C36',
    accentHex: '#BAC4D2',
    textHex: '#F8FAFC',
  },
  MONOCHROME: {
    name: 'Minimalist Ink',
    bgRgb: [250, 250, 249],
    secondaryBgRgb: [238, 238, 235],
    accentRgb: [35, 35, 35],
    textRgb: [20, 20, 20],
    mutedTextRgb: [105, 105, 105],
    bgHex: '#FAFAF9',
    accentHex: '#232323',
    textHex: '#141414',
  },
};

const ROMAN_NUMERALS = [
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'
];

export function toRoman(num: number): string {
  return ROMAN_NUMERALS[num - 1] || String(num);
}
