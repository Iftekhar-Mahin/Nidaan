'use client';

import React from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { PrescriptionRecord } from '@/lib/types';
import { calculatePrescriptionSavings } from '@/lib/prescription-store';
import {
  PiggyBank,
  Printer,
  Share2,
  AlertTriangle,
  Calendar,
} from 'lucide-react';

interface SavingsCalculatorProps {
  prescription: PrescriptionRecord;
  durationDays: number;
  onDurationChange: (days: number) => void;
}

export function SavingsCalculator({
  prescription,
  durationDays,
  onDurationChange,
}: SavingsCalculatorProps) {
  const { t, formatMoney, formatPercent, toBangla, language } = useTranslation();

  const summary = calculatePrescriptionSavings(prescription, durationDays);

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const text =
      language === 'bn'
        ? `প্রেসক্রিপশন সাশ্রয় রিপোর্ট (নিদান): মূল খরচ ${formatMoney(summary.totalPrescribedCost)}, জেনেরিক বিকল্প গ্রহণ করে মোট সাশ্রয় ${formatMoney(summary.totalSavingsBDT)} (${formatPercent(summary.savingsPercentage)})!`
        : `Nidaan Prescription Savings Report: Original cost ${formatMoney(summary.totalPrescribedCost)}, save ${formatMoney(summary.totalSavingsBDT)} (${formatPercent(summary.savingsPercentage)}) by switching to certified generic alternatives!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const durations = [
    { label: t('results.days7'), days: 7 },
    { label: t('results.days14'), days: 14 },
    { label: t('results.month1'), days: 30 },
    { label: t('results.months3'), days: 90 },
  ];

  return (
    <div className="space-y-4">
      {/* Main Prescription Savings Summary Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Top Bar: Title + Duration Switcher + Actions */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-900">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  {summary.totalSavingsBDT > 0
                    ? t('results.savingsBannerTitle')
                    : language === 'bn'
                    ? 'খরচ তুলনার সারাংশ'
                    : 'Cost Comparison Summary'}
                </h2>
                {summary.comparedCount < summary.itemCount && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {language === 'bn'
                      ? `${toBangla(summary.itemCount)}টির মধ্যে ${toBangla(summary.comparedCount)}টি তুলনা করা হয়েছে`
                      : `Compared ${summary.comparedCount} of ${summary.itemCount} medicines`}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {summary.totalSavingsBDT > 0
                  ? t('results.savingsBannerDesc')
                  : language === 'bn'
                  ? 'এই প্রেসক্রিপশনের জন্য এর চেয়ে কম দামের সমতুল্য জেনেরিক পাওয়া যায়নি।'
                  : 'No cheaper same-strength equivalents were found for this prescription.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print">
            {/* Course Duration Pills */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
              {durations.map((d) => (
                <button
                  key={d.days}
                  type="button"
                  onClick={() => onDurationChange(d.days)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    durationDays === d.days
                      ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('results.printReport')}</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3-Column KPI Grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Original Cost */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('results.originalTotal')}
            </span>
            <div className="text-2xl font-bold text-slate-500 dark:text-slate-400 line-through tabular-nums mt-1">
              {formatMoney(summary.totalPrescribedCost)}
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              {language === 'bn' ? 'নির্ধারিত ব্র্যান্ডের মূল্য' : 'Prescribed brand total'}
            </span>
          </div>

          {/* Optimal Generic Cost */}
          <div className="p-4 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/60">
            <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">
              {t('results.genericTotal')}
            </span>
            <div className="text-2xl font-bold text-brand-700 dark:text-brand-300 tabular-nums mt-1">
              {formatMoney(summary.totalOptimalGenericCost)}
            </div>
            <span className="text-[11px] text-brand-600/80 dark:text-brand-400/80 mt-1 block">
              {language === 'bn' ? 'সর্বনিম্ন জেনেরিক বিকল্প' : 'With lowest-cost equivalents'}
            </span>
          </div>

          {/* Net Savings */}
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {t('results.netSavings')}
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {formatMoney(summary.totalSavingsBDT)}
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 block">
              {language === 'bn'
                ? `${toBangla(durationDays)} দিনে ${formatPercent(summary.savingsPercentage)} সাশ্রয়`
                : `Save ${formatPercent(summary.savingsPercentage)} over ${durationDays} days`}
            </span>
          </div>
        </div>
      </div>

      {/* Patient Safety Advisory */}
      <div className="px-4 py-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 border-l-4 border-l-amber-500 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-xs">
          <h4 className="font-bold text-amber-900 dark:text-amber-100">
            {t('results.disclaimerBoxTitle')}
          </h4>
          <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
            {t('results.disclaimerBoxText')}
          </p>
        </div>
      </div>
    </div>
  );
}
