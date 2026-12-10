'use client';

import React, { useMemo } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { ParsedMedicineItem } from '@/lib/types';
import { checkPrescriptionSafety } from '@/lib/safety/ddi-checker';
import { ShieldAlert, ShieldCheck, AlertTriangle, Info } from 'lucide-react';

interface SafetyAlertsPanelProps {
  items: ParsedMedicineItem[];
}

export function SafetyAlertsPanel({ items }: SafetyAlertsPanelProps) {
  const { language, toBangla } = useTranslation();

  const alerts = useMemo(() => checkPrescriptionSafety(items), [items]);

  if (items.length < 2) return null;

  if (alerts.length === 0) {
    return (
      <div className="px-4 py-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-emerald-900 dark:text-emerald-200">
              {language === 'bn'
                ? 'কোনো বড় ওষুধ-মিথস্ক্রিয়া বা দ্বৈত উপাদান পাওয়া যায়নি'
                : 'No Major Drug Interactions or Duplicate Ingredients Detected'}
            </p>
            <p className="text-emerald-700/90 dark:text-emerald-300/80">
              {language === 'bn'
                ? 'নিয়মভিত্তিক নিরাপত্তা পরীক্ষা সম্পন্ন হয়েছে। যেকোনো সন্দেহে ফার্মাসিস্টের পরামর্শ নিন।'
                : 'Checked against curated interaction rules. Always confirm with a licensed pharmacist.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700/80 bg-rose-50/60 dark:bg-rose-950/30 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <div>
            <h2 className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              {language === 'bn'
                ? 'ওষুধ নিরাপত্তা ও মিথস্ক্রিয়া সতর্কতা'
                : 'Medication Safety & Interaction Alerts'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? `${toBangla(alerts.length)}টি বিষয় ফার্মাসিস্ট বা চিকিৎসকের সাথে যাচাই করার পরামর্শ দেওয়া হচ্ছে`
                : `${alerts.length} item${alerts.length > 1 ? 's' : ''} flagged for pharmacist or doctor verification`}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        {alerts.map((alert) => {
          const isMajor = alert.severity === 'MAJOR';
          return (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border border-l-4 space-y-2 ${
                isMajor
                  ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/70 border-l-rose-600'
                  : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70 border-l-amber-500'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      isMajor ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {language === 'bn' ? alert.titleBn : alert.titleEn}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    {alert.drugA} + {alert.drugB}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      isMajor
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {isMajor
                      ? language === 'bn'
                        ? 'গুরুত্বপূর্ণ'
                        : 'Major'
                      : language === 'bn'
                      ? 'মাঝারি'
                      : 'Moderate'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {language === 'bn' ? alert.descriptionBn : alert.descriptionEn}
              </p>

              <p className="flex items-start gap-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 pt-1">
                <Info className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                <span>{language === 'bn' ? alert.guidanceBn : alert.guidanceEn}</span>
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
