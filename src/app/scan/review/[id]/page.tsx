'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import { getPrescriptionById, savePrescription } from '@/lib/prescription-store';
import { PrescriptionRecord, ParsedMedicineItem } from '@/lib/types';
import { DualPanelViewer } from '@/components/review/DualPanelViewer';
import { MedicineEditForm } from '@/components/review/MedicineEditForm';
import {
  ArrowLeft,
  CheckCircle2,
  Building2,
  Calendar,
  AlertCircle,
  AlertTriangle,
  ClipboardCheck,
} from 'lucide-react';

export default function ReviewPage() {
  const { t, language, toBangla } = useTranslation();
  const params = useParams();
  const id = params?.id as string;

  const [prescription, setPrescription] = useState<PrescriptionRecord | null>(null);
  const [items, setItems] = useState<ParsedMedicineItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const rx = getPrescriptionById(id);
    if (rx) {
      setPrescription(rx);
      setItems(rx.parsedItems);
      if (rx.parsedItems.length > 0) {
        const firstNeedsCheck = rx.parsedItems.find((i) => i.confidence < 0.8);
        setSelectedItemId(firstNeedsCheck ? firstNeedsCheck.id : rx.parsedItems[0].id);
      }
      setLoading(false);
    } else {
      fetch('/api/prescriptions')
        .then((res) => res.json())
        .then((data) => {
          const found = data.prescriptions?.find((p: any) => p.id === id);
          if (found) {
            setPrescription(found);
            const foundItems: ParsedMedicineItem[] = found.parsedItems || [];
            setItems(foundItems);
            if (foundItems.length > 0) {
              const firstNeedsCheck = foundItems.find((i) => i.confidence < 0.8);
              setSelectedItemId(firstNeedsCheck ? firstNeedsCheck.id : foundItems[0].id);
            }
          }
        })
        .catch((err) => console.warn('Could not fetch prescription:', err))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleUpdateItems = (updatedItems: ParsedMedicineItem[]) => {
    setItems(updatedItems);
    if (prescription) {
      const updatedRx = {
        ...prescription,
        parsedItems: updatedItems,
      };
      setPrescription(updatedRx);
      savePrescription(updatedRx);
    }
  };

  const steps =
    language === 'bn'
      ? ['১. ছবি আপলোড', '২. যাচাই ও সংশোধন', '৩. জেনেরিক ও সাশ্রয়']
      : ['1. Upload Prescription', '2. Verify Medicines', '3. Compare & Save'];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-[560px] bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="lg:col-span-6 h-[560px] bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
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
            ? 'অনুরোধকৃত প্রেসক্রিপশনটি লোড করা যায়নি।'
            : 'The requested prescription ID could not be loaded.'}
        </p>
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'bn' ? 'স্ক্যান পেজে ফিরুন' : 'Back to Scan'}</span>
        </Link>
      </div>
    );
  }

  const lowConfidenceCount = items.filter((i) => i.confidence < 0.8 && !i.isUserVerified).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header with Stepper & Metadata */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <Link
              href="/scan"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'পিছনে' : 'Back to Scan'}</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'ধাপ ২ এর ৩' : 'Step 2 of 3'}</span>
            </span>
          </div>

          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            {t('review.title')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('review.subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2.5">
          {/* Workflow Stepper */}
          <nav aria-label="Scan workflow progress" className="hidden sm:flex items-center gap-2">
            {steps.map((label, idx) => {
              const isDone = idx === 0;
              const isActive = idx === 1;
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
                    {(isDone || isActive) && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{label}</span>
                  </div>
                  {idx < steps.length - 1 && (
                    <span className="text-slate-300 dark:text-slate-700 text-xs">/</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Prescription Metadata & Verification Status */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <Building2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span className="font-semibold">{prescription.doctorName || 'Senior Consultant'}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{toBangla(prescription.date || '2026-08-10')}</span>
            </div>

            {lowConfidenceCount > 0 ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>
                  {language === 'bn'
                    ? `${toBangla(lowConfidenceCount)}টি যাচাই প্রয়োজন`
                    : `${lowConfidenceCount} need review`}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'সবগুলো নিশ্চিত' : 'All verified'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dual Panel Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Pan & Zoom Prescription Viewer */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <DualPanelViewer
            imageUrl={prescription.imageUrl}
            items={items}
            selectedItemId={selectedItemId}
            onSelectItem={(itemId) => setSelectedItemId(itemId)}
          />
        </div>

        {/* Right 6 Cols: Accordion Editable Medicine Form */}
        <div className="lg:col-span-6">
          <MedicineEditForm
            prescription={prescription}
            items={items}
            selectedItemId={selectedItemId}
            onSelectItem={(itemId) => setSelectedItemId(itemId)}
            onUpdateItems={handleUpdateItems}
          />
        </div>
      </div>
    </div>
  );
}
