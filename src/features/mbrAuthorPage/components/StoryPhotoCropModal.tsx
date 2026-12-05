/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RefreshCw,
  X,
  Check,
  Crop,
  Move,
  Maximize,
  Minimize,
  Loader2,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useModalA11y } from '@/src/hooks/useModalA11y';

export type StoryCropAspectId = '16:9' | '3:2' | '4:3' | '1:1';

const ASPECT_OPTIONS: { id: StoryCropAspectId; label: string; ratio: number; viewportW: number; viewportH: number }[] = [
  { id: '16:9', label: '16:9 Wide', ratio: 16 / 9, viewportW: 400, viewportH: 225 },
  { id: '3:2', label: '3:2 Photo', ratio: 3 / 2, viewportW: 390, viewportH: 260 },
  { id: '4:3', label: '4:3 Classic', ratio: 4 / 3, viewportW: 360, viewportH: 270 },
  { id: '1:1', label: '1:1 Square', ratio: 1, viewportW: 280, viewportH: 280 },
];

const BG_COLOR_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#0f172a', label: 'Deep Slate' },
  { hex: '#000000', label: 'Black' },
  { hex: '#292524', label: 'Warm Charcoal' },
  { hex: '#f8f6f2', label: 'Warm Cream' },
  { hex: '#efece7', label: 'Parchment' },
  { hex: '#ffffff', label: 'White' },
  { hex: '#1e3a5f', label: 'Heritage Navy' },
  { hex: '#14532d', label: 'Forest Green' },
];

interface StoryPhotoCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  initialAspect?: StoryCropAspectId;
  initialBgColor?: string;
  saving?: boolean;
  onCropComplete: (croppedBlob: Blob, croppedDataUrl: string, bgColor: string) => void | Promise<void>;
  onCancel: () => void;
}

