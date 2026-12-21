/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { MbrStoryBook } from '@/src/services/api';
import {
  StoryBookChapterInput,
  TrimSpec,
  TRIM_SPECS,
  CoverThemePalette,
  COVER_THEME_PALETTES,
  toRoman,
} from './bookStudioConstants';
import type { BookInfoCardPanelData, InfoCardPlacement } from './bookInfoCardUtils';

export type { StoryBookChapterInput, TrimSpec, CoverThemePalette };
export { TRIM_SPECS, COVER_THEME_PALETTES, toRoman };

export interface GenerateStoryBookPdfOptions {
  book: Partial<MbrStoryBook>;
  chapters: StoryBookChapterInput[];
  infoCardPanels?: BookInfoCardPanelData[];
  infoCardPlacement?: InfoCardPlacement;
  mode?: 'full' | 'pod-interior' | 'cover-spread';
  returnBlob?: boolean;
}

async function loadImageAsDataUrl(url?: string | null): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (!url || !url.trim()) return null;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth || 600, height: img.naturalHeight || 400 });
      img.onerror = () => resolve({ width: 600, height: 400 });
      img.src = dataUrl;
    });
    return { dataUrl, ...dims };
  } catch {
    return null;
  }
}

/**
 * Center-crops an image using CSS `object-cover` math onto an offscreen canvas
 * matching the exact target aspect ratio so jsPDF `addImage` renders with zero
 * stretching or distortion (identical to the Live Book Preview).
 */
