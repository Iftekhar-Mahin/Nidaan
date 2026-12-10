'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import { PrescriptionRecord } from '@/lib/types';
import { calculatePrescriptionSavings, savePrescription } from '@/lib/prescription-store';
import {
  FileText,
  Calendar,
  Building2,
  Pill,
  CheckCircle2,
  Clock,
  ArrowRight,
  Eye,
  Edit3,
  Search,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
} from 'lucide-react';

interface RecentScansProps {
  prescriptions: PrescriptionRecord[];
  onPrescriptionUpdated?: (updated: PrescriptionRecord) => void;
}

const PAGE_SIZE = 6;

export function RecentScans({ prescriptions, onPrescriptionUpdated }: RecentScansProps) {
  const { t, language, formatMoney, toBangla } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDoctorValue, setEditDoctorValue] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return prescriptions.filter((rx) => {
      const isPending = rx.status === 'PENDING';
      if (statusFilter === 'PENDING' && !isPending) return false;
      if (statusFilter === 'COMPLETED' && isPending) return false;

      if (!q) return true;
      const docMatch = (rx.doctorName || '').toLowerCase().includes(q);
      const clinicMatch = (rx.clinicHospital || '').toLowerCase().includes(q);
      const medMatch = (rx.parsedItems || []).some(
        (m) =>
          (m.matchedBrand || '').toLowerCase().includes(q) ||
          (m.matchedGeneric || '').toLowerCase().includes(q)
      );
      return docMatch || clinicMatch || medMatch;
    });
  }, [prescriptions, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const startRename = (rx: PrescriptionRecord) => {
    setEditingId(rx.id);
    setEditDoctorValue(rx.doctorName || '');
  };

  const saveRename = (rx: PrescriptionRecord) => {
    const updated: PrescriptionRecord = {
      ...rx,
      doctorName: editDoctorValue.trim() || undefined,
    };
    savePrescription(updated);
    onPrescriptionUpdated?.(updated);
    setEditingId(null);
  };

  if (prescriptions.length === 0) {
    return (
      <div className="p-10 text-center rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
        <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {t('dashboard.noScans')}
        </p>
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors"
        >
          <span>{t('dashboard.scanNow')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
      {/* Header + Search & Filter Controls */}
      <div className="p-5 border-b border-slate-100 dark:border-slate-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white">
            {t('dashboard.recentScansTitle')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('dashboard.recentScansSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={
                language === 'bn' ? 'ডাক্তার বা ওষুধ খুঁজুন...' : 'Search doctor or medicine...'
              }
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 w-52"
            />
          </div>

          {/* Status Filter Pills */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
            {(['ALL', 'PENDING', 'COMPLETED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  statusFilter === status
                    ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {status === 'ALL'
                  ? language === 'bn'
                    ? 'সব'
                    : 'All'
                  : status === 'PENDING'
                  ? t('dashboard.statusPending')
                  : t('dashboard.statusCompleted')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-900/40 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <th className="py-3 px-4">{t('dashboard.tableDate')}</th>
              <th className="py-3 px-4">{t('dashboard.tableHospital')}</th>
              <th className="py-3 px-4">{t('dashboard.tableItems')}</th>
              <th className="py-3 px-4">{t('dashboard.tableSavings')}</th>
              <th className="py-3 px-4">{t('dashboard.tableStatus')}</th>
              <th className="py-3 px-4 text-right">{t('dashboard.tableAction')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                  {language === 'bn'
                    ? 'কোনো মিল পাওয়া যায়নি।'
                    : 'No prescriptions match your filter.'}
                </td>
              </tr>
            ) : (
              paginated.map((rx) => {
                const isPending = rx.status === 'PENDING';
                const computed = calculatePrescriptionSavings(rx);
                const savingsBDT = computed.totalSavingsBDT;
                const savingsPct = Math.round(computed.savingsPercentage);

                return (
                  <tr
                    key={rx.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors group"
                  >
                    {/* Date */}
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{toBangla(rx.date || '—')}</span>
                      </div>
                    </td>

                    {/* Doctor & Hospital (with inline rename) */}
                    <td className="py-3.5 px-4">
                      {editingId === rx.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editDoctorValue}
                            onChange={(e) => setEditDoctorValue(e.target.value)}
                            placeholder="Doctor or label"
                            className="px-2 py-1 text-xs rounded border border-brand-400 bg-white dark:bg-slate-700 text-slate-900 dark:text-white w-40"
                          />
                          <button
                            type="button"
                            onClick={() => saveRename(rx)}
                            className="p-1 rounded bg-emerald-600 text-white"
                            aria-label="Save name"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[180px]">
                                {rx.doctorName || (language === 'bn' ? 'শনাক্ত হয়নি' : 'Not detected')}
                              </p>
                              <button
                                type="button"
                                onClick={() => startRename(rx)}
                                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-brand-600 transition-opacity"
                                title={language === 'bn' ? 'নাম পরিবর্তন করুন' : 'Rename scan'}
                                aria-label="Rename scan"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                              {rx.clinicHospital || (language === 'bn' ? 'ক্লিনিক উল্লেখ নেই' : 'Clinic not specified')}
                            </p>
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Medicines count */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                          {toBangla(rx.parsedItems.length)}
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          {language === 'bn' ? 'টি' : 'meds'}
                        </span>
                      </div>
                    </td>

                    {/* Real Computed Savings */}
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      {savingsBDT > 0 ? (
                        <div className="flex flex-col">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {formatMoney(savingsBDT)}
                          </span>
                          <span className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                            {toBangla(savingsPct)}% {language === 'bn' ? 'সাশ্রয়' : 'saved'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <Clock className="w-3 h-3" />
                          {t('dashboard.statusPending')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          {t('dashboard.statusCompleted')}
                        </span>
                      )}
                    </td>

                    {/* Status-Based Primary Action */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {isPending ? (
                        <Link
                          href={`/scan/review/${rx.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{language === 'bn' ? 'যাচাই চালিয়ে যান' : 'Continue Review'}</span>
                        </Link>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/scan/review/${rx.id}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            title={t('dashboard.reviewScan')}
                            aria-label="Edit prescription"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href={`/results/${rx.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t('dashboard.viewReport')}</span>
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {language === 'bn'
              ? `পৃষ্ঠা ${toBangla(safePage)} / ${toBangla(totalPages)}`
              : `Page ${safePage} of ${totalPages}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
