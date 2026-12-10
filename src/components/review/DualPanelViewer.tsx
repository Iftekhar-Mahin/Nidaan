'use client';

import React, { useState, useRef } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { ParsedMedicineItem } from '@/lib/types';
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff, MousePointer } from 'lucide-react';

interface DualPanelViewerProps {
  imageUrl: string;
  items: ParsedMedicineItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
}

export function DualPanelViewer({
  imageUrl,
  items,
  selectedItemId,
  onSelectItem,
}: DualPanelViewerProps) {
  const { t, language } = useTranslation();
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 3.0));
  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(prev - 0.25, 0.75);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const boxesCount = items.filter((it) => Boolean(it.boundingBox)).length;

  return (
    <div className="flex flex-col rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 min-w-0">
          <MousePointer className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
          <h3 className="font-semibold text-xs sm:text-sm text-slate-800 dark:text-slate-200 truncate">
            {t('review.leftPanelTitle')}
          </h3>
        </div>

        {/* Zoom & Overlay Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {boxesCount > 0 && (
            <button
              type="button"
              onClick={() => setShowBoxes((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                showBoxes
                  ? 'border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              title={showBoxes ? 'Hide highlighted boxes' : 'Show highlighted boxes'}
            >
              {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{language === 'bn' ? 'বক্স' : 'Boxes'}</span>
            </button>
          )}

          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={t('review.zoomOut')}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums border-x border-slate-200 dark:border-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={t('review.zoomIn')}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {zoom !== 1 && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={t('review.resetZoom')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Prescription Zoomable Viewport */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative h-[480px] sm:h-[540px] overflow-hidden bg-slate-900 flex items-center justify-center p-4 select-none ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
      >
        <div
          style={{
            transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
          }}
          className="relative max-h-full w-auto max-w-full inline-block shadow-2xl rounded-lg"
        >
          <img
            src={imageUrl}
            alt="Prescription Scan"
            className="max-h-[450px] sm:max-h-[500px] w-auto object-contain block rounded-lg pointer-events-none"
          />

          {/* Interactive Bounding Boxes Overlay */}
          {showBoxes &&
            items.map((item, idx) => {
              if (!item.boundingBox) return null;
              const isSelected = selectedItemId === item.id;
              const box = item.boundingBox;

              return (
                <div
                  key={item.id || idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem(item.id);
                  }}
                  style={{
                    top: `${box.y}%`,
                    left: `${box.x}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`,
                  }}
                  className={`absolute rounded transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-2 border-sky-400 bg-sky-400/25 ring-2 ring-sky-400/50 shadow-md'
                      : 'border border-brand-400/80 bg-brand-500/10 hover:bg-brand-500/25 hover:border-brand-300'
                  }`}
                  title={`#${idx + 1}: ${item.matchedBrand}`}
                >
                  <div
                    className={`absolute -top-2.5 -left-1 px-1.5 py-0.5 text-[10px] font-bold leading-none rounded shadow-xs ${
                      isSelected ? 'bg-sky-500 text-white' : 'bg-brand-600 text-white'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Viewer Footer Instructions */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
        <span className="truncate">{t('review.clickBoxHint')}</span>
        <span className="font-semibold text-brand-600 dark:text-brand-400 shrink-0">
          {zoom > 1
            ? language === 'bn'
              ? 'সরাতে টেনে ধরুন'
              : 'Drag to pan'
            : `${boxesCount} ${language === 'bn' ? 'টি লাইন' : 'lines'}`}
        </span>
      </div>
    </div>
  );
}
