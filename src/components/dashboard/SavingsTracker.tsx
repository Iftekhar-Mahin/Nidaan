'use client';

import React, { useMemo } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { PrescriptionRecord } from '@/lib/types';
import {
  calculatePrescriptionSavings,
  getAllGenericDrugs,
  getAllBrandMedicines,
} from '@/lib/prescription-store';
import { FileText, Pill, PiggyBank, TrendingUp } from 'lucide-react';

interface SavingsTrackerProps {
  prescriptions: PrescriptionRecord[];
}

export function SavingsTracker({ prescriptions }: SavingsTrackerProps) {
  const { t, language, formatMoney, formatPercent, toBangla } = useTranslation();

  const stats = useMemo(() => {
    const allGenerics = getAllGenericDrugs();
    const allBrands = getAllBrandMedicines();

    let totalScans = prescriptions.length;
    let totalMedicines = 0;
    let totalSavings = 0;
    let totalOriginal = 0;
    const categoryTotals: Record<string, number> = {};

    for (const rx of prescriptions) {
      totalMedicines += rx.parsedItems?.length || 0;
      const summary = calculatePrescriptionSavings(rx);
      totalSavings += summary.totalSavingsBDT;
      totalOriginal += summary.totalPrescribedCost;

      for (const comp of summary.itemsComparison) {
        if (comp.itemSavingsBDT <= 0) continue;
        const gName = (comp.item.matchedGeneric || '').toLowerCase().trim();
        const bName = (comp.item.matchedBrand || '').toLowerCase().trim();
        const brand = allBrands.find((b) => b.brandName.toLowerCase() === bName);
        const generic = allGenerics.find(
          (g) =>
            g.genericName.toLowerCase() === gName ||
            (brand && brand.genericId === g.id)
        );
        const category = generic?.category || (language === 'bn' ? 'অন্যান্য' : 'Other');
        categoryTotals[category] = (categoryTotals[category] || 0) + comp.itemSavingsBDT;
      }
    }

    const averageDiscount = totalOriginal > 0 ? (totalSavings / totalOriginal) * 100 : 0;

    const categories = Object.entries(categoryTotals)
      .map(([name, amount]) => ({
        name,
        amount: Math.round(amount * 100) / 100,
        percentage: totalSavings > 0 ? Math.round((amount / totalSavings) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return {
      totalScans,
      totalMedicines,
      totalSavings: Math.round(totalSavings * 100) / 100,
      averageDiscount,
      categories,
    };
  }, [prescriptions, language]);

  return (
    <div className="space-y-6">
      {/* Top 4 Metric KPI Cards (Emerald accent for savings, neutral for others) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Savings (Accent Card) */}
        <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              {t('dashboard.metricSavings')}
            </span>
            <div className="p-2 rounded-xl bg-emerald-600 text-white">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-700 dark:text-emerald-300 tabular-nums">
            {formatMoney(stats.totalSavings)}
          </div>
          <p className="mt-2 text-xs text-emerald-700/80 dark:text-emerald-400/80">
            {t('dashboard.metricAvgDiscount')}: {formatPercent(stats.averageDiscount)}
          </p>
        </div>

        {/* Prescriptions Scanned */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('dashboard.metricScans')}
            </span>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {toBangla(stats.totalScans)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {language === 'bn' ? 'সংরক্ষিত প্রেসক্রিপশন' : 'Saved prescription records'}
          </p>
        </div>

        {/* Identified Medicines */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('dashboard.metricMedicines')}
            </span>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              <Pill className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {toBangla(stats.totalMedicines)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {language === 'bn' ? 'শনাক্তকৃত মোট ওষুধ' : 'Total extracted items'}
          </p>
        </div>

        {/* Average Discount */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('dashboard.metricAvgDiscount')}
            </span>
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {formatPercent(stats.averageDiscount)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {language === 'bn' ? 'সম-মাত্রার বিকল্পে গড় সাশ্রয়' : 'Across compared medicines'}
          </p>
        </div>
      </div>

      {/* Live Savings Breakdown by Therapeutic Category */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              {t('dashboard.categoryBreakdownTitle')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'bn'
                ? 'আপনার স্ক্যান করা প্রেসক্রিপশন থেকে বিভাগভিত্তিক সাশ্রয়'
                : 'Calculated from your scanned prescriptions'}
            </p>
          </div>
          {stats.categories.length > 0 && (
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              {language === 'bn' ? 'শীর্ষ: ' : 'Top: '}
              {stats.categories[0].name}
            </span>
          )}
        </div>

        {stats.categories.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            {language === 'bn'
              ? 'বিভাগভিত্তিক সাশ্রয় দেখতে একটি প্রেসক্রিপশন স্ক্যান ও তুলনা করুন।'
              : 'Scan and compare a prescription to see your savings breakdown by category.'}
          </p>
        ) : (
          <div className="space-y-3">
            {stats.categories.map((cat) => (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{cat.name}</span>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatMoney(cat.amount)}
                    </span>
                    <span className="text-slate-400">({formatPercent(cat.percentage)})</span>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.max(4, cat.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
