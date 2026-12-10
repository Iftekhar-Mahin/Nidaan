'use client';

import React, { useState, useMemo } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { PrescriptionRecord } from '@/lib/types';
import { QrCode, ShieldCheck, Maximize2, X } from 'lucide-react';

interface DigitalRxSummaryCardProps {
  prescription: PrescriptionRecord;
}

/**
 * Generates a deterministic 9x9 visual verification matrix from a string ID
 * for quick pharmacy-counter visual confirmation alongside the verification code.
 */
function buildDeterministicMatrix(seed: string): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 9;
  const grid: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      // Corner finder-like anchors
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r >= size - 3 ? r - (size - 3) : r;
        const lc = c >= size - 3 ? c - (size - 3) : c;
        row.push(lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1));
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        row.push((hash & 1) === 1);
      }
    }
    grid.push(row);
  }
  return grid;
}

export function DigitalRxSummaryCard({ prescription }: DigitalRxSummaryCardProps) {
  const { language, toBangla } = useTranslation();
  const [counterMode, setCounterMode] = useState(false);

  const verificationCode = useMemo(() => {
    const tail = prescription.id.slice(-6).toUpperCase();
    return `NID-${tail}-${prescription.parsedItems.length}M`;
  }, [prescription.id, prescription.parsedItems.length]);

  const matrix = useMemo(() => buildDeterministicMatrix(verificationCode), [verificationCode]);
  const verifiedCount = prescription.parsedItems.filter((i) => i.isUserVerified).length;

  return (
    <>
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-4">
          {/* Compact SVG Matrix */}
          <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
            <svg width="44" height="44" viewBox="0 0 9 9" aria-hidden="true">
              {matrix.map((row, r) =>
                row.map((on, c) =>
                  on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null
                )
              )}
            </svg>
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                {language === 'bn' ? 'ফার্মাসিস্ট কাউন্টার সারাংশ' : 'Pharmacy Counter Summary'}
              </span>
              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                {verificationCode}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? `${toBangla(verifiedCount)}/${toBangla(prescription.parsedItems.length)}টি ওষুধ যাচাইকৃত · দোকানে দেখানোর জন্য বড় স্ক্রিনে খুলুন`
                : `${verifiedCount} of ${prescription.parsedItems.length} medicines verified · open large counter view at the pharmacy`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCounterMode(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500 text-white transition-colors shrink-0"
        >
          <QrCode className="w-4 h-4" />
          <span>{language === 'bn' ? 'ফার্মাসিস্টকে দেখান' : 'Show to Pharmacist'}</span>
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* High-Contrast Pharmacy Counter Modal */}
      {counterMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white">
                  {language === 'bn' ? 'ফার্মাসিস্ট কাউন্টার ভিউ' : 'Pharmacist Counter View'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {verificationCode} · {prescription.doctorName || 'Physician'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCounterMode(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close pharmacist view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              {prescription.parsedItems.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-base text-slate-900 dark:text-white">
                      {idx + 1}. {item.matchedBrand} ({item.strength})
                    </p>
                    <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                      Generic: {item.matchedGeneric} · {item.form}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono font-bold text-slate-800 dark:text-slate-200 shrink-0">
                    <div>{item.dosageSchedule}</div>
                    <div className="text-slate-500 font-sans font-normal">{item.duration}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
