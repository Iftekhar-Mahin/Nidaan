'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslation } from '@/lib/i18n/context';
import { useAuth } from '@/lib/auth/context';
import {
  Scan,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  CheckCircle2,
  Stethoscope,
  FileSearch,
  Building2,
  Lock,
  HelpCircle,
  Pill,
} from 'lucide-react';

export default function HomePage() {
  const { t, language } = useTranslation();
  const { user } = useAuth();

  const faqs =
    language === 'bn'
      ? [
          {
            q: 'স্ক্যান করতে কি অ্যাকাউন্ট খুলতে হবে?',
            a: 'না। কোনো লগইন ছাড়াই আপনি সরাসরি প্রেসক্রিপশন স্ক্যান করে ওষুধের তালিকা ও দাম তুলনা করতে পারবেন। ইতিহাস সংরক্ষণের জন্য অ্যাকাউন্ট ঐচ্ছিক।',
          },
          {
            q: 'কম দামের জেনেরিক ওষুধ কি নিরাপদ?',
            a: 'একই জেনেরিক উপাদান ও মাত্রার অনুমোদিত ব্র্যান্ডগুলোতে একই সক্রিয় উপাদান থাকে। তবে ওষুধ পরিবর্তনের আগে অবশ্যই নিবন্ধিত ফার্মাসিস্ট বা চিকিৎসকের সাথে পরামর্শ করুন।',
          },
          {
            q: 'আমার প্রেসক্রিপশনের ছবি কি সুরক্ষিত থাকে?',
            a: 'আপনার ছবিটি শুধুমাত্র ওষুধের নাম ও মাত্রা শনাক্ত করার জন্য ব্যবহার করা হয় এবং আপনার সম্মতি ছাড়া তৃতীয় পক্ষের সাথে শেয়ার করা হয় না।',
          },
        ]
      : [
          {
            q: 'Do I need an account to scan a prescription?',
            a: 'No. You can upload or photograph a prescription and compare generic alternatives without signing in. Creating an account is optional for saving history.',
          },
          {
            q: 'Are lower-cost generic alternatives safe?',
            a: 'Approved generics with the same active ingredient and strength contain the same therapeutic compound. Always confirm any substitution with a licensed pharmacist or doctor.',
          },
          {
            q: 'How is my prescription image handled?',
            a: 'Your prescription image is processed only to extract medicine details for your review and is never shared with third parties.',
          },
        ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-14 md:pt-16 md:pb-20 bg-gradient-to-b from-brand-50/60 via-slate-50 to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Cols: Hero Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-100/80 dark:bg-brand-950/80 text-brand-800 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800">
                <Stethoscope className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                <span>{t('home.heroBadge')}</span>
              </div>

              <h1 className="font-heading font-extrabold text-3xl sm:text-5xl text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                {t('home.heroTitle1')}{' '}
                <span className="text-brand-600 dark:text-brand-400 block sm:inline">
                  {language === 'bn'
                    ? 'সহজ ভাষায় জানুন ও সাশ্রয়ী বিকল্প দেখুন।'
                    : 'Compare Certified Generics Clearly.'}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-bangla">
                {language === 'bn'
                  ? 'হাতে লেখা বা প্রিন্ট করা প্রেসক্রিপশন স্ক্যান করুন। নিদান ওষুধের নাম, খাওয়ার নিয়ম এবং বাংলাদেশের অনুমোদিত সাশ্রয়ী জেনেরিক বিকল্প সহজে দেখায়।'
                  : 'Upload or photograph handwritten or printed prescriptions. Nidaan helps you read medicine names, dosage schedules, and same-strength generic alternatives in Bangladesh.'}
              </p>

              {/* Primary + Single Secondary CTA */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  href="/scan"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
                >
                  <Scan className="w-4 h-4" />
                  <span>{t('home.startScanning')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {user ? (
                  <Link
                    href="/dashboard"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <span>{t('home.exploreDashboard')}</span>
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <span>{t('nav.login')}</span>
                  </Link>
                )}
              </div>

              {/* Explicit Guest & Privacy Note */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  {language === 'bn' ? 'সাইন-আপ ছাড়াই স্ক্যান করুন' : 'No sign-up required to scan'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                  {language === 'bn' ? 'ব্যক্তিগত তথ্য সুরক্ষিত' : 'Private & secure processing'}
                </span>
              </div>
            </div>

            {/* Right 5 Cols: Real Before -> After Example Preview */}
            <div className="lg:col-span-5">
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                  <span className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {language === 'bn' ? 'উদাহরণ: আগে ও পরে' : 'Example: Before & After'}
                  </span>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800/70">
                    {language === 'bn' ? 'নমুনা ফলাফল' : 'Sample Output'}
                  </span>
                </div>

                {/* Before: Handwritten Line */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {language === 'bn' ? 'প্রেসক্রিপশনের লেখা' : 'Handwritten Line'}
                  </span>
                  <p className="font-mono text-sm italic text-slate-700 dark:text-slate-300">
                    &quot;Cap Seclo 20mg · 1-0-1 (a/c) · 14 days&quot;
                  </p>
                </div>

                {/* After: Clear Output */}
                <div className="p-4 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/70 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          Seclo 20mg Capsule
                        </p>
                        <p className="text-xs text-brand-700 dark:text-brand-300 font-medium">
                          Omeprazole · 20mg
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                      1-0-1 · {language === 'bn' ? 'খাবার আগে' : 'Before meal'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-brand-200/60 dark:border-brand-800/50 flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      {language === 'bn' ? 'সম-মাত্রার জেনেরিক বিকল্প:' : 'Same-strength generic:'}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {language === 'bn' ? '১৪ দিনে সাশ্রয় সম্ভব' : 'Compare local brands'}
                    </span>
                  </div>
                </div>

                <Link
                  href="/scan"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500 text-white transition-colors"
                >
                  <Scan className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'নিজের প্রেসক্রিপশন স্ক্যান করুন' : 'Try With Your Prescription'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Step Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t('home.howItWorksTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('home.howItWorksSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Scan className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t('home.step1Title')}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {t('home.step1Desc')}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/80 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileSearch className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t('home.step2Title')}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {language === 'bn'
                ? 'ওষুধের নাম, মাত্রা এবং খাওয়ার সময় শনাক্ত হলে আপনি মূল ছবির সাথে মিলিয়ে যাচাই ও সংশোধন করতে পারবেন।'
                : 'Extracted medicines, strengths, and schedules are shown side-by-side with your prescription so you can verify every line.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t('home.step3Title')}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {t('home.step3Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* Built for Bangladesh Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            {t('home.featuresTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
            <Stethoscope className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {language === 'bn' ? 'হাতের লেখা পাঠ' : 'Handwriting Recognition'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {t('home.feature1Desc')}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
            <Building2 className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">{t('home.feature2Title')}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {t('home.feature2Desc')}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              {language === 'bn' ? 'সম-মাত্রার বিকল্প মিল' : 'Smart Brand Matching'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {language === 'bn'
                ? 'অস্পষ্ট বা আংশিক পড়া ওষুধের নামকে অনুমোদিত বাংলাদেশি ব্র্যান্ডের সাথে মিলিয়ে দেখায়।'
                : 'Matches partially read handwritten names against verified Bangladeshi brands and strengths.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2">
            <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">{t('home.feature4Title')}</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
              {t('home.feature4Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* Concise FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-center gap-2 text-center">
          <HelpCircle className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <h2 className="font-heading font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
            {language === 'bn' ? 'সাধারণ জিজ্ঞাসা' : 'Frequently Asked Questions'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {faqs.map((item) => (
            <div
              key={item.q}
              className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
            >
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.q}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-bangla">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