export default function StoryPhotoCropModal({
  isOpen,
  imageSrc,
  initialAspect = '16:9',
  initialBgColor = '#0f172a',
  saving = false,
  onCropComplete,
  onCancel,
}: StoryPhotoCropModalProps) {
  const [aspectId, setAspectId] = useState<StoryCropAspectId>(initialAspect);
  const [bgColor, setBgColor] = useState<string>(initialBgColor || '#0f172a');
  const [workingImageSrc, setWorkingImageSrc] = useState<string>(imageSrc);
  const [didAutoTrimBars, setDidAutoTrimBars] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [naturalDimensions, setNaturalDimensions] = useState<{ width: number; height: number }>({
    width: 800,
    height: 450,
  });

  const { dialogProps } = useModalA11y({ isOpen, onClose: onCancel });
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const activeAspect = ASPECT_OPTIONS.find((a) => a.id === aspectId) || ASPECT_OPTIONS[0];
  const viewportW = activeAspect.viewportW;
  const viewportH = activeAspect.viewportH;

  // Compute base fitted dimensions so at zoom = 1 the image cleanly covers the crop frame
  const imgAspect = naturalDimensions.width / (naturalDimensions.height || 1);
  const frameAspect = viewportW / viewportH;
  let baseWidth = viewportW;
  let baseHeight = viewportH;
  if (imgAspect > frameAspect) {
    baseHeight = viewportH;
    baseWidth = viewportH * imgAspect;
  } else {
    baseWidth = viewportW;
    baseHeight = viewportW / (imgAspect || 1);
  }

  useEffect(() => {
    if (isOpen) {
      setAspectId(initialAspect);
      setBgColor(initialBgColor || '#0f172a');
      setWorkingImageSrc(imageSrc);
      setDidAutoTrimBars(false);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setImgLoaded(false);
      setLoadError(null);
    }
  }, [isOpen, imageSrc, initialAspect, initialBgColor]);

  // Detect and trim uniform solid-color letterbox bars (e.g. from a previous crop) so the newly
  // chosen background color cleanly fills the frame behind the image.
  const trimSolidLetterboxBars = useCallback(
    (img: HTMLImageElement): string | null => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h || w < 40 || h < 40) return null;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        const r0 = data[0];
        const g0 = data[1];
        const b0 = data[2];
        const tol = 24;

        const isBgPixel = (x: number, y: number) => {
          const idx = (y * w + x) * 4;
          return (
            Math.abs(data[idx] - r0) +
              Math.abs(data[idx + 1] - g0) +
              Math.abs(data[idx + 2] - b0) <=
            tol
          );
        };

        const sampleStepY = Math.max(1, Math.floor(h / 48));
        const sampleStepX = Math.max(1, Math.floor(w / 48));

        const isUniformCol = (x: number) => {
          for (let y = 0; y < h; y += sampleStepY) {
            if (!isBgPixel(x, y)) return false;
          }
          return true;
        };

        const isUniformRow = (y: number) => {
          for (let x = 0; x < w; x += sampleStepX) {
            if (!isBgPixel(x, y)) return false;
          }
          return true;
        };

        let left = 0;
        while (left < Math.floor(w * 0.4) && isUniformCol(left)) left++;
        let right = w - 1;
        while (right > Math.ceil(w * 0.6) && isUniformCol(right)) right--;
        let top = 0;
        while (top < Math.floor(h * 0.4) && isUniformRow(top)) top++;
        let bottom = h - 1;
        while (bottom > Math.ceil(h * 0.6) && isUniformRow(bottom)) bottom--;

        const trimmedW = right - left + 1;
        const trimmedH = bottom - top + 1;
        const hadBars = left > 8 || right < w - 9 || top > 8 || bottom < h - 9;
        if (!hadBars || trimmedW < w * 0.25 || trimmedH < h * 0.25) {
          return null;
        }

        const out = document.createElement('canvas');
        out.width = trimmedW;
        out.height = trimmedH;
        const outCtx = out.getContext('2d');
        if (!outCtx) return null;
        outCtx.drawImage(img, left, top, trimmedW, trimmedH, 0, 0, trimmedW, trimmedH);
        return out.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    []
  );

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.currentTarget;
    if (target.naturalWidth && target.naturalHeight) {
      // Automatically strip previously baked-in letterbox bars when re-cropping a cropped story photo
      if (!didAutoTrimBars && imageSrc.includes('story_cropped_') && workingImageSrc === imageSrc) {
        const trimmedDataUrl = trimSolidLetterboxBars(target);
        if (trimmedDataUrl) {
          setDidAutoTrimBars(true);
          setWorkingImageSrc(trimmedDataUrl);
          return;
        }
      }

      const natW = target.naturalWidth;
      const natH = target.naturalHeight;
      setNaturalDimensions({ width: natW, height: natH });

      // If we just auto-trimmed side bars, default to Fit All so the chosen background color shows cleanly
      if (didAutoTrimBars) {
        const nextImgAspect = natW / (natH || 1);
        const nextBaseW = nextImgAspect > frameAspect ? viewportH * nextImgAspect : viewportW;
        const nextBaseH = nextImgAspect > frameAspect ? viewportH : viewportW / (nextImgAspect || 1);
        const fitZoom = Math.min(viewportW / nextBaseW, viewportH / nextBaseH);
        setZoom(Math.max(0.2, +fitZoom.toFixed(2)));
        setOffset({ x: 0, y: 0 });
      }
    }
    setImgLoaded(true);
    setLoadError(null);
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDragStart({ x: clientX - offset.x, y: clientY - offset.y });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      if (e.cancelable) e.preventDefault();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      setOffset({
        x: clientX - dragStart.x,
        y: clientY - dragStart.y,
      });
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove, { passive: false });
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.cancelable) e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    setZoom((prev) => Math.min(Math.max(0.2, +(prev + delta).toFixed(2)), 3.0));
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(3.0, +(prev + 0.1).toFixed(2)));
  const handleZoomOut = () => setZoom((prev) => Math.max(0.2, +(prev - 0.1).toFixed(2)));

  const handleFitEntireImage = () => {
    const fitZoom = Math.min(viewportW / baseWidth, viewportH / baseHeight);
    setZoom(Math.max(0.2, +fitZoom.toFixed(2)));
    setOffset({ x: 0, y: 0 });
  };

  const handleFillFrame = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setBgColor('#0f172a');
  };

  const generateCrop = useCallback((): Promise<{ blob: Blob; dataUrl: string }> => {
    return new Promise((resolve, reject) => {
      const img = imageRef.current;
      if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) {
        reject(new Error('Image not ready for cropping'));
        return;
      }

      try {
        const outputWidth = 1200;
        const outputHeight = Math.round(outputWidth / activeAspect.ratio);
        const canvas = document.createElement('canvas');
        canvas.width = outputWidth;
        canvas.height = outputHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        ctx.save();
        ctx.fillStyle = bgColor || '#0f172a';
        ctx.fillRect(0, 0, outputWidth, outputHeight);

        ctx.translate(outputWidth / 2, outputHeight / 2);

        const scaleToCanvas = outputWidth / viewportW;
        ctx.translate(offset.x * scaleToCanvas, offset.y * scaleToCanvas);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(zoom, zoom);

        const drawWidth = baseWidth * scaleToCanvas;
        const drawHeight = baseHeight * scaleToCanvas;

        ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, dataUrl });
            } else {
              try {
                const byteString = atob(dataUrl.split(',')[1]);
                const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) {
                  ia[i] = byteString.charCodeAt(i);
                }
                resolve({ blob: new Blob([ab], { type: mimeString }), dataUrl });
              } catch {
                reject(new Error('Canvas blob conversion failed'));
              }
            }
          },
          'image/jpeg',
          0.92
        );
      } catch (err) {
        reject(err);
      }
    });
  }, [offset, rotation, zoom, baseWidth, baseHeight, viewportW, activeAspect.ratio, bgColor]);

  const handleApplyCrop = async () => {
    try {
      const { blob, dataUrl } = await generateCrop();
      await onCropComplete(blob, dataUrl, bgColor);
    } catch (err: any) {
      console.error('Error cropping story photo:', err);
      setLoadError(err?.message || 'Unable to export cropped photo. Try re-uploading the image.');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      {...dialogProps}
      data-story-editor-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-400">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-sm text-slate-800 dark:text-white">Crop & Resize Story Photo</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif">
                Drag to reposition, zoom, rotate, and choose aspect ratio
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="w-8 h-8 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-700/60 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-grow flex flex-col items-center">
          {/* Aspect Ratio Selector */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {ASPECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAspectId(opt.id);
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  aspectId === opt.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Interactive Crop Viewport */}
          <div className="flex flex-col items-center space-y-1.5 w-full">
            <div
              ref={containerRef}
              onMouseDown={handleMouseDown}
              onTouchStart={handleMouseDown}
              onWheel={handleWheel}
              style={{
                width: `min(100%, ${viewportW}px)`,
                aspectRatio: `${viewportW} / ${viewportH}`,
                backgroundColor: bgColor,
              }}
              className="relative rounded-2xl overflow-hidden border-2 border-dashed border-amber-400/90 shadow-inner cursor-move select-none touch-none group"
            >
              <img
                ref={imageRef}
                src={workingImageSrc}
                crossOrigin="anonymous"
                alt="Story photo crop target"
                onLoad={handleImageLoad}
                onError={() => {
                  setImgLoaded(false);
                  setLoadError('Could not load image for cropping.');
                }}
                style={{
                  width: `${baseWidth}px`,
                  height: `${baseHeight}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-fill pointer-events-none select-none"
              />

              {/* Rule-of-thirds Overlay Grid */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                <div className="absolute inset-0 border border-white/60 rounded-2xl" />
              </div>

              {/* Hover Drag Hint */}
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-mono px-3 py-0.5 rounded-full flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity pointer-events-none">
                <Move className="w-3 h-3 text-amber-300" />
                <span>Drag to pan • Scroll to zoom</span>
              </div>
            </div>
          </div>

          {loadError && (
            <div className="w-full px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 text-center font-medium">
              {loadError}
            </div>
          )}

          {/* Zoom Slider & Quick Adjustment Toolbar */}
          <div className="w-full max-w-md space-y-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-2xl p-3.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleZoomOut}
                title="Zoom Out"
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0.2}
                max={3.0}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                aria-label="Zoom level"
                className="flex-1 h-1.5 accent-amber-600 cursor-pointer"
              />
              <button
                type="button"
                onClick={handleZoomIn}
                title="Zoom In"
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 w-11 text-right">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleFitEntireImage}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Minimize className="w-3.5 h-3.5 text-slate-500" />
                <span>Fit All</span>
              </button>
              <button
                type="button"
                onClick={handleFillFrame}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize className="w-3.5 h-3.5 text-slate-500" />
                <span>Fill Frame</span>
              </button>
              <button
                type="button"
                onClick={handleRotate}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Rotate 90°</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Reset</span>
              </button>
            </div>

            {/* Background Color Picker */}
            <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Background Color:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {BG_COLOR_SWATCHES.map((swatch) => {
                  const isSelected = bgColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setBgColor(swatch.hex)}
                      title={`${swatch.label} (${swatch.hex})`}
                      aria-label={`Set background color to ${swatch.label}`}
                      style={{ backgroundColor: swatch.hex }}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-amber-500 ring-offset-1 scale-110 border-slate-400'
                          : 'border-slate-300 dark:border-slate-600 hover:scale-110'
                      }`}
                    />
                  );
                })}
                <label
                  title="Pick custom background color"
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-slate-400 transition-colors"
                >
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    aria-label="Custom background color picker"
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                  <span className="text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 uppercase">
                    {bgColor}
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!imgLoaded || saving}
            onClick={() => void handleApplyCrop()}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving Photo...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Apply Crop</span>
              </>
            )}
          </button>
        </div>

        <AdminComponentTag name="StoryPhotoCropModal" />
      </div>
    </div>
  );
}
