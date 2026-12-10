'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/lib/i18n/context';
import { ParsedMedicineItem, PrescriptionRecord } from '@/lib/types';
import { getAllBrandMedicines, savePrescription } from '@/lib/prescription-store';
import { assessItemUncertainty } from '@/lib/safety/uncertainty';
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  Pill,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';

interface MedicineEditFormProps {
  prescription: PrescriptionRecord;
  items: ParsedMedicineItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onUpdateItems: (items: ParsedMedicineItem[]) => void;
}

export function MedicineEditForm({
  prescription,
  items,
  selectedItemId,
  onSelectItem,
  onUpdateItems,
}: MedicineEditFormProps) {
  const { t, language, formatMoney, formatPercent, toBangla } = useTranslation();
  const router = useRouter();
  const allBrands = getAllBrandMedicines();
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [hasConfirmedReview, setHasConfirmedReview] = useState(false);

  useEffect(() => {
    if (selectedItemId && cardRefs.current[selectedItemId]) {
      cardRefs.current[selectedItemId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [selectedItemId]);

  const handleFieldChange = (index: number, field: keyof ParsedMedicineItem, value: any) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    if (field === 'matchedBrand') {
      const brandVal = String(value || '').toLowerCase().trim();
      const match = allBrands.find((b) => (b.brandName || '').toLowerCase() === brandVal);
      if (match) {
        updated[index].matchedGeneric = match.generic?.genericName || updated[index].matchedGeneric;
        updated[index].confidence = 0.98;
      }
    }

    onUpdateItems(updated);
  };

  const handleApplySuggestion = (index: number, suggestion: { brandName: string; genericName: string }) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      matchedBrand: suggestion.brandName,
      matchedGeneric: suggestion.genericName,
      confidence: 0.95,
      isUserVerified: true,
    };
    onUpdateItems(updated);
  };

  const handleAddItem = () => {
    const newItem: ParsedMedicineItem = {
      id: `item-${Date.now()}`,
      rawOcrText: 'Manual Entry',
      matchedBrand: 'Napa 500',
      matchedGeneric: 'Paracetamol',
      strength: '500mg',
      form: 'Tablet',
      dosageSchedule: '1-0-1',
      duration: '7 days',
      instructions: 'After meal',
      confidence: 1.0,
      isUserVerified: true,
      boundingBox: { x: 8, y: 80, width: 84, height: 10 },
    };
    const updated = [...items, newItem];
    onUpdateItems(updated);
    onSelectItem(newItem.id);
  };

  const handleRemoveItem = (index: number) => {
    const removedId = items[index]?.id;
    const updated = items.filter((_, i) => i !== index);
    onUpdateItems(updated);
    if (selectedItemId === removedId && updated.length > 0) {
      onSelectItem(updated[0].id);
    }
  };

  const handleFindAlternatives = () => {
    const updatedRx: PrescriptionRecord = {
      ...prescription,
      status: 'REVIEWED',
      parsedItems: items.map((it) => ({ ...it, isUserVerified: true })),
    };
    savePrescription(updatedRx);
    router.push(`/results/${prescription.id}`);
  };

  return (
    <div className="flex flex-col rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50">
        <div>
          <h3 className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Pill className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{t('review.rightPanelTitle')}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === 'bn'
              ? `${toBangla(items.length)}টি ওষুধ শনাক্ত হয়েছে · সম্পাদনা করতে ক্লিক করুন`
              : `${items.length} medicines extracted · click any row to edit`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddItem}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/70 border border-brand-200 dark:border-brand-800 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('review.addMedicine')}</span>
        </button>
      </div>

      {/* Accordion Medicine List */}
      <div className="p-4 space-y-3 max-h-[560px] overflow-y-auto">
        {items.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            <Pill className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {language === 'bn' ? 'কোনো ওষুধ যোগ করা হয়নি' : 'No medicines in this list'}
            </p>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('review.addMedicine')}</span>
            </button>
          </div>
        ) : (
          items.map((item, idx) => {
            const isSelected = selectedItemId === item.id;
            const uncertainty = assessItemUncertainty(item);

            return (
              <div
                key={item.id || idx}
                ref={(el) => {
                  if (item.id) cardRefs.current[item.id] = el;
                }}
                className={`rounded-xl border transition-all ${
                  isSelected
                    ? 'border-brand-500 bg-white dark:bg-slate-800 ring-2 ring-brand-500/20 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {/* Compact Scannable Summary Header */}
                <div
                  onClick={() => onSelectItem(item.id)}
                  className="flex items-center justify-between gap-3 p-3.5 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {toBangla(idx + 1)}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {item.matchedBrand || 'Unnamed Medicine'}
                        </span>
                        {item.strength && (
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {item.strength}
                          </span>
                        )}
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                          {item.form}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                        <span className="text-brand-700 dark:text-brand-300 font-medium truncate">
                          {item.matchedGeneric}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3 h-3" />
                          {item.dosageSchedule || '1-0-1'}
                        </span>
                        {item.duration && (
                          <>
                            <span>·</span>
                            <span>{item.duration}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {uncertainty.tier === 'HIGH' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                        <CheckCircle2 className="w-3 h-3" />
                        <span className="hidden sm:inline">
                          {language === 'bn' ? uncertainty.labelBn : uncertainty.labelEn}
                        </span>
                      </span>
                    ) : uncertainty.tier === 'MEDIUM' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                        <AlertTriangle className="w-3 h-3" />
                        <span className="hidden sm:inline">
                          {language === 'bn' ? uncertainty.labelBn : uncertainty.labelEn}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70">
                        <AlertOctagon className="w-3 h-3" />
                        <span className="hidden sm:inline">
                          {language === 'bn' ? uncertainty.labelBn : uncertainty.labelEn}
                        </span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveItem(idx);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title={t('review.removeMedicine')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {isSelected ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Expanded Edit Form (Only for Selected Item) */}
                {isSelected && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-700/80 space-y-3">
                    {uncertainty.needsReview && (
                      <div
                        className={`px-3 py-2 rounded-lg text-xs flex items-center gap-2 ${
                          uncertainty.tier === 'LOW'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {language === 'bn' ? uncertainty.reasonBn : uncertainty.reasonEn} (
                          {formatPercent(uncertainty.score * 100)})
                        </span>
                      </div>
                    )}

                    {item.rawOcrText && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-lg font-mono truncate">
                        OCR: &quot;{item.rawOcrText}&quot;
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          {t('review.medicineName')}
                        </label>
                        <input
                          type="text"
                          value={item.matchedBrand}
                          onChange={(e) => handleFieldChange(idx, 'matchedBrand', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-brand-500" />
                          <span>Generic Compound (API)</span>
                        </label>
                        <input
                          type="text"
                          value={item.matchedGeneric}
                          onChange={(e) => handleFieldChange(idx, 'matchedGeneric', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 text-brand-700 dark:text-brand-300 font-semibold focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            {t('review.strength')}
                          </label>
                          <input
                            type="text"
                            value={item.strength}
                            onChange={(e) => handleFieldChange(idx, 'strength', e.target.value)}
                            placeholder="e.g. 500mg"
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            {t('review.form')}
                          </label>
                          <select
                            value={item.form}
                            onChange={(e) => handleFieldChange(idx, 'form', e.target.value)}
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium"
                          >
                            <option value="Tablet">Tablet</option>
                            <option value="Capsule">Capsule</option>
                            <option value="Syrup">Syrup</option>
                            <option value="Injection">Injection</option>
                            <option value="Drop">Drop</option>
                            <option value="Ointment">Ointment</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            {t('review.schedule')}
                          </label>
                          <input
                            type="text"
                            value={item.dosageSchedule}
                            onChange={(e) => handleFieldChange(idx, 'dosageSchedule', e.target.value)}
                            placeholder="1-0-1"
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            {t('review.duration')}
                          </label>
                          <input
                            type="text"
                            value={item.duration}
                            onChange={(e) => handleFieldChange(idx, 'duration', e.target.value)}
                            placeholder="7 days"
                            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">
                          {language === 'bn' ? 'খাওয়ার নিয়ম / নির্দেশনা' : 'Meal Timing & Instructions'}
                        </label>
                        <input
                          type="text"
                          value={item.instructions || ''}
                          onChange={(e) => handleFieldChange(idx, 'instructions', e.target.value)}
                          placeholder="e.g. After meal, Before meal, At bedtime"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium"
                        />
                      </div>
                    </div>

                    {/* Auto-Suggestions Bar */}
                    {item.topSuggestions && item.topSuggestions.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                        <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block mb-1.5">
                          {t('review.suggestedMatches')}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.topSuggestions.map((sug, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => handleApplySuggestion(idx, sug)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-700 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950 border border-slate-200 dark:border-slate-600 transition-colors"
                            >
                              <span className="font-bold text-slate-900 dark:text-white">{sug.brandName}</span>
                              <span className="text-slate-400">({sug.manufacturer.split(' ')[0]})</span>
                              <span className="text-emerald-600 font-bold ml-0.5">
                                {formatMoney(sug.unitPrice)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Action CTA with Explicit Verification Step */}
      <div className="p-4 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-700 space-y-3">
        <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hasConfirmedReview}
            onChange={(e) => setHasConfirmedReview(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>
            {language === 'bn'
              ? 'আমি মূল প্রেসক্রিপশনের সাথে ওষুধের নাম ও মাত্রা মিলিয়ে দেখেছি।'
              : 'I have checked these medicine names and dosages against the prescription.'}
          </span>
        </label>

        <button
          type="button"
          disabled={items.length === 0 || !hasConfirmedReview}
          onClick={handleFindAlternatives}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold text-sm bg-brand-600 hover:bg-brand-700 text-white shadow-sm active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Sparkles className="w-4 h-4" />
          <span>{t('review.findAlternativesBtn')}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