async function cropImageToCoverBox(
  img: { dataUrl: string; width: number; height: number },
  targetWidthPt: number,
  targetHeightPt: number,
  options?: { oval?: boolean; bgRgb?: [number, number, number] }
): Promise<string> {
  try {
    const imageEl = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = img.dataUrl;
    });

    const natW = imageEl.naturalWidth || img.width || 600;
    const natH = imageEl.naturalHeight || img.height || 400;
    const targetRatio = targetWidthPt / targetHeightPt;
    const srcRatio = natW / natH;

    let sx = 0;
    let sy = 0;
    let sw = natW;
    let sh = natH;
    if (srcRatio > targetRatio) {
      sw = natH * targetRatio;
      sx = (natW - sw) / 2;
    } else if (srcRatio < targetRatio) {
      sh = natW / targetRatio;
      sy = (natH - sh) / 2;
    }

    // ~288 DPI print-grade canvas capped at 2400px on the longest edge
    const maxDim = 2400;
    let canvasW = Math.max(1, Math.round(targetWidthPt * 4));
    let canvasH = Math.max(1, Math.round(targetHeightPt * 4));
    if (Math.max(canvasW, canvasH) > maxDim) {
      const scale = maxDim / Math.max(canvasW, canvasH);
      canvasW = Math.max(1, Math.round(canvasW * scale));
      canvasH = Math.max(1, Math.round(canvasH * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return img.dataUrl;

    if (options?.bgRgb) {
      ctx.fillStyle = `rgb(${options.bgRgb[0]}, ${options.bgRgb[1]}, ${options.bgRgb[2]})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    if (options?.oval) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(canvasW / 2, canvasH / 2, canvasW / 2, canvasH / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(imageEl, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
      ctx.restore();
    } else {
      ctx.drawImage(imageEl, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
    }

    return canvas.toDataURL('image/jpeg', 0.94);
  } catch {
    return img.dataUrl;
  }
}

function cleanStoryParagraphs(rawContent: string): string[] {
  if (!rawContent) return [];
  const normalized = rawContent
    .replace(/\r\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  return normalized
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

const embeddedFontBase64Cache = new Map<string, string>();

const EMBEDDED_FONT_FAMILIES: Record<
  'times' | 'helvetica' | 'courier',
  { familyName: string; filePrefix: string }
> = {
  times: { familyName: 'LiberationSerif', filePrefix: 'LiberationSerif' },
  helvetica: { familyName: 'LiberationSans', filePrefix: 'LiberationSans' },
  courier: { familyName: 'LiberationMono', filePrefix: 'LiberationMono' },
};

const EMBEDDED_FONT_STYLES: Array<{ style: 'normal' | 'bold' | 'italic' | 'bolditalic'; suffix: string }> = [
  { style: 'normal', suffix: 'Regular' },
  { style: 'bold', suffix: 'Bold' },
  { style: 'italic', suffix: 'Italic' },
  { style: 'bolditalic', suffix: 'BoldItalic' },
];

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(chunks.join(''));
}

async function fetchFontBase64(filename: string): Promise<string> {
  const cached = embeddedFontBase64Cache.get(filename);
  if (cached) return cached;
  const resp = await fetch(`/fonts/${filename}`);
  if (!resp.ok) {
    throw new Error(`Failed to load embedded PDF font '/fonts/${filename}' (${resp.status})`);
  }
  const buf = await resp.arrayBuffer();
  const b64 = arrayBufferToBase64(buf);
  embeddedFontBase64Cache.set(filename, b64);
  return b64;
}

/**
 * Registers and embeds all 4 TrueType styles (normal, bold, italic, bolditalic)
 * into a jsPDF instance so 100% of fonts in the generated PDF are embedded
 * (strictly required by Lulu Direct Print-on-Demand preflight).
 */
async function registerEmbeddedBookFont(
  doc: jsPDF,
  requestedFamily: 'times' | 'helvetica' | 'courier'
): Promise<string> {
  const spec = EMBEDDED_FONT_FAMILIES[requestedFamily] || EMBEDDED_FONT_FAMILIES.times;
  try {
    const loaded = await Promise.all(
      EMBEDDED_FONT_STYLES.map(async ({ style, suffix }) => {
        const filename = `${spec.filePrefix}-${suffix}.ttf`;
        const b64 = await fetchFontBase64(filename);
        return { style, filename, b64 };
      })
    );
    for (const { style, filename, b64 } of loaded) {
      doc.addFileToVFS(filename, b64);
      doc.addFont(filename, spec.familyName, style);
    }
    doc.setFont(spec.familyName, 'normal');
    return spec.familyName;
  } catch (err) {
    console.warn('Could not load embedded TTF fonts; falling back to standard PDF font:', err);
    return requestedFamily;
  }
}

export async function generateStoryBookPdf({
  book,
  chapters,
  infoCardPanels = [],
  infoCardPlacement = 'topic_end',
  mode = 'full',
  returnBlob = false,
}: GenerateStoryBookPdfOptions): Promise<Blob | void> {
  const trimCode = book.bookTrimSizeCd || 'TRADE_6X9';
  const trim = TRIM_SPECS[trimCode] || TRIM_SPECS.TRADE_6X9;
  const themeCode = book.bookCoverThemeCd || 'AMBER';
  const palette = COVER_THEME_PALETTES[themeCode] || COVER_THEME_PALETTES.AMBER;
  const coverLayout = book.bookCoverLayoutCd || 'CLASSIC_FRAME';
  const requestedFont = (book.bookFontFamilyCd || 'times') as 'times' | 'helvetica' | 'courier';
  const baseFontSize = Number(book.bookFontSizePt) || 11;
  const lineHeight = Math.round(baseFontSize * 1.55 * 10) / 10;

  const bookTitle = (book.bookTitle || 'My Life Stories').trim();
  const bookSubtitle = (book.bookSubtitle || '').trim();
  const authorName = (book.bookAuthorDisplayName || 'StoryBook Member').trim();
  const volumeLabel = (book.bookVolumeLabel || '').trim();
  const copyrightYear = book.bookCopyrightYear || new Date().getFullYear();

  // Preload images concurrently
  const [coverImg, authorImg, ...chapterImgs] = await Promise.all([
    loadImageAsDataUrl(book.bookCoverPhotoUrl),
    loadImageAsDataUrl(book.bookAboutAuthorPhotoUrl),
    ...chapters.map((ch) =>
      book.bookIncludeStoryPhotos !== false && ch.includePhoto && ch.photoUrl
        ? loadImageAsDataUrl(ch.photoUrl)
        : Promise.resolve(null)
    ),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [trim.width, trim.height],
    putOnlyUsedFonts: true,
  });

  // Embed TrueType font family so Lulu POD preflight passes 100% font-embedding checks
  const fontName = await registerEmbeddedBookFont(doc, requestedFont);

  const pageWidth = trim.width;
  const pageHeight = trim.height;

  // Helper to get mirrored margins for a given 1-based interior page number
  // Odd pages (1, 3, 5...) are right-hand (recto): left margin is inside (gutter), right margin is outside
  // Even pages (2, 4, 6...) are left-hand (verso): left margin is outside, right margin is inside (gutter)
  const getMarginsForPage = (interiorPageNum: number) => {
    const isRecto = interiorPageNum % 2 === 1;
    const left = isRecto ? trim.insideMargin : trim.outsideMargin;
    const right = isRecto ? trim.outsideMargin : trim.insideMargin;
    return {
      left,
      right,
      top: trim.topMargin,
      bottom: trim.bottomMargin,
      contentWidth: pageWidth - left - right,
      centerX: left + (pageWidth - left - right) / 2,
    };
  };

  let currentInteriorPage = 0;
  let tocPageStart = 0;
  let tocPageCount = 0;

  interface TocEntry {
    type: 'part' | 'chapter' | 'matter';
    label: string;
    sublabel?: string;
    pageNumber: number;
  }
  const tocEntries: TocEntry[] = [];

  const addInteriorPage = () => {
    if (currentInteriorPage > 0 || mode === 'full') {
      doc.addPage([pageWidth, pageHeight], 'portrait');
    }
    currentInteriorPage += 1;
    // subtle warm cream background for full mode, pure white for POD interior
    if (mode === 'full') {
      doc.setFillColor(253, 252, 249);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');
    }
    return getMarginsForPage(currentInteriorPage);
  };

  const drawRunningHeaderAndFolio = (
    interiorPageNum: number,
    sectionTitle: string,
    suppressHeader: boolean = false
  ) => {
    const m = getMarginsForPage(interiorPageNum);
    const isRecto = interiorPageNum % 2 === 1;

    if (!suppressHeader) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(130, 122, 112);
      const headerText = isRecto ? sectionTitle : bookTitle;
      const truncated = headerText.length > 52 ? headerText.slice(0, 49) + '...' : headerText;
      doc.text(truncated, m.centerX, m.top - 18, { align: 'center' });

      doc.setDrawColor(225, 219, 210);
      doc.setLineWidth(0.4);
      doc.line(m.left, m.top - 11, pageWidth - m.right, m.top - 11);
    }

    // Bottom page folio
    doc.setFont(fontName, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(115, 108, 98);
    doc.text(`${interiorPageNum}`, m.centerX, pageHeight - m.bottom + 24, { align: 'center' });
  };

  // =========================================================================
  // 1. FRONT COVER (when mode === 'full')
  // =========================================================================
  if (mode === 'full') {
    doc.setFillColor(...palette.bgRgb);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    if (coverLayout === 'HERO_BLEED' && coverImg) {
      // Draw cover photo filling top 58% of cover with object-cover center crop (no distortion)
      const heroH = pageHeight * 0.58;
      const croppedHero = await cropImageToCoverBox(coverImg, pageWidth, heroH, {
        bgRgb: palette.secondaryBgRgb,
      });
      doc.addImage(croppedHero, 'JPEG', 0, 0, pageWidth, heroH, undefined, 'FAST');
      // Bottom band
      doc.setFillColor(...palette.bgRgb);
      doc.rect(0, heroH, pageWidth, pageHeight - heroH, 'F');
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(2);
      doc.line(0, heroH, pageWidth, heroH);

      let y = heroH + 42;
      if (volumeLabel) {
        doc.setFont(fontName, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...palette.accentRgb);
        doc.text(volumeLabel.toUpperCase(), pageWidth / 2, y, { align: 'center' });
        y += 24;
      }
      doc.setFont(fontName, 'bold');
      doc.setFontSize(24);
      doc.setTextColor(...palette.textRgb);
      const titleLines = doc.splitTextToSize(bookTitle, pageWidth - 80);
      doc.text(titleLines, pageWidth / 2, y, { align: 'center' });
      y += titleLines.length * 28 + 8;

      if (bookSubtitle) {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(12);
        doc.setTextColor(...palette.mutedTextRgb);
        const subLines = doc.splitTextToSize(bookSubtitle, pageWidth - 96);
        doc.text(subLines, pageWidth / 2, y, { align: 'center' });
      }

      doc.setFont(fontName, 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...palette.textRgb);
      doc.text(authorName.toUpperCase(), pageWidth / 2, pageHeight - 44, { align: 'center' });
    } else if (coverLayout === 'PORTRAIT_MEDALLION') {
      // Outer frame
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1.2);
      doc.rect(28, 28, pageWidth - 56, pageHeight - 56);

      let y = 78;
      if (volumeLabel) {
        doc.setFont(fontName, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...palette.accentRgb);
        doc.text(volumeLabel.toUpperCase(), pageWidth / 2, y, { align: 'center' });
        y += 24;
      }

      doc.setFont(fontName, 'bold');
      doc.setFontSize(24);
      doc.setTextColor(...palette.textRgb);
      const titleLines = doc.splitTextToSize(bookTitle, pageWidth - 100);
      doc.text(titleLines, pageWidth / 2, y, { align: 'center' });
      y += titleLines.length * 28 + 8;

      if (bookSubtitle) {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(12);
        doc.setTextColor(...palette.mutedTextRgb);
        const subLines = doc.splitTextToSize(bookSubtitle, pageWidth - 110);
        doc.text(subLines, pageWidth / 2, y, { align: 'center' });
        y += subLines.length * 16 + 16;
      }

      // Centered oval medallion portrait matching Live Book Preview (w-36 h-44)
      const boxW = Math.min(180, pageWidth - 140);
      const boxH = boxW * (44 / 36);
      const boxX = (pageWidth - boxW) / 2;
      const boxY = Math.max(y + 12, pageHeight * 0.40);
      const centerX = boxX + boxW / 2;
      const centerY = boxY + boxH / 2;
      doc.setFillColor(...palette.secondaryBgRgb);
      doc.ellipse(centerX, centerY, boxW / 2 + 5, boxH / 2 + 5, 'F');
      if (coverImg) {
        const croppedOval = await cropImageToCoverBox(coverImg, boxW, boxH, {
          oval: true,
          bgRgb: palette.secondaryBgRgb,
        });
        doc.addImage(croppedOval, 'JPEG', boxX, boxY, boxW, boxH, undefined, 'FAST');
      } else {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(10);
        doc.setTextColor(...palette.mutedTextRgb);
        doc.text('Family Heirloom Edition', pageWidth / 2, centerY, { align: 'center' });
      }
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1.5);
      doc.ellipse(centerX, centerY, boxW / 2 + 5, boxH / 2 + 5, 'S');

      doc.setFont(fontName, 'bold');
      doc.setFontSize(13);
      doc.setTextColor(...palette.textRgb);
      doc.text(authorName, pageWidth / 2, pageHeight - 56, { align: 'center' });
    } else if (coverLayout === 'MINIMAL_LINEN') {
      // Left spine accent bar
      doc.setFillColor(...palette.accentRgb);
      doc.rect(0, 0, 18, pageHeight, 'F');

      let y = pageHeight * 0.28;
      if (volumeLabel) {
        doc.setFont(fontName, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...palette.accentRgb);
        doc.text(volumeLabel.toUpperCase(), 58, y);
        y += 22;
      }
      doc.setFont(fontName, 'bold');
      doc.setFontSize(28);
      doc.setTextColor(...palette.textRgb);
      const titleLines = doc.splitTextToSize(bookTitle, pageWidth - 100);
      doc.text(titleLines, 58, y);
      y += titleLines.length * 32 + 10;

      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1.5);
      doc.line(58, y, 138, y);
      y += 24;

      if (bookSubtitle) {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(13);
        doc.setTextColor(...palette.mutedTextRgb);
        const subLines = doc.splitTextToSize(bookSubtitle, pageWidth - 110);
        doc.text(subLines, 58, y);
        y += subLines.length * 18 + 24;
      }

      if (coverImg) {
        const imgSize = Math.min(140, pageWidth - 140);
        const imgY = Math.max(y, pageHeight * 0.52);
        const croppedSq = await cropImageToCoverBox(coverImg, imgSize, imgSize, {
          bgRgb: palette.secondaryBgRgb,
        });
        doc.setDrawColor(...palette.accentRgb);
        doc.setLineWidth(1);
        doc.rect(58 - 2, imgY - 2, imgSize + 4, imgSize + 4);
        doc.addImage(croppedSq, 'JPEG', 58, imgY, imgSize, imgSize, undefined, 'FAST');
      }

      doc.setFont(fontName, 'normal');
      doc.setFontSize(12);
      doc.setTextColor(...palette.textRgb);
      doc.text(authorName, 58, pageHeight - 64);
    } else {
      // CLASSIC_FRAME (default)
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1.8);
      doc.rect(26, 26, pageWidth - 52, pageHeight - 52);
      doc.setLineWidth(0.6);
      doc.rect(32, 32, pageWidth - 64, pageHeight - 64);

      let y = pageHeight * 0.24;
      if (volumeLabel) {
        doc.setFont(fontName, 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...palette.accentRgb);
        doc.text(volumeLabel.toUpperCase(), pageWidth / 2, y, { align: 'center' });
        y += 28;
      }

      doc.setFont(fontName, 'bold');
      doc.setFontSize(26);
      doc.setTextColor(...palette.textRgb);
      const titleLines = doc.splitTextToSize(bookTitle, pageWidth - 110);
      doc.text(titleLines, pageWidth / 2, y, { align: 'center' });
      y += titleLines.length * 31 + 12;

      // Ornamental divider
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(0.9);
      doc.line(pageWidth / 2 - 48, y, pageWidth / 2 + 48, y);
      y += 24;

      if (bookSubtitle) {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(13);
        doc.setTextColor(...palette.mutedTextRgb);
        const subLines = doc.splitTextToSize(bookSubtitle, pageWidth - 120);
        doc.text(subLines, pageWidth / 2, y, { align: 'center' });
        y += subLines.length * 18 + 20;
      }

      if (coverImg) {
        const imgSize = Math.min(165, pageWidth - 140);
        const imgX = (pageWidth - imgSize) / 2;
        const imgY = Math.max(y + 10, pageHeight * 0.48);
        const croppedSq = await cropImageToCoverBox(coverImg, imgSize, imgSize, {
          bgRgb: palette.secondaryBgRgb,
        });
        doc.setDrawColor(...palette.accentRgb);
        doc.setLineWidth(1);
        doc.rect(imgX - 3, imgY - 3, imgSize + 6, imgSize + 6);
        doc.addImage(croppedSq, 'JPEG', imgX, imgY, imgSize, imgSize, undefined, 'FAST');
      }

      doc.setFont(fontName, 'bold');
      doc.setFontSize(13);
      doc.setTextColor(...palette.textRgb);
      doc.text(authorName, pageWidth / 2, pageHeight - 68, { align: 'center' });
    }
  }

  // =========================================================================
  // 2. HALF-TITLE & FULL TITLE PAGE
  // =========================================================================
  {
    const m = addInteriorPage();
    doc.setFont(fontName, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(35, 30, 26);
    const halfLines = doc.splitTextToSize(bookTitle, m.contentWidth - 40);
    doc.text(halfLines, m.centerX, pageHeight * 0.38, { align: 'center' });
  }

  // Full Title Page
  {
    const m = addInteriorPage();
    let y = pageHeight * 0.24;
    if (volumeLabel) {
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(140, 110, 75);
      doc.text(volumeLabel.toUpperCase(), m.centerX, y, { align: 'center' });
      y += 26;
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(24);
    doc.setTextColor(25, 22, 18);
    const titleLines = doc.splitTextToSize(bookTitle, m.contentWidth - 20);
    doc.text(titleLines, m.centerX, y, { align: 'center' });
    y += titleLines.length * 29 + 12;

    if (bookSubtitle) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(13);
      doc.setTextColor(95, 88, 78);
      const subLines = doc.splitTextToSize(bookSubtitle, m.contentWidth - 36);
      doc.text(subLines, m.centerX, y, { align: 'center' });
      y += subLines.length * 18 + 18;
    }

    doc.setDrawColor(180, 155, 120);
    doc.setLineWidth(0.75);
    doc.line(m.centerX - 36, y, m.centerX + 36, y);

    doc.setFont(fontName, 'normal');
    doc.setFontSize(13);
    doc.setTextColor(40, 35, 30);
    doc.text(authorName, m.centerX, pageHeight * 0.68, { align: 'center' });

    doc.setFont(fontName, 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(130, 122, 112);
    doc.text('StoryBook Heirloom Press', m.centerX, pageHeight - m.bottom - 12, { align: 'center' });
  }

  // =========================================================================
  // 3. COPYRIGHT PAGE (Optional)
  // =========================================================================
  if (book.bookIncludeCopyrightPage !== false) {
    const m = addInteriorPage();
    let y = pageHeight - m.bottom - 140;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(60, 54, 48);
    doc.text(bookTitle, m.left, y);
    y += 14;

    doc.setFont(fontName, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 92, 82);
    doc.text(`Copyright © ${copyrightYear} by ${authorName}. All rights reserved.`, m.left, y);
    y += 14;
    const rightsLines = doc.splitTextToSize(
      'Published as a private heirloom edition through StoryBook. No part of this book may be reproduced without written permission from the author or family estate.',
      m.contentWidth
    );
    doc.text(rightsLines, m.left, y);
    y += rightsLines.length * 12 + 8;

    if (book.bookIsbn && book.bookIsbn.trim()) {
      doc.text(`Edition / ISBN: ${book.bookIsbn.trim()}`, m.left, y);
      y += 12;
    }
    doc.text(`Trim Format: ${trim.label}`, m.left, y);
  }

  // =========================================================================
  // 4. DEDICATION PAGE (Optional)
  // =========================================================================
  if (book.bookDedicationText && book.bookDedicationText.trim()) {
    const m = addInteriorPage();
    tocEntries.push({
      type: 'matter',
      label: 'Dedication',
      pageNumber: currentInteriorPage,
    });
    let y = pageHeight * 0.34;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(140, 115, 82);
    doc.text('DEDICATION', m.centerX, y, { align: 'center' });
    y += 24;

    doc.setFont(fontName, 'italic');
    doc.setFontSize(baseFontSize + 0.5);
    doc.setTextColor(45, 40, 34);
    const dedLines = doc.splitTextToSize(book.bookDedicationText.trim(), m.contentWidth - 60);
    doc.text(dedLines, m.centerX, y, { align: 'center' });
    drawRunningHeaderAndFolio(currentInteriorPage, 'Dedication', true);
  }

  // =========================================================================
  // 5. FOREWORD / PREFACE (Optional)
  // =========================================================================
  if (book.bookForewordText && book.bookForewordText.trim()) {
    let m = addInteriorPage();
    const fwTitle = (book.bookForewordTitle || 'Foreword').trim();
    tocEntries.push({
      type: 'matter',
      label: fwTitle,
      pageNumber: currentInteriorPage,
    });

    let y = m.top + 32;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(30, 26, 22);
    doc.text(fwTitle, m.centerX, y, { align: 'center' });
    y += 16;

    doc.setDrawColor(185, 165, 135);
    doc.setLineWidth(0.6);
    doc.line(m.centerX - 30, y, m.centerX + 30, y);
    y += 28;

    const paragraphs = cleanStoryParagraphs(book.bookForewordText);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(baseFontSize);
    doc.setTextColor(38, 34, 30);

    let firstFwPage = true;
    for (const para of paragraphs) {
      const lines: string[] = doc.splitTextToSize(para, m.contentWidth);
      for (const line of lines) {
        if (y + lineHeight > pageHeight - m.bottom) {
          drawRunningHeaderAndFolio(currentInteriorPage, fwTitle, firstFwPage);
          firstFwPage = false;
          m = addInteriorPage();
          y = m.top + 10;
          doc.setFont(fontName, 'normal');
          doc.setFontSize(baseFontSize);
          doc.setTextColor(38, 34, 30);
        }
        doc.text(line, m.left, y);
        y += lineHeight;
      }
      y += lineHeight * 0.45;
    }

    if (book.bookForewordAuthor && book.bookForewordAuthor.trim()) {
      y += 12;
      doc.setFont(fontName, 'italic');
      doc.setFontSize(baseFontSize);
      doc.setTextColor(85, 78, 68);
      doc.text(`— ${book.bookForewordAuthor.trim()}`, pageWidth - m.right, y, { align: 'right' });
    }
    drawRunningHeaderAndFolio(currentInteriorPage, fwTitle, firstFwPage);
  }

  // =========================================================================
  // 6. RESERVE TABLE OF CONTENTS PAGES (Filled in after chapters are placed)
  // =========================================================================
  if (book.bookIncludeToc !== false && chapters.length > 0) {
    // Estimate how many TOC pages we need (roughly 18 entries per page)
    const distinctParts = new Set(chapters.map((c) => c.partTitle)).size;
    const totalEstimatedTocRows = chapters.length + distinctParts + 4;
    tocPageCount = Math.max(1, Math.ceil(totalEstimatedTocRows / 18));
    tocPageStart = currentInteriorPage + 1;
    for (let i = 0; i < tocPageCount; i++) {
      addInteriorPage();
    }
  }

  // =========================================================================
  // 7. GROUP CHAPTERS BY TOPIC CATEGORY & RENDER PARTS + CHAPTERS
  // =========================================================================
  const sortedChapters = [...chapters].sort((a, b) => {
    if (a.partSortOrder !== b.partSortOrder) return a.partSortOrder - b.partSortOrder;
    return a.chapterSortOrder - b.chapterSortOrder;
  });

  // Helper: Render an heirloom Info Card Grid Panel (with automatic multi-page continuation)
  const populatedInfoCards = (infoCardPanels || []).filter((p) => p.rows && p.rows.length > 0);
  const renderedInfoCardKeys = new Set<string>();

  const renderInfoCardGridSection = (panel: BookInfoCardPanelData, isAppendixEntry: boolean) => {
    if (!panel.rows || panel.rows.length === 0) return;
    renderedInfoCardKeys.add(panel.key);

    let m = addInteriorPage();
    tocEntries.push({
      type: isAppendixEntry ? 'matter' : 'chapter',
      label: isAppendixEntry ? `${panel.label} (Summary Grid)` : `${panel.label} — Quick Reference`,
      pageNumber: currentInteriorPage,
    });

    const colWidths = [m.contentWidth * 0.42, m.contentWidth * 0.28, m.contentWidth * 0.3];
    const colXs = [m.left, m.left + colWidths[0], m.left + colWidths[0] + colWidths[1]];
    const tableFontSize = Math.max(8.5, Math.min(9.5, baseFontSize - 1.5));
    const tableLineH = Math.round(tableFontSize * 1.38 * 10) / 10;

    const drawTableHeader = (yPos: number) => {
      doc.setFillColor(244, 238, 228);
      doc.setDrawColor(214, 200, 178);
      doc.setLineWidth(0.5);
      doc.rect(m.left, yPos, m.contentWidth, 20, 'FD');
      doc.setFont(fontName, 'bold');
      doc.setFontSize(tableFontSize - 0.5);
      doc.setTextColor(115, 90, 58);
      for (let c = 0; c < 3; c++) {
        doc.text(panel.columns[c].toUpperCase(), colXs[c] + 5, yPos + 13);
      }
      return yPos + 20;
    };

    let y = m.top + 20;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(145, 118, 82);
    doc.text(
      isAppendixEntry ? 'APPENDIX • INFO CARD GRID' : `${panel.topicCategory.toUpperCase()} • INFO CARD`,
      m.centerX,
      y,
      { align: 'center' }
    );
    y += 20;

    doc.setFont(fontName, 'bold');
    doc.setFontSize(16);
    doc.setTextColor(28, 24, 20);
    doc.text(panel.label, m.centerX, y, { align: 'center' });
    y += 12;

    doc.setDrawColor(190, 172, 145);
    doc.setLineWidth(0.5);
    doc.line(m.centerX - 28, y, m.centerX + 28, y);
    y += 16;

    y = drawTableHeader(y);
    let isFirstGridPage = true;

    for (let rIdx = 0; rIdx < panel.rows.length; rIdx++) {
      const row = panel.rows[rIdx];
      doc.setFont(fontName, 'bold');
      doc.setFontSize(tableFontSize);
      const c1Lines: string[] = doc.splitTextToSize(row.col1 || '—', colWidths[0] - 10);
      doc.setFont(fontName, 'normal');
      const c2Lines: string[] = doc.splitTextToSize(row.col2 || '—', colWidths[1] - 10);
      const c3Lines: string[] = doc.splitTextToSize(row.col3 || '—', colWidths[2] - 10);
      const detailLines: string[] = row.detail
        ? doc.splitTextToSize(row.detail, m.contentWidth - 14)
        : [];

      const mainLinesCount = Math.max(c1Lines.length, c2Lines.length, c3Lines.length, 1);
      const rowH =
        mainLinesCount * tableLineH +
        (detailLines.length > 0 ? detailLines.length * (tableLineH - 0.5) + 4 : 0) +
        10;

      if (y + rowH > pageHeight - m.bottom) {
        drawRunningHeaderAndFolio(currentInteriorPage, panel.label, isFirstGridPage);
        isFirstGridPage = false;
        m = addInteriorPage();
        y = m.top + 12;
        y = drawTableHeader(y);
      }

      // Alternating row fill
      if (rIdx % 2 === 1) {
        doc.setFillColor(250, 247, 242);
        doc.rect(m.left, y, m.contentWidth, rowH, 'F');
      }

      // Bottom subtle divider
      doc.setDrawColor(232, 224, 212);
      doc.setLineWidth(0.35);
      doc.line(m.left, y + rowH, m.left + m.contentWidth, y + rowH);

      const textStartY = y + tableLineH + 2;
      doc.setFont(fontName, 'bold');
      doc.setFontSize(tableFontSize);
      doc.setTextColor(32, 28, 24);
      c1Lines.forEach((ln, i) => doc.text(ln, colXs[0] + 5, textStartY + i * tableLineH));

      doc.setFont(fontName, 'normal');
      doc.setTextColor(60, 54, 48);
      c2Lines.forEach((ln, i) => doc.text(ln, colXs[1] + 5, textStartY + i * tableLineH));
      c3Lines.forEach((ln, i) => doc.text(ln, colXs[2] + 5, textStartY + i * tableLineH));

      if (detailLines.length > 0) {
        const detailY = textStartY + mainLinesCount * tableLineH + 2;
        doc.setFont(fontName, 'italic');
        doc.setFontSize(tableFontSize - 0.8);
        doc.setTextColor(105, 96, 86);
        detailLines.forEach((ln, i) =>
          doc.text(ln, m.left + 7, detailY + i * (tableLineH - 0.5))
        );
      }

      y += rowH;
    }

    drawRunningHeaderAndFolio(currentInteriorPage, panel.label, isFirstGridPage);
  };

  let currentPartTitle: string | null = null;
  let partCounter = 0;
  let chapterCounter = 0;

  for (let idx = 0; idx < sortedChapters.length; idx++) {
    const ch = sortedChapters[idx];
    const chImg = chapterImgs[idx];
    const isNewPart = ch.partTitle !== currentPartTitle;

    // Render Topic Category Part Divider Page when part changes
    if (isNewPart) {
      currentPartTitle = ch.partTitle;
      if (book.bookIncludePartDividers !== false) {
        partCounter += 1;
        const partRoman = toRoman(partCounter);
        const partChaptersCount = sortedChapters.filter((c) => c.partTitle === currentPartTitle).length;

        const m = addInteriorPage();
        tocEntries.push({
          type: 'part',
          label: `Part ${partRoman}: ${currentPartTitle}`,
          pageNumber: currentInteriorPage,
        });

        let y = pageHeight * 0.34;
        doc.setFont(fontName, 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(150, 120, 82);
        doc.text(`PART ${partRoman}`, m.centerX, y, { align: 'center' });
        y += 28;

        doc.setFont(fontName, 'bold');
        doc.setFontSize(22);
        doc.setTextColor(28, 24, 20);
        const partLines = doc.splitTextToSize(currentPartTitle || 'Stories', m.contentWidth - 30);
        doc.text(partLines, m.centerX, y, { align: 'center' });
        y += partLines.length * 26 + 10;

        doc.setDrawColor(180, 158, 125);
        doc.setLineWidth(0.8);
        doc.line(m.centerX - 42, y, m.centerX + 42, y);
        y += 20;

        doc.setFont(fontName, 'italic');
        doc.setFontSize(10);
        doc.setTextColor(115, 106, 95);
        doc.text(
          `${partChaptersCount} ${partChaptersCount === 1 ? 'Chapter' : 'Chapters'}`,
          m.centerX,
          y,
          { align: 'center' }
        );
        drawRunningHeaderAndFolio(currentInteriorPage, currentPartTitle || bookTitle, true);
      }

      // If Info Cards are placed at the beginning of each topic, render matching topic panel(s) now
      if (infoCardPlacement === 'topic_start') {
        const matchingPanels = populatedInfoCards.filter(
          (p) =>
            !renderedInfoCardKeys.has(p.key) &&
            p.topicCategory.toLowerCase() === String(currentPartTitle || '').toLowerCase()
        );
        for (const panel of matchingPanels) {
          renderInfoCardGridSection(panel, false);
        }
      }
    }

    // Render Story Chapter
    chapterCounter += 1;
    let m = addInteriorPage();
    tocEntries.push({
      type: 'chapter',
      label: `Chapter ${chapterCounter}: ${ch.title}`,
      sublabel: ch.subtitle || undefined,
      pageNumber: currentInteriorPage,
    });

    let y = m.top + 22;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(145, 118, 82);
    doc.text(`CHAPTER ${toRoman(chapterCounter)}`, m.centerX, y, { align: 'center' });
    y += 22;

    doc.setFont(fontName, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(25, 22, 18);
    const chTitleLines = doc.splitTextToSize(ch.title, m.contentWidth - 20);
    doc.text(chTitleLines, m.centerX, y, { align: 'center' });
    y += chTitleLines.length * 22 + 6;

    if (ch.subtitle && ch.subtitle.trim()) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(10.5);
      doc.setTextColor(110, 102, 92);
      doc.text(ch.subtitle.trim(), m.centerX, y, { align: 'center' });
      y += 16;
    }

    doc.setDrawColor(195, 178, 152);
    doc.setLineWidth(0.5);
    doc.line(m.centerX - 28, y, m.centerX + 28, y);
    y += 20;

    // Optional Chapter Header Photo
    if (chImg) {
      const maxImgW = m.contentWidth - 24;
      const maxImgH = 155;
      const ratio = Math.min(maxImgW / chImg.width, maxImgH / chImg.height);
      const drawW = chImg.width * ratio;
      const drawH = chImg.height * ratio;
      const imgX = m.centerX - drawW / 2;

      doc.setDrawColor(210, 202, 190);
      doc.setLineWidth(0.5);
      doc.rect(imgX - 2, y - 2, drawW + 4, drawH + 4);
      doc.addImage(chImg.dataUrl, 'JPEG', imgX, y, drawW, drawH, undefined, 'FAST');
      y += drawH + 12;

      if (ch.photoCaption && ch.photoCaption.trim()) {
        doc.setFont(fontName, 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(115, 106, 96);
        const capLines = doc.splitTextToSize(ch.photoCaption.trim(), m.contentWidth - 40);
        doc.text(capLines, m.centerX, y, { align: 'center' });
        y += capLines.length * 11 + 10;
      } else {
        y += 8;
      }
    }

    // Render Story Body Paragraphs
    const paragraphs = cleanStoryParagraphs(ch.content);
    let isFirstChapterPage = true;

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const para = paragraphs[pIdx].trim();
      if (!para) continue;

      if (pIdx === 0 && book.bookIncludeDropCaps !== false && para.length > 1) {
        const firstChar = para.charAt(0).toUpperCase();
        const restOfPara = para.slice(1);

        if (y + lineHeight * 3 > pageHeight - m.bottom) {
          drawRunningHeaderAndFolio(currentInteriorPage, ch.title, isFirstChapterPage);
          isFirstChapterPage = false;
          m = addInteriorPage();
          y = m.top + 10;
        }

        const dropCapSize = baseFontSize * 3.1;
        doc.setFont(fontName, 'bold');
        doc.setFontSize(dropCapSize);
        doc.setTextColor(140, 105, 65);
        const dropCapWidth = doc.getTextWidth(firstChar) + 6;
        doc.text(firstChar, m.left, y + lineHeight * 1.65);

        doc.setFont(fontName, 'normal');
        doc.setFontSize(baseFontSize);
        doc.setTextColor(32, 29, 25);

        const indentedWidth = m.contentWidth - dropCapWidth;
        const allIndentedLines: string[] = doc.splitTextToSize(restOfPara, indentedWidth);
        const dropLinesCount = Math.min(3, allIndentedLines.length);

        for (let i = 0; i < dropLinesCount; i++) {
          doc.text(allIndentedLines[i], m.left + dropCapWidth, y);
          y += lineHeight;
        }

        const consumedText = allIndentedLines.slice(0, dropLinesCount).join(' ');
        const remainingText = restOfPara.slice(consumedText.length).trim();

        if (dropLinesCount < 3) {
          y += (3 - dropLinesCount) * lineHeight;
        }

        if (remainingText.length > 0) {
          const fullWidthLines: string[] = doc.splitTextToSize(remainingText, m.contentWidth);
          for (const line of fullWidthLines) {
            if (y + lineHeight > pageHeight - m.bottom) {
              drawRunningHeaderAndFolio(currentInteriorPage, ch.title, isFirstChapterPage);
              isFirstChapterPage = false;
              m = addInteriorPage();
              y = m.top + 10;
              doc.setFont(fontName, 'normal');
              doc.setFontSize(baseFontSize);
              doc.setTextColor(32, 29, 25);
            }
            doc.text(line, m.left, y);
            y += lineHeight;
          }
        }
        y += lineHeight * 0.42;
      } else {
        doc.setFont(fontName, 'normal');
        doc.setFontSize(baseFontSize);
        doc.setTextColor(32, 29, 25);

        const lines: string[] = doc.splitTextToSize(para, m.contentWidth);
        for (const line of lines) {
          if (y + lineHeight > pageHeight - m.bottom) {
            drawRunningHeaderAndFolio(currentInteriorPage, ch.title, isFirstChapterPage);
            isFirstChapterPage = false;
            m = addInteriorPage();
            y = m.top + 10;
            doc.setFont(fontName, 'normal');
            doc.setFontSize(baseFontSize);
            doc.setTextColor(32, 29, 25);
          }
          doc.text(line, m.left, y);
          y += lineHeight;
        }
        y += lineHeight * 0.42;
      }
    }

    // End of chapter ornamentalflourish
    if (y + 24 <= pageHeight - m.bottom) {
      y += 8;
      doc.setFont(fontName, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(175, 155, 128);
      doc.text('*   *   *', m.centerX, y, { align: 'center' });
    }

    drawRunningHeaderAndFolio(currentInteriorPage, ch.title, isFirstChapterPage);

    // If Info Cards are placed at the end of each topic, render matching topic panel(s) after the last chapter of this part
    const isLastChapterOfPart =
      idx === sortedChapters.length - 1 || sortedChapters[idx + 1].partTitle !== ch.partTitle;
    if (infoCardPlacement === 'topic_end' && isLastChapterOfPart) {
      const matchingPanels = populatedInfoCards.filter(
        (p) =>
          !renderedInfoCardKeys.has(p.key) &&
          p.topicCategory.toLowerCase() === String(ch.partTitle || '').toLowerCase()
      );
      for (const panel of matchingPanels) {
        renderInfoCardGridSection(panel, false);
      }
    }
  }

  // =========================================================================
  // 7B. APPENDIX: INFO CARD SUMMARY GRIDS
  // Renders all enabled Info Card panels when placement === 'appendix',
  // plus any enabled panels whose topic had no included stories.
  // =========================================================================
  const appendixPanels = populatedInfoCards.filter((p) => !renderedInfoCardKeys.has(p.key));
  if (appendixPanels.length > 0) {
    if (book.bookIncludePartDividers !== false) {
      const m = addInteriorPage();
      tocEntries.push({
        type: 'part',
        label: 'Appendix: Life Summary Grids',
        pageNumber: currentInteriorPage,
      });

      let y = pageHeight * 0.34;
      doc.setFont(fontName, 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(150, 120, 82);
      doc.text('APPENDIX', m.centerX, y, { align: 'center' });
      y += 28;

      doc.setFont(fontName, 'bold');
      doc.setFontSize(22);
      doc.setTextColor(28, 24, 20);
      doc.text('Life Summary Grids', m.centerX, y, { align: 'center' });
      y += 32;

      doc.setDrawColor(180, 158, 125);
      doc.setLineWidth(0.8);
      doc.line(m.centerX - 42, y, m.centerX + 42, y);
      y += 20;

      doc.setFont(fontName, 'italic');
      doc.setFontSize(10);
      doc.setTextColor(115, 106, 95);
      doc.text(
        `${appendixPanels.length} ${appendixPanels.length === 1 ? 'Reference Grid' : 'Reference Grids'}`,
        m.centerX,
        y,
        { align: 'center' }
      );
      drawRunningHeaderAndFolio(currentInteriorPage, 'Appendix', true);
    }

    for (const panel of appendixPanels) {
      renderInfoCardGridSection(panel, true);
    }
  }

  // =========================================================================
  // 8. BACK MATTER: AFTERWORD, ACKNOWLEDGMENTS, ABOUT THE AUTHOR, COLOPHON
  // =========================================================================
  const renderBackMatterSection = (
    heading: string,
    bodyText: string,
    portrait?: { dataUrl: string; width: number; height: number } | null
  ) => {
    let m = addInteriorPage();
    tocEntries.push({
      type: 'matter',
      label: heading,
      pageNumber: currentInteriorPage,
    });

    let y = m.top + 28;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(28, 24, 20);
    doc.text(heading, m.centerX, y, { align: 'center' });
    y += 16;

    doc.setDrawColor(185, 165, 135);
    doc.setLineWidth(0.6);
    doc.line(m.centerX - 30, y, m.centerX + 30, y);
    y += 24;

    if (portrait) {
      const pSize = 96;
      const pX = m.centerX - pSize / 2;
      doc.setDrawColor(195, 178, 152);
      doc.setLineWidth(0.8);
      doc.rect(pX - 3, y - 3, pSize + 6, pSize + 6);
      doc.addImage(portrait.dataUrl, 'JPEG', pX, y, pSize, pSize, undefined, 'FAST');
      y += pSize + 22;
    }

    const paragraphs = cleanStoryParagraphs(bodyText);
    doc.setFont(fontName, 'normal');
    doc.setFontSize(baseFontSize);
    doc.setTextColor(35, 31, 27);

    let firstSecPage = true;
    for (const para of paragraphs) {
      const lines: string[] = doc.splitTextToSize(para, m.contentWidth);
      for (const line of lines) {
        if (y + lineHeight > pageHeight - m.bottom) {
          drawRunningHeaderAndFolio(currentInteriorPage, heading, firstSecPage);
          firstSecPage = false;
          m = addInteriorPage();
          y = m.top + 10;
          doc.setFont(fontName, 'normal');
          doc.setFontSize(baseFontSize);
          doc.setTextColor(35, 31, 27);
        }
        doc.text(line, m.left, y);
        y += lineHeight;
      }
      y += lineHeight * 0.45;
    }
    drawRunningHeaderAndFolio(currentInteriorPage, heading, firstSecPage);
  };

  if (book.bookAfterwordText && book.bookAfterwordText.trim()) {
    renderBackMatterSection((book.bookAfterwordTitle || 'Afterword').trim(), book.bookAfterwordText);
  }

  if (book.bookAcknowledgmentsText && book.bookAcknowledgmentsText.trim()) {
    renderBackMatterSection('Acknowledgments', book.bookAcknowledgmentsText);
  }

  if (book.bookAboutAuthorText && book.bookAboutAuthorText.trim()) {
    renderBackMatterSection('About the Author', book.bookAboutAuthorText, authorImg);
  }

  if (book.bookIncludeColophon !== false) {
    const m = addInteriorPage();
    let y = pageHeight * 0.36;
    doc.setDrawColor(185, 165, 135);
    doc.setLineWidth(0.6);
    doc.line(m.centerX - 36, y, m.centerX + 36, y);
    y += 22;

    doc.setFont(fontName, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(125, 108, 86);
    doc.text('COLOPHON', m.centerX, y, { align: 'center' });
    y += 20;

    doc.setFont(fontName, 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(95, 86, 76);
    const colophonLines = doc.splitTextToSize(
      `This heirloom volume of "${bookTitle}" by ${authorName} was compiled and typeset using the StoryBook Generator in ${trim.label} format (${baseFontSize}pt ${fontName}). Preserved for future generations on ${new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })}.`,
      m.contentWidth - 50
    );
    doc.text(colophonLines, m.centerX, y, { align: 'center' });
  }

  // =========================================================================
  // 9. POPULATE RESERVED TABLE OF CONTENTS PAGES
  // =========================================================================
  if (book.bookIncludeToc !== false && tocPageStart > 0 && tocEntries.length > 0) {
    // Physical page index in jsPDF (1-based)
    // When mode === 'full', page 1 is Front Cover, so interior page P is physical page P + 1
    const pageOffset = mode === 'full' ? 1 : 0;
    let currentTocSlot = 0;
    let tocPageInteriorNum = tocPageStart;
    doc.setPage(tocPageInteriorNum + pageOffset);
    let m = getMarginsForPage(tocPageInteriorNum);

    let y = m.top + 26;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(18);
    doc.setTextColor(28, 24, 20);
    doc.text('Table of Contents', m.centerX, y, { align: 'center' });
    y += 14;

    doc.setDrawColor(185, 165, 135);
    doc.setLineWidth(0.6);
    doc.line(m.centerX - 36, y, m.centerX + 36, y);
    y += 26;

    for (const entry of tocEntries) {
      if (y + 22 > pageHeight - m.bottom && currentTocSlot + 1 < tocPageCount) {
        drawRunningHeaderAndFolio(tocPageInteriorNum, 'Table of Contents', currentTocSlot === 0);
        currentTocSlot += 1;
        tocPageInteriorNum = tocPageStart + currentTocSlot;
        doc.setPage(tocPageInteriorNum + pageOffset);
        m = getMarginsForPage(tocPageInteriorNum);
        y = m.top + 16;
      }

      if (entry.type === 'part') {
        y += 6;
        doc.setFont(fontName, 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(135, 105, 68);
        doc.text(entry.label.toUpperCase(), m.left, y);
        doc.text(`${entry.pageNumber}`, pageWidth - m.right, y, { align: 'right' });
        y += 18;
      } else {
        const isMatter = entry.type === 'matter';
        doc.setFont(fontName, isMatter ? 'italic' : 'normal');
        doc.setFontSize(10);
        doc.setTextColor(40, 35, 30);

        const indent = isMatter ? 0 : 12;
        const maxLabelW = m.contentWidth - indent - 45;
        const displayLabel =
          entry.label.length > 58 ? entry.label.slice(0, 55) + '...' : entry.label;
        const clipped = doc.splitTextToSize(displayLabel, maxLabelW)[0] || displayLabel;

        doc.text(clipped, m.left + indent, y);
        const labelW = doc.getTextWidth(clipped);
        const pageStr = `${entry.pageNumber}`;
        const pageW = doc.getTextWidth(pageStr);

        // Dotted leader
        const dotsStart = m.left + indent + labelW + 6;
        const dotsEnd = pageWidth - m.right - pageW - 6;
        if (dotsEnd > dotsStart + 10) {
          doc.setTextColor(175, 165, 152);
          let dotX = dotsStart;
          while (dotX < dotsEnd) {
            doc.text('.', dotX, y);
            dotX += 5;
          }
        }

        doc.setTextColor(40, 35, 30);
        doc.text(pageStr, pageWidth - m.right, y, { align: 'right' });
        y += 16;
      }
    }

    drawRunningHeaderAndFolio(tocPageInteriorNum, 'Table of Contents', currentTocSlot === 0);
  }

  // =========================================================================
  // 10. BACK COVER (when mode === 'full')
  // =========================================================================
  if (mode === 'full') {
    doc.addPage([pageWidth, pageHeight], 'portrait');
    doc.setFillColor(...palette.bgRgb);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(1.2);
    doc.rect(28, 28, pageWidth - 56, pageHeight - 56);

    let y = pageHeight * 0.22;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...palette.accentRgb);
    doc.text(bookTitle, pageWidth / 2, y, { align: 'center' });
    y += 24;

    const blurb =
      (book.bookBackCoverBlurb || '').trim() ||
      (book.bookAboutAuthorText || '').trim() ||
      `A curated collection of personal memoirs, family history, and life reflections authored by ${authorName}.`;

    doc.setFont(fontName, 'italic');
    doc.setFontSize(11);
    doc.setTextColor(...palette.textRgb);
    const blurbLines = doc.splitTextToSize(blurb, pageWidth - 116);
    doc.text(blurbLines, pageWidth / 2, y, { align: 'center' });

    // Bottom ISBN / Heirloom Seal
    doc.setFont(fontName, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.mutedTextRgb);
    if (book.bookIsbn && book.bookIsbn.trim()) {
      doc.text(`ISBN / Edition: ${book.bookIsbn.trim()}`, pageWidth / 2, pageHeight - 62, {
        align: 'center',
      });
    }
    doc.text(
      `StoryBook Heirloom Edition • ${chapters.length} ${
        chapters.length === 1 ? 'Chapter' : 'Chapters'
      }`,
      pageWidth / 2,
      pageHeight - 46,
      { align: 'center' }
    );
  }

  // =========================================================================
  // 11. POD INTERIOR EVEN-PAGE PADDING FOR LULU MANUFACTURING
  // Lulu strictly requires physical interior blocks to have an even page count (divisible by 2)
  // =========================================================================
  if (mode === 'pod-interior' && currentInteriorPage % 2 !== 0) {
    addInteriorPage();
    // Intentionally unnumbered blank verso leaf ensures clean physical sheet alignment
  }

  const safeSlug = bookTitle
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  const suffix = mode === 'pod-interior' ? 'pod_interior' : 'complete_book';
  if (returnBlob) {
    return doc.output('blob');
  }
  doc.save(`${safeSlug || 'storybook'}_${suffix}.pdf`);
}

export interface GenerateStoryBookCoverSpreadOptions {
  book: Partial<MbrStoryBook>;
  pageCount: number;
  bindingType?: 'HARDCOVER' | 'PAPERBACK';
  returnBlob?: boolean;
}

export async function generateStoryBookCoverSpread({
  book,
  pageCount,
  bindingType = 'HARDCOVER',
  returnBlob = false,
}: GenerateStoryBookCoverSpreadOptions): Promise<Blob | void> {
  const trimCode = book.bookTrimSizeCd || 'TRADE_6X9';
  const trim = TRIM_SPECS[trimCode] || TRIM_SPECS.TRADE_6X9;
  const themeCode = book.bookCoverThemeCd || 'AMBER';
  const palette = COVER_THEME_PALETTES[themeCode] || COVER_THEME_PALETTES.AMBER;
  const requestedFont = (book.bookFontFamilyCd || 'times') as 'times' | 'helvetica' | 'courier';
  const coverLayout = book.bookCoverLayoutCd || 'CLASSIC_FRAME';

  const bookTitle = (book.bookTitle || 'My Life Stories').trim();
  const bookSubtitle = (book.bookSubtitle || '').trim();
  const authorName = (book.bookAuthorDisplayName || 'StoryBook Member').trim();
  const volumeLabel = (book.bookVolumeLabel || '').trim();
  const spineTitle = (book.bookSpineTitle || bookTitle).trim();

  // Load cover image if present
  const coverImg = await loadImageAsDataUrl(book.bookCoverPhotoUrl);

  // Lulu standard: Hardcovers require 0.625" (45pt) wrap margin around boards; paperbacks require 0.125" (9pt) bleed
  const isHardcover = bindingType === 'HARDCOVER';
  const bleed = isHardcover ? 45 : 9;

  // Even page count enforcement for spine calculation
  const effectivePages = pageCount % 2 !== 0 ? pageCount + 1 : Math.max(pageCount, 4);

  // Spine calculation: page count * 0.002252 in * 72 pt/in (+ board gap for casebound)
  const baseSpine = effectivePages * 0.002252 * 72;
  const calculatedSpine = Math.round((baseSpine + (isHardcover ? 14 : 0)) * 10) / 10;
  const spineWidth = Math.max(isHardcover ? 24 : 16, calculatedSpine);

  const spreadWidth = trim.width * 2 + spineWidth + bleed * 2;
  const spreadHeight = trim.height + bleed * 2;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [spreadWidth, spreadHeight],
    putOnlyUsedFonts: true,
  });

  // Embed TrueType font family so Lulu POD preflight passes 100% font-embedding checks
  const fontName = await registerEmbeddedBookFont(doc, requestedFont);

  // Background across whole spread
  doc.setFillColor(...palette.bgRgb);
  doc.rect(0, 0, spreadWidth, spreadHeight, 'F');

  const backCoverLeft = bleed;
  const spineLeft = bleed + trim.width;
  const frontCoverLeft = bleed + trim.width + spineWidth;

  // =========================================================================
  // 1. BACK COVER (Left Panel)
  // =========================================================================
  const backCenterX = backCoverLeft + trim.width / 2;

  // Back cover ornamental borders
  doc.setDrawColor(...palette.accentRgb);
  doc.setLineWidth(1.4);
  doc.rect(backCoverLeft + 26, bleed + 26, trim.width - 52, trim.height - 52);
  doc.setLineWidth(0.6);
  doc.rect(backCoverLeft + 32, bleed + 32, trim.width - 64, trim.height - 64);

  let backY = bleed + trim.height * 0.22;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...palette.accentRgb);
  doc.text(bookTitle, backCenterX, backY, { align: 'center' });
  backY += 24;

  const blurb =
    (book.bookBackCoverBlurb || '').trim() ||
    (book.bookAboutAuthorText || '').trim() ||
    `A curated collection of personal memoirs, family history, and life reflections authored by ${authorName}.`;

  doc.setFont(fontName, 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(...palette.textRgb);
  const blurbLines = doc.splitTextToSize(blurb, trim.width - 100);
  doc.text(blurbLines, backCenterX, backY, { align: 'center' });

  // Bottom ISBN / Edition Seal
  doc.setFont(fontName, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...palette.mutedTextRgb);
  if (book.bookIsbn && book.bookIsbn.trim()) {
    doc.text(`ISBN / Edition: ${book.bookIsbn.trim()}`, backCenterX, spreadHeight - bleed - 42, {
      align: 'center',
    });
  }
  doc.text(
    `Heirloom Print Edition • ${effectivePages} Pages`,
    backCenterX,
    spreadHeight - bleed - 26,
    { align: 'center' }
  );

  // =========================================================================
  // 2. SPINE (Center Panel)
  // =========================================================================
  doc.setDrawColor(...palette.accentRgb);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(spineLeft, 0, spineLeft, spreadHeight);
  doc.line(spineLeft + spineWidth, 0, spineLeft + spineWidth, spreadHeight);
  doc.setLineDashPattern([], 0);

  // Vertical spine title and author
  if (spineWidth >= 16) {
    doc.setFont(fontName, 'bold');
    doc.setFontSize(spineWidth > 26 ? 9 : 7.5);
    doc.setTextColor(...palette.textRgb);
    const spineText = `${spineTitle}   —   ${authorName}`;
    const spineCenterX = spineLeft + spineWidth / 2;
    const spineCenterY = spreadHeight / 2;
    doc.text(spineText, spineCenterX + (spineWidth > 26 ? 3 : 2), spineCenterY, {
      align: 'center',
      angle: 270,
    });
  }

  // =========================================================================
  // 3. FRONT COVER (Right Panel) - Faithfully renders bookCoverLayoutCd & photo!
  // =========================================================================
  const frontCenterX = frontCoverLeft + trim.width / 2;
  const frontPageWidth = trim.width;
  const frontPageHeight = trim.height;

  if (coverLayout === 'HERO_BLEED' && coverImg) {
    // Cover photo filling top 58% of front cover panel with object-cover center crop (no distortion)
    const heroH = frontPageHeight * 0.58;
    const croppedHero = await cropImageToCoverBox(coverImg, frontPageWidth, heroH, {
      bgRgb: palette.secondaryBgRgb,
    });
    doc.addImage(
      croppedHero,
      'JPEG',
      frontCoverLeft,
      bleed,
      frontPageWidth,
      heroH,
      undefined,
      'FAST'
    );
    // Divider band
    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(2);
    doc.line(frontCoverLeft, bleed + heroH, frontCoverLeft + frontPageWidth, bleed + heroH);

    let y = bleed + heroH + 38;
    if (volumeLabel) {
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.accentRgb);
      doc.text(volumeLabel.toUpperCase(), frontCenterX, y, { align: 'center' });
      y += 22;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...palette.textRgb);
    const titleLines = doc.splitTextToSize(bookTitle, frontPageWidth - 70);
    doc.text(titleLines, frontCenterX, y, { align: 'center' });
    y += titleLines.length * 26 + 8;

    if (bookSubtitle) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(11);
      doc.setTextColor(...palette.mutedTextRgb);
      const subLines = doc.splitTextToSize(bookSubtitle, frontPageWidth - 80);
      doc.text(subLines, frontCenterX, y, { align: 'center' });
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...palette.textRgb);
    doc.text(authorName.toUpperCase(), frontCenterX, spreadHeight - bleed - 42, { align: 'center' });
  } else if (coverLayout === 'PORTRAIT_MEDALLION') {
    // Outer frame
    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(1.2);
    doc.rect(frontCoverLeft + 26, bleed + 26, frontPageWidth - 52, frontPageHeight - 52);

    let y = bleed + 68;
    if (volumeLabel) {
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.accentRgb);
      doc.text(volumeLabel.toUpperCase(), frontCenterX, y, { align: 'center' });
      y += 22;
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...palette.textRgb);
    const titleLines = doc.splitTextToSize(bookTitle, frontPageWidth - 80);
    doc.text(titleLines, frontCenterX, y, { align: 'center' });
    y += titleLines.length * 26 + 8;

    if (bookSubtitle) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(11);
      doc.setTextColor(...palette.mutedTextRgb);
      const subLines = doc.splitTextToSize(bookSubtitle, frontPageWidth - 90);
      doc.text(subLines, frontCenterX, y, { align: 'center' });
      y += subLines.length * 15 + 14;
    }

    // Centered oval medallion portrait matching Live Book Preview (w-36 h-44)
    const boxW = Math.min(170, frontPageWidth - 120);
    const boxH = boxW * (44 / 36);
    const boxX = frontCoverLeft + (frontPageWidth - boxW) / 2;
    const boxY = Math.max(y + 8, bleed + frontPageHeight * 0.4);
    const medCenterX = boxX + boxW / 2;
    const medCenterY = boxY + boxH / 2;
    doc.setFillColor(...palette.secondaryBgRgb);
    doc.ellipse(medCenterX, medCenterY, boxW / 2 + 5, boxH / 2 + 5, 'F');
    if (coverImg) {
      const croppedOval = await cropImageToCoverBox(coverImg, boxW, boxH, {
        oval: true,
        bgRgb: palette.secondaryBgRgb,
      });
      doc.addImage(croppedOval, 'JPEG', boxX, boxY, boxW, boxH, undefined, 'FAST');
    } else {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.mutedTextRgb);
      doc.text('Family Heirloom Edition', frontCenterX, medCenterY, { align: 'center' });
    }
    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(1.5);
    doc.ellipse(medCenterX, medCenterY, boxW / 2 + 5, boxH / 2 + 5, 'S');

    doc.setFont(fontName, 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...palette.textRgb);
    doc.text(authorName, frontCenterX, spreadHeight - bleed - 48, { align: 'center' });
  } else if (coverLayout === 'MINIMAL_LINEN') {
    // Left vertical spine accent bar on front cover
    doc.setFillColor(...palette.accentRgb);
    doc.rect(frontCoverLeft, bleed, 16, frontPageHeight, 'F');

    let y = bleed + frontPageHeight * 0.26;
    if (volumeLabel) {
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.accentRgb);
      doc.text(volumeLabel.toUpperCase(), frontCoverLeft + 48, y);
      y += 20;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(24);
    doc.setTextColor(...palette.textRgb);
    const titleLines = doc.splitTextToSize(bookTitle, frontPageWidth - 80);
    doc.text(titleLines, frontCoverLeft + 48, y);
    y += titleLines.length * 28 + 8;

    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(1.5);
    doc.line(frontCoverLeft + 48, y, frontCoverLeft + 128, y);
    y += 22;

    if (bookSubtitle) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(11.5);
      doc.setTextColor(...palette.mutedTextRgb);
      const subLines = doc.splitTextToSize(bookSubtitle, frontPageWidth - 90);
      doc.text(subLines, frontCoverLeft + 48, y);
      y += subLines.length * 16 + 22;
    }

    if (coverImg) {
      const imgSize = Math.min(130, frontPageWidth - 120);
      const imgY = Math.max(y, bleed + frontPageHeight * 0.52);
      const croppedSq = await cropImageToCoverBox(coverImg, imgSize, imgSize, {
        bgRgb: palette.secondaryBgRgb,
      });
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1);
      doc.rect(frontCoverLeft + 48 - 2, imgY - 2, imgSize + 4, imgSize + 4);
      doc.addImage(croppedSq, 'JPEG', frontCoverLeft + 48, imgY, imgSize, imgSize, undefined, 'FAST');
    }

    doc.setFont(fontName, 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...palette.textRgb);
    doc.text(authorName, frontCoverLeft + 48, spreadHeight - bleed - 54);
  } else {
    // CLASSIC_FRAME (default)
    // Double-ruled gold ornamental border
    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(1.8);
    doc.rect(frontCoverLeft + 26, bleed + 26, frontPageWidth - 52, frontPageHeight - 52);
    doc.setLineWidth(0.6);
    doc.rect(frontCoverLeft + 32, bleed + 32, frontPageWidth - 64, frontPageHeight - 64);

    let y = bleed + frontPageHeight * 0.22;
    if (volumeLabel) {
      doc.setFont(fontName, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...palette.accentRgb);
      doc.text(volumeLabel.toUpperCase(), frontCenterX, y, { align: 'center' });
      y += 24;
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(24);
    doc.setTextColor(...palette.textRgb);
    const titleLines = doc.splitTextToSize(bookTitle, frontPageWidth - 90);
    doc.text(titleLines, frontCenterX, y, { align: 'center' });
    y += titleLines.length * 28 + 10;

    // Ornamental gold divider line
    doc.setDrawColor(...palette.accentRgb);
    doc.setLineWidth(0.9);
    doc.line(frontCenterX - 42, y, frontCenterX + 42, y);
    y += 22;

    if (bookSubtitle) {
      doc.setFont(fontName, 'italic');
      doc.setFontSize(11.5);
      doc.setTextColor(...palette.mutedTextRgb);
      const subLines = doc.splitTextToSize(bookSubtitle, frontPageWidth - 100);
      doc.text(subLines, frontCenterX, y, { align: 'center' });
      y += subLines.length * 16 + 18;
    }

    // Centered square framed photo matching Live Book Preview (w-36 h-36, object-cover)
    if (coverImg) {
      const imgSize = Math.min(155, frontPageWidth - 120);
      const imgX = frontCoverLeft + (frontPageWidth - imgSize) / 2;
      const imgY = Math.max(y + 8, bleed + frontPageHeight * 0.46);
      const croppedSq = await cropImageToCoverBox(coverImg, imgSize, imgSize, {
        bgRgb: palette.secondaryBgRgb,
      });
      doc.setDrawColor(...palette.accentRgb);
      doc.setLineWidth(1);
      doc.rect(imgX - 3, imgY - 3, imgSize + 6, imgSize + 6);
      doc.addImage(croppedSq, 'JPEG', imgX, imgY, imgSize, imgSize, undefined, 'FAST');
    }

    doc.setFont(fontName, 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...palette.textRgb);
    doc.text(authorName, frontCenterX, spreadHeight - bleed - 50, { align: 'center' });
  }

  const safeSlug = bookTitle
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  if (returnBlob) {
    return doc.output('blob');
  }
  doc.save(`${safeSlug || 'storybook'}_lulu_cover_spread.pdf`);
}

