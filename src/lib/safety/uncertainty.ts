import { ParsedMedicineItem } from '../types';

export type ConfidenceTier = 'HIGH' | 'MEDIUM' | 'LOW';

export interface UncertaintyAssessment {
  tier: ConfidenceTier;
  score: number;
  margin: number | null;
  needsReview: boolean;
  labelEn: string;
  labelBn: string;
  reasonEn: string;
  reasonBn: string;
}

/**
 * Computes a 3-tier Traffic-Light uncertainty assessment (HIGH / MEDIUM / LOW)
 * from OCR/match confidence and Top-1 vs Top-2 candidate margin.
 */
export function assessItemUncertainty(item: ParsedMedicineItem): UncertaintyAssessment {
  if (item.isUserVerified) {
    return {
      tier: 'HIGH',
      score: Math.max(0.95, item.confidence || 0.95),
      margin: null,
      needsReview: false,
      labelEn: 'Verified',
      labelBn: 'নিশ্চিত',
      reasonEn: 'Confirmed by user or pharmacist',
      reasonBn: 'ব্যবহারকারী বা ফার্মাসিস্ট কর্তৃক নিশ্চিত',
    };
  }

  const score = typeof item.confidence === 'number' ? item.confidence : 0.75;
  const suggestions = item.topSuggestions || [];
  const margin =
    suggestions.length >= 2
      ? Math.max(0, suggestions[0].similarity - suggestions[1].similarity)
      : null;

  const ambiguousMargin = margin !== null && margin < 0.06;

  if (score >= 0.85 && !ambiguousMargin) {
    return {
      tier: 'HIGH',
      score,
      margin,
      needsReview: false,
      labelEn: 'High Match',
      labelBn: 'উচ্চ নির্ভুলতা',
      reasonEn: 'Clear match with pharmaceutical database',
      reasonBn: 'ওষুধের ডাটাবেসের সাথে স্পষ্ট মিল',
    };
  }

  if (score >= 0.65 && !ambiguousMargin) {
    return {
      tier: 'MEDIUM',
      score,
      margin,
      needsReview: true,
      labelEn: 'Check Match',
      labelBn: 'যাচাই করুন',
      reasonEn: 'Moderate confidence — compare with prescription image',
      reasonBn: 'মাঝারি নির্ভুলতা — মূল ছবির সাথে মিলিয়ে দেখুন',
    };
  }

  return {
    tier: 'LOW',
    score,
    margin,
    needsReview: true,
    labelEn: 'Needs Review',
    labelBn: 'সংশোধন প্রয়োজন',
    reasonEn: ambiguousMargin
      ? 'Close match between multiple brands — select the exact one'
      : 'Low handwriting clarity — verify before proceeding',
    reasonBn: ambiguousMargin
      ? 'একাধিক ব্র্যান্ডের সাথে কাছাকাছি মিল — সঠিকটি নির্বাচন করুন'
      : 'হাতের লেখা অস্পষ্ট — যাচাই করে নিশ্চিত করুন',
  };
}
