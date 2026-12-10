'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { ParsedMedicineItem } from '@/lib/types';
import {
  getAlternativeComparison,
  parseDailyDoseCount,
  parseDurationDays,
} from '@/lib/prescription-store';
import {
  Award,
  CheckCircle,
  Building2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  TrendingDown,
  Pill,
} from 'lucide-react';

interface ComparisonMatrixProps {
  items: ParsedMedicineItem[];
  selectedDurationDays?: number;
}

export function ComparisonMatrix({ items, selectedDurationDays }: ComparisonMatrixProps) {
  const { t, language, formatMoney, formatPercent, formatDose, formatTime, toBangla } =
    useTranslation();
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>({ 0: true });
  const [showOtherStrengthsMap, setShowOtherStrengthsMap] = useState<Record<number, boolean>>({});

  const allExpanded = items.length > 0 && items.every((_, idx) => Boolean(expandedIndices[idx]));

  const toggleIndex = (idx: number) => {
    setExpandedIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIndices({});
    } else {
      const next: Record<number, boolean> = {};
      items.forEach((_, idx) => {
        next[idx] = true;
      });
      setExpandedIndices(next);
    }
  };

  return (
    <div className="space-y-4">
      {/* Section Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          <h3 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white">
            {language === 'bn'
              ? 'ওষুধ অনুযায়ী জেনেরিক তুলনা'
              : 'Medicine-by-Medicine Generic Comparison'}
          </h3>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {toBangla(items.length)}
          </span>
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline no-print"
          >
            {allExpanded
              ? language === 'bn'
                ? 'সব সংকুচিত করুন'
                : 'Collapse All'
              : language === 'bn'
              ? 'সব দেখুন'
              : 'Expand All'}
          </button>
        )}
      </div>

      {/* Medicine Cards */}
      <div className="space-y-4">
        {items.map((item, idx) => {
          const includeOtherStrengths = Boolean(showOtherStrengthsMap[idx]);
          const comparison = getAlternativeComparison(
            item.matchedGeneric,
            item.matchedBrand,
            item.strength,
            item.form,
            includeOtherStrengths
          );
          const dailyDose = parseDailyDoseCount(item.dosageSchedule);
          const durationDays = selectedDurationDays || parseDurationDays(item.duration);
          const totalUnits = dailyDose * durationDays;
          const isExpanded = Boolean(expandedIndices[idx]);

          if (!comparison) {
            return (
              <div
                key={item.id || idx}
                className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {toBangla(idx + 1)}
                  </span>
                  <div className="space-y-0.5">
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.matchedBrand}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        ({item.matchedGeneric})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {language === 'bn'
                        ? 'আমাদের ডাটাবেসে এই ওষুধের জেনেরিক বিকল্প এখনো যুক্ত হয়নি। সঠিক তথ্যের জন্য ফার্মাসিস্টের সাথে পরামর্শ করুন।'
                        : "We couldn't find alternatives for this medicine in our database yet. Please check with a pharmacist."}
                    </p>
                  </div>
                </div>
              </div>
            );
          }

          const {
            prescribedBrand,
            generic,
            allAlternatives,
            otherStrengthAlternativesCount,
            maxSavingsPercentage,
          } = comparison;

          return (
            <div
              key={item.id || idx}
              className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden transition-all"
            >
              {/* Card Header */}
              <button
                type="button"
                onClick={() => toggleIndex(idx)}
                className="w-full text-left p-4 sm:p-5 bg-slate-50/70 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-900/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="w-6 h-6 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {toBangla(idx + 1)}
                    </span>
                    <span className="font-heading font-bold text-base text-slate-900 dark:text-white">
                      {item.matchedBrand}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      {item.strength} {item.form}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/70">
                      {formatDose(item.dosageSchedule)} · {formatTime(durationDays + ' days')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 pl-8">
                    <span className="font-semibold text-brand-700 dark:text-brand-300">
                      {t('results.activeIngredient')}:
                    </span>{' '}
                    {generic.genericName}{' '}
                    {generic.category ? (
                      <span className="text-slate-400">({generic.category})</span>
                    ) : null}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                  {maxSavingsPercentage > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800/70">
                      <TrendingDown className="w-3.5 h-3.5" />
                      <span>
                        {language === 'bn'
                          ? `${formatPercent(maxSavingsPercentage)} পর্যন্ত সাশ্রয়`
                          : `Save up to ${formatPercent(maxSavingsPercentage)}`}
                      </span>
                    </span>
                  )}

                  <span className="p-1 text-slate-400">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </button>

              {/* Expanded Table */}
              {isExpanded && (
                <div className="p-4 sm:p-5 space-y-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {generic.description ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {generic.description}
                      </p>
                    ) : (
                      <span />
                    )}

                    {otherStrengthAlternativesCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setShowOtherStrengthsMap((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline no-print"
                      >
                        {includeOtherStrengths
                          ? language === 'bn'
                            ? 'শুধু সম-মাত্রা দেখান'
                            : 'Show same strength only'
                          : language === 'bn'
                          ? `অন্যান্য মাত্রা দেখুন (+${toBangla(otherStrengthAlternativesCount)})`
                          : `Show other strengths (+${otherStrengthAlternativesCount})`}
                      </button>
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                          <th className="py-3 px-4">{t('results.tableBrand')}</th>
                          <th className="py-3 px-4">{t('results.tableManufacturer')}</th>
                          <th className="py-3 px-4">{t('results.tableUnitPrice')}</th>
                          <th className="py-3 px-4">
                            {t('results.tableCourseCost')} ({toBangla(totalUnits)})
                          </th>
                          <th className="py-3 px-4">{t('results.tableSavings')}</th>
                          <th className="py-3 px-4 text-right">{t('results.tableAction')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {allAlternatives.map((alt) => {
                          const courseCost = alt.unitPrice * totalUnits;
                          const originalCourseCost = prescribedBrand.unitPrice * totalUnits;
                          const totalSavedBDT = Math.max(0, originalCourseCost - courseCost);

                          return (
                            <tr
                              key={alt.id}
                              className={`transition-colors ${
                                alt.isPrescribedBrand
                                  ? 'bg-sky-50/50 dark:bg-sky-950/20'
                                  : alt.isLowestPrice
                                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-900/30'
                              }`}
                            >
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="font-bold text-sm text-slate-900 dark:text-white">
                                  {alt.brandName}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {alt.strength} {alt.form}
                                </div>
                              </td>

                              <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                <div className="flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="truncate max-w-[180px]">{alt.manufacturer}</span>
                                </div>
                              </td>

                              <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                {formatMoney(alt.unitPrice)}
                              </td>

                              <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                                {formatMoney(courseCost)}
                              </td>

                              <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                                {alt.isPrescribedBrand ? (
                                  <span className="text-slate-400">—</span>
                                ) : totalSavedBDT > 0 ? (
                                  <div>
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                      {formatMoney(totalSavedBDT)}
                                    </span>
                                    <span className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 ml-1">
                                      ({formatPercent(alt.savingsPercentage)})
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400">Same price</span>
                                )}
                              </td>

                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {alt.isPrescribedBrand ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                                    <CheckCircle className="w-3 h-3" />
                                    {t('results.badgePrescribed')}
                                  </span>
                                ) : !alt.isSameStrengthAndForm ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                    <AlertCircle className="w-3 h-3" />
                                    {language === 'bn' ? 'ভিন্ন মাত্রা' : 'Different strength'}
                                  </span>
                                ) : alt.isLowestPrice ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-600 text-white">
                                    <Award className="w-3 h-3" />
                                    {language === 'bn' ? 'সর্বনিম্ন মূল্য' : 'Best Value'}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                                    {language === 'bn' ? 'সমতুল্য উপাদান ও মাত্রা' : 'Same ingredient & strength'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
