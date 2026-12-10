'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import { getPrescriptionById } from '@/lib/prescription-store';
import { PrescriptionRecord } from '@/lib/types';
import { SavingsCalculator } from '@/components/results/SavingsCalculator';
import { ComparisonMatrix } from '@/components/results/ComparisonMatrix';
import { PillScheduleGuide } from '@/components/results/PillScheduleGuide';
import { SafetyAlertsPanel } from '@/components/results/SafetyAlertsPanel';
import { DigitalRxSummaryCard } from '@/components/results/DigitalRxSummaryCard';
import {
  ArrowLeft,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Edit3,
  Scale,
} from 'lucide-react';

export default function ResultsPage() {
  const { t, language, toBangla } = useTranslation();
  const params = useParams();
  const id = params?.id as string;

  const [prescription, setPrescription] = useState<PrescriptionRecord | null>(null);
  const [durationDays, setDurationDays] = useState<number>(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const rx = getPrescriptionById(id);
    if (rx) {
      setPrescription(rx);
      setLoading(false);
    } else {
      fetch('/api/prescriptions')
        .then((res) => res.json())
        .then((data) => {
          const found = data.prescriptions?.find((p: any) => p.id === id);
          if (found) {
            setPrescription(found);
          }
        })
        .catch((err) => console.warn('Could not fetch prescription:', err))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const steps =
    language === 'bn'
      ? ['১. ছবি আপলোড', '২. যাচাই ও সংশোধন', '৩. জেনেরিক ও সাশ্রয়']
      : ['1. Upload Prescription', '2. Verify Medicines', '3. Compare & Save'];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  if (!prescription) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="font-heading font-bold text-lg text-slate-900 dark:text-white">
          {language === 'bn' ? 'প্রেসক্রিপশন পাওয়া যায়নি' : 'Prescription Not Found'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {language === 'bn'
            ? 'এই আইডির জন্য কোনো প্রেসক্রিপশন পাওয়া যায়নি।'
            : 'Could not find prescription records for this ID.'}
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Go to Dashboard'}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Stepper */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <Link
              href={`/scan/review/${prescription.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'রিভিউতে ফিরুন' : 'Back to Review'}</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              <Scale className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'ধাপ ৩ এর ৩' : 'Step 3 of 3'}</span>
            </span>
          </div>

          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t('results.title')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('results.subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2.5">
          {/* Workflow Stepper */}
          <nav aria-label="Scan workflow progress" className="hidden sm:flex items-center gap-2">
            {steps.map((label, idx) => {
              const isDone = idx < 2;
              const isActive = idx === 2;
              return (
                <React.Fragment key={label}>
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      isActive
                        ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300'
                        : isDone
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </div>
                  {idx < steps.length - 1 && (
                    <span className="text-slate-300 dark:text-slate-700 text-xs">/</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Meta + Edit Action */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <Building2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span className="font-semibold">{prescription.doctorName || 'Senior Consultant'}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{toBangla(prescription.date || '2026-08-10')}</span>
            </div>

            <Link
              href={`/scan/review/${prescription.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500" />
              <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit Medicines'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Printable Clinical Prescription Header */}
      <div className="hidden print:block p-4 border-b-2 border-black space-y-2 mb-6">
        <h2 className="text-xl font-bold">Nidaan (নিদান) Generic Medicine Alternative Report</h2>
        <p className="text-sm">
          Patient: {prescription.patientName} | Doctor: {prescription.doctorName} ({prescription.clinicHospital})
        </p>
        <p className="text-xs text-gray-600">Generated on {new Date().toLocaleDateString()}</p>
      </div>

      {/* Pharmacist Counter Summary & Verification Code */}
      <DigitalRxSummaryCard prescription={prescription} />

      {/* Deterministic Drug-Drug Interaction & Duplicate Therapy Alerts */}
      <SafetyAlertsPanel items={prescription.parsedItems} />

      {/* Plain-Language Visual Pill Schedule & Audio Guide */}
      <PillScheduleGuide items={prescription.parsedItems} />

      {/* Savings Summary Banner & Duration Selector */}
      <SavingsCalculator
        prescription={prescription}
        durationDays={durationDays}
        onDurationChange={(days) => setDurationDays(days)}
      />

      {/* Bangladeshi Brand & Generic Comparison Matrix */}
      <ComparisonMatrix
        items={prescription.parsedItems}
        selectedDurationDays={durationDays}
      />
    </div>
  );
}
