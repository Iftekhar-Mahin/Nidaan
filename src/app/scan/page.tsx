'use client';

import React from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { ImageUploader } from '@/components/scan/ImageUploader';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ScanLine, CheckCircle2 } from 'lucide-react';

export default function ScanPage() {
  const { t, language } = useTranslation();

  const steps =
    language === 'bn'
      ? ['১. ছবি আপলোড', '২. যাচাই ও সংশোধন', '৩. জেনেরিক ও সাশ্রয়']
      : ['1. Upload Prescription', '2. Verify Medicines', '3. Compare & Save'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Page Header & Workflow Stepper */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <ScanLine className="w-4 h-4" />
            <span>{language === 'bn' ? 'ধাপ ১ এর ৩' : 'Step 1 of 3'}</span>
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t('scan.title')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {t('scan.subtitle')}
          </p>
        </div>

        {/* Minimal 3-Step Indicator */}
        <nav aria-label="Scan workflow progress" className="hidden sm:flex items-center gap-2">
          {steps.map((label, idx) => {
            const isActive = idx === 0;
            return (
              <React.Fragment key={label}>
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    isActive
                      ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300'
                      : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
                  <span>{label}</span>
                </div>
                {idx < steps.length - 1 && (
                  <span className="text-slate-300 dark:text-slate-700 text-xs">/</span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Image Uploader & Preprocessor Studio wrapped in ErrorBoundary */}
      <ErrorBoundary fallbackTitle="Scanner Studio Recovery">
        <ImageUploader />
      </ErrorBoundary>
    </div>
  );
}
