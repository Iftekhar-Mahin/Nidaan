'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import { useAuth } from '@/lib/auth/context';
import { getAllPrescriptions } from '@/lib/prescription-store';
import { PrescriptionRecord } from '@/lib/types';
import { SavingsTracker } from '@/components/dashboard/SavingsTracker';
import { RecentScans } from '@/components/dashboard/RecentScans';
import { Scan, ArrowRight, Stethoscope } from 'lucide-react';

export default function DashboardPage() {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);

  useEffect(() => {
    const local = getAllPrescriptions();
    setPrescriptions(local);

    fetch('/api/prescriptions')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.prescriptions) && data.prescriptions.length > 0) {
          setPrescriptions(data.prescriptions);
        }
      })
      .catch((err) => console.warn('Using local prescriptions cache:', err));
  }, []);

  const handlePrescriptionUpdated = (updated: PrescriptionRecord) => {
    setPrescriptions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const hasScans = prescriptions.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Compact Header when user has scans; full welcome banner for new users */}
      {hasScans ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              {t('dashboard.greeting')}, {user?.name || (language === 'bn' ? 'রোগী' : 'Patient')}
            </p>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
              {t('nav.dashboard')}
            </h1>
          </div>

          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-brand-600 hover:bg-brand-700 text-white shadow-xs transition-colors shrink-0"
          >
            <Scan className="w-4 h-4" />
            <span>{t('dashboard.scanNow')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-semibold">
              <Stethoscope className="w-3.5 h-3.5" />
              <span>
                {t('dashboard.greeting')}, {user?.name || 'Patient'}
              </span>
            </div>
            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
              {t('dashboard.quickScanTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-bangla">
              {t('dashboard.quickScanDesc')}
            </p>
          </div>

          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-brand-600 hover:bg-brand-500 text-white transition-colors shrink-0"
          >
            <Scan className="w-4 h-4" />
            <span>{t('dashboard.scanNow')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Savings Tracker Metrics */}
      <SavingsTracker prescriptions={prescriptions} />

      {/* Recent Scans Table */}
      <RecentScans
        prescriptions={prescriptions}
        onPrescriptionUpdated={handlePrescriptionUpdated}
      />
    </div>
  );
}
