'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import {
  getAllPrescriptions,
  savePrescription,
  getAllGenericDrugs,
  getAllBrandMedicines,
} from '@/lib/prescription-store';
import { assessItemUncertainty } from '@/lib/safety/uncertainty';
import {
  ShieldAlert,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Check,
} from 'lucide-react';

interface QueueRow {
  id: string;
  prescriptionId?: string;
  itemId?: string;
  rawOcrText: string;
  matchedBrand: string;
  genericName: string;
  confidence: number;
  date: string;
  status: 'RESOLVED' | 'NEEDS_REVIEW';
}

const FALLBACK_AUDIT_LOGS: QueueRow[] = [
  {
    id: 'audit-1',
    rawOcrText: 'Cap Sec1o 20mg',
    matchedBrand: 'Seclo 20',
    genericName: 'Omeprazole',
    confidence: 0.88,
    date: '2026-08-14',
    status: 'RESOLVED',
  },
  {
    id: 'audit-2',
    rawOcrText: 'Tab Moxac1av 625',
    matchedBrand: 'Moxaclav 625',
    genericName: 'Amoxicillin + Clavulanic Acid',
    confidence: 0.82,
    date: '2026-08-14',
    status: 'RESOLVED',
  },
  {
    id: 'audit-4',
    rawOcrText: 'Tab Rostar 10mg (noisy ink)',
    matchedBrand: 'Rostar 10',
    genericName: 'Rosuvastatin',
    confidence: 0.74,
    date: '2026-08-11',
    status: 'NEEDS_REVIEW',
  },
];

export function OcrAuditViewer() {
  const { t, language, formatPercent, toBangla } = useTranslation();
  const [rows, setRows] = useState<QueueRow[]>(FALLBACK_AUDIT_LOGS);

  const loadQueue = () => {
    const prescriptions = getAllPrescriptions();
    const liveRows: QueueRow[] = [];

    for (const rx of prescriptions) {
      for (const item of rx.parsedItems || []) {
        const assessment = assessItemUncertainty(item);
        if (assessment.needsReview || !item.isUserVerified) {
          liveRows.push({
            id: `${rx.id}-${item.id}`,
            prescriptionId: rx.id,
            itemId: item.id,
            rawOcrText: item.rawOcrText || item.matchedBrand,
            matchedBrand: item.matchedBrand,
            genericName: item.matchedGeneric,
            confidence: item.confidence,
            date: rx.date || '—',
            status: item.isUserVerified ? 'RESOLVED' : 'NEEDS_REVIEW',
          });
        }
      }
    }

    setRows(liveRows.length > 0 ? liveRows : FALLBACK_AUDIT_LOGS);
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleApproveItem = (row: QueueRow) => {
    if (row.prescriptionId && row.itemId) {
      const all = getAllPrescriptions();
      const target = all.find((p) => p.id === row.prescriptionId);
      if (target) {
        const updated = {
          ...target,
          parsedItems: target.parsedItems.map((it) =>
            it.id === row.itemId ? { ...it, isUserVerified: true, confidence: Math.max(0.95, it.confidence) } : it
          ),
        };
        savePrescription(updated);
      }
    }
    setRows((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, status: 'RESOLVED', confidence: Math.max(0.95, r.confidence) } : r))
    );
  };

  const metrics = useMemo(() => {
    const totalGenerics = getAllGenericDrugs().length;
    const totalBrands = getAllBrandMedicines().length;
    const pendingCount = rows.filter((r) => r.status === 'NEEDS_REVIEW').length;
    const avgConf =
      rows.length > 0
        ? (rows.reduce((acc, r) => acc + r.confidence, 0) / rows.length) * 100
        : 0;
    return { totalGenerics, totalBrands, pendingCount, avgConf };
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* Analytics KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">{t('admin.totalGenerics')}</span>
          <p className="text-2xl font-extrabold text-brand-600 dark:text-brand-400 mt-1 tabular-nums">
            {toBangla(metrics.totalGenerics)}
          </p>
          <span className="text-[11px] text-slate-400">DGDA Generics</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">{t('admin.totalBrands')}</span>
          <p className="text-2xl font-extrabold text-sky-600 dark:text-sky-400 mt-1 tabular-nums">
            {toBangla(metrics.totalBrands)}
          </p>
          <span className="text-[11px] text-slate-400">Indexed BD Brands</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">{t('admin.avgConfidence')}</span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {formatPercent(metrics.avgConf)}
          </p>
          <span className="text-[11px] text-slate-400">Across audited lines</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">
            {language === 'bn' ? 'যাচাই বাকি' : 'Pending Review'}
          </span>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {toBangla(metrics.pendingCount)}
          </p>
          <span className="text-[11px] text-slate-400">Pharmacist HITL Queue</span>
        </div>
      </div>

      {/* Flagged OCR Verification Queue */}
      <div className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-700/80">
          <h3 className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            <span>
              {language === 'bn'
                ? 'ফার্মাসিস্ট যাচাইকরণ সারি (HITL)'
                : 'Pharmacist Verification Queue (Human-in-the-Loop)'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'bn'
              ? 'কম-নির্ভুলতার ওষুধগুলো অনুমোদন বা সংশোধন করে ডাটাবেস উন্নত করুন।'
              : 'Review low-confidence or ambiguous extractions and approve verified brand mappings.'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-4">{t('admin.auditRawOcr')}</th>
                <th className="py-3 px-4">{t('admin.auditCorrected')}</th>
                <th className="py-3 px-4">Generic API</th>
                <th className="py-3 px-4">{t('admin.auditConfidence')}</th>
                <th className="py-3 px-4">{t('admin.auditDate')}</th>
                <th className="py-3 px-4 text-right">Action / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {rows.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                    &quot;{log.rawOcrText}&quot;
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                    {log.matchedBrand}
                  </td>
                  <td className="py-3.5 px-4 text-brand-700 dark:text-brand-300 font-medium">
                    {log.genericName}
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums">
                    <span className={log.confidence < 0.8 ? 'text-amber-600' : 'text-emerald-600'}>
                      {formatPercent(log.confidence * 100)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{toBangla(log.date)}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {log.status === 'RESOLVED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle className="w-3 h-3" />
                        {language === 'bn' ? 'অনুমোদিত' : 'Approved'}
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleApproveItem(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                        >
                          <Check className="w-3 h-3" />
                          <span>{language === 'bn' ? 'অনুমোদন' : 'Approve'}</span>
                        </button>
                        {log.prescriptionId && (
                          <Link
                            href={`/scan/review/${log.prescriptionId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>{language === 'bn' ? 'দেখুন' : 'Inspect'}</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
