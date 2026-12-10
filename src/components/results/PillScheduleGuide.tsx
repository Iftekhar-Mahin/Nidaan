'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from '@/lib/i18n/context';
import { ParsedMedicineItem } from '@/lib/types';
import {
  parseMedicationRegimen,
  getMealTimingLabel,
  TimeSlotKey,
} from '@/lib/regimen-parser';
import {
  Sunrise,
  Sun,
  Moon,
  BedDouble,
  AlertCircle,
  Volume2,
  Square,
  Utensils,
  Clock,
} from 'lucide-react';

interface PillScheduleGuideProps {
  items: ParsedMedicineItem[];
}

interface SlotItemEntry {
  item: ParsedMedicineItem;
  doseCount: number;
  mealLabel: string;
  plainText: string;
}

export function PillScheduleGuide({ items }: PillScheduleGuideProps) {
  const { language, toBangla } = useTranslation();
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [ttsSupported, setTtsSupported] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsSupported(false);
      return;
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const parsedList = useMemo(
    () =>
      items.map((item) => ({
        item,
        regimen: parseMedicationRegimen(item),
      })),
    [items]
  );

  const slotBuckets = useMemo(() => {
    const buckets: Record<TimeSlotKey, SlotItemEntry[]> = {
      morning: [],
      noon: [],
      night: [],
      bedtime: [],
      asNeeded: [],
    };

    for (const { item, regimen } of parsedList) {
      const mealLabel = getMealTimingLabel(regimen.mealTiming, language);
      const plainText = language === 'bn' ? regimen.plainTextBn : regimen.plainTextEn;

      if (regimen.isAsNeeded) {
        buckets.asNeeded.push({ item, doseCount: 1, mealLabel, plainText });
        continue;
      }
      if (regimen.slots.morning > 0) {
        buckets.morning.push({ item, doseCount: regimen.slots.morning, mealLabel, plainText });
      }
      if (regimen.slots.noon > 0) {
        buckets.noon.push({ item, doseCount: regimen.slots.noon, mealLabel, plainText });
      }
      if (regimen.slots.night > 0) {
        buckets.night.push({ item, doseCount: regimen.slots.night, mealLabel, plainText });
      }
      if (regimen.slots.bedtime > 0) {
        buckets.bedtime.push({ item, doseCount: regimen.slots.bedtime, mealLabel, plainText });
      }
    }

    return buckets;
  }, [parsedList, language]);

  const speakText = (text: string, key: string) => {
    if (!ttsSupported || typeof window === 'undefined') return;

    if (speakingKey === key) {
      window.speechSynthesis.cancel();
      setSpeakingKey(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();

    if (language === 'bn') {
      const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
      if (bnVoice) {
        utterance.voice = bnVoice;
        utterance.lang = bnVoice.lang;
      } else {
        utterance.lang = 'bn-BD';
      }
    } else {
      const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (enVoice) utterance.voice = enVoice;
      utterance.lang = 'en-US';
    }

    utterance.rate = 0.92;
    utterance.onend = () => setSpeakingKey(null);
    utterance.onerror = () => setSpeakingKey(null);

    setSpeakingKey(key);
    window.speechSynthesis.speak(utterance);
  };

  const handleListenAll = () => {
    const fullScript = parsedList
      .map(({ regimen }, idx) =>
        language === 'bn'
          ? `ওষুধ ${toBangla(idx + 1)}: ${regimen.plainTextBn}`
          : `Medicine ${idx + 1}: ${regimen.plainTextEn}`
      )
      .join(' ');
    speakText(fullScript, 'all');
  };

  const slotMeta: {
    key: TimeSlotKey;
    titleEn: string;
    titleBn: string;
    timeEn: string;
    timeBn: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      key: 'morning',
      titleEn: 'Morning',
      titleBn: 'সকাল',
      timeEn: '7:00 – 9:00 AM',
      timeBn: 'সকাল ৭টা – ৯টা',
      icon: Sunrise,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
    },
    {
      key: 'noon',
      titleEn: 'Noon',
      titleBn: 'দুপুর',
      timeEn: '1:00 – 2:30 PM',
      timeBn: 'দুপুর ১টা – ২:৩০',
      icon: Sun,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60',
    },
    {
      key: 'night',
      titleEn: 'Night',
      titleBn: 'রাত',
      timeEn: '8:00 – 9:30 PM',
      timeBn: 'রাত ৮টা – ৯:৩০',
      icon: Moon,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
    },
    {
      key: 'bedtime',
      titleEn: 'Bedtime',
      titleBn: 'ঘুমানোর আগে',
      timeEn: '10:00 – 11:00 PM',
      timeBn: 'রাত ১০টা – ১১টা',
      icon: BedDouble,
      accent: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60',
    },
  ];

  if (items.length === 0) return null;

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-900">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              {language === 'bn'
                ? 'দৈনিক ওষুধ সেবনের সহজ সময়সূচি'
                : 'Daily Medication Schedule'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'bn'
                ? 'সহজ বাংলায় খাওয়ার নিয়ম দেখুন ও অডিও শুনুন'
                : 'Plain-language timing with audio guidance for patients & caregivers'}
            </p>
          </div>
        </div>

        {ttsSupported && (
          <button
            type="button"
            onClick={handleListenAll}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors no-print shrink-0 ${
              speakingKey === 'all'
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-brand-600 hover:bg-brand-700 text-white'
            }`}
          >
            {speakingKey === 'all' ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{language === 'bn' ? 'থামান' : 'Stop Audio'}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>{language === 'bn' ? 'সকল নিয়ম শুনুন' : 'Listen to Full Schedule'}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Visual Time-of-Day Grid */}
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {slotMeta.map((slot) => {
          const entries = slotBuckets[slot.key];
          const Icon = slot.icon;

          return (
            <div
              key={slot.key}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/70 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${slot.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {language === 'bn' ? slot.titleBn : slot.titleEn}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === 'bn' ? slot.timeBn : slot.timeEn}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 tabular-nums">
                  {toBangla(entries.length)}
                </span>
              </div>

              {entries.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 py-3 text-center">
                  {language === 'bn' ? 'কোনো ওষুধ নেই' : 'No medicines'}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {entries.map((entry, idx) => {
                    const btnKey = `${slot.key}-${entry.item.id}-${idx}`;
                    const isSpeaking = speakingKey === btnKey;

                    return (
                      <li
                        key={btnKey}
                        className="p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {entry.item.matchedBrand}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {entry.item.strength} {entry.item.form}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 shrink-0 tabular-nums">
                            {language === 'bn' ? `${toBangla(entry.doseCount)}×` : `${entry.doseCount}×`}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            <Utensils className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{entry.mealLabel}</span>
                          </span>

                          {ttsSupported && (
                            <button
                              type="button"
                              onClick={() => speakText(entry.plainText, btnKey)}
                              className={`p-1 rounded-md transition-colors no-print ${
                                isSpeaking
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                                  : 'text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/60'
                              }`}
                              title={language === 'bn' ? 'নির্দেশনা শুনুন' : 'Listen to instructions'}
                              aria-label="Listen to medicine instructions"
                            >
                              {isSpeaking ? (
                                <Square className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* As-Needed (SOS) Strip if any */}
      {slotBuckets.asNeeded.length > 0 && (
        <div className="px-5 pb-5">
          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4" />
              {language === 'bn' ? 'প্রয়োজনে (SOS):' : 'As Needed (SOS):'}
            </span>
            {slotBuckets.asNeeded.map((entry, idx) => (
              <span
                key={`sos-${idx}`}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 font-semibold text-slate-800 dark:text-slate-200"
              >
                {entry.item.matchedBrand} ({entry.item.strength}) — {entry.mealLabel}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
