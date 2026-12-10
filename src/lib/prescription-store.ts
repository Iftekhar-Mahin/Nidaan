import {
  PrescriptionRecord,
  ParsedMedicineItem,
  BrandMedicine,
  GenericDrug,
  AlternativeComparison,
  PrescriptionSavingsSummary,
} from './types';
import { INITIAL_PRESCRIPTIONS, INITIAL_BRAND_MEDICINES, INITIAL_GENERIC_DRUGS } from './sample-data';

const STORAGE_KEY = 'nidaan_prescriptions_list';
const DRUGS_STORAGE_KEY = 'nidaan_custom_drugs_list';
const GENERICS_STORAGE_KEY = 'nidaan_custom_generics_list';

/**
 * Gets all brand medicines (initial + any admin added)
 */
export function getAllBrandMedicines(): BrandMedicine[] {
  if (typeof window === 'undefined') return INITIAL_BRAND_MEDICINES;
  const saved = localStorage.getItem(DRUGS_STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading brand medicines:', e);
    }
  }
  return INITIAL_BRAND_MEDICINES;
}

/**
 * Gets all generic drugs
 */
export function getAllGenericDrugs(): GenericDrug[] {
  if (typeof window === 'undefined') return INITIAL_GENERIC_DRUGS;
  const saved = localStorage.getItem(GENERICS_STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading generic drugs:', e);
    }
  }
  return INITIAL_GENERIC_DRUGS;
}

/**
 * Saves new brand medicine (for Admin/Pharmacist)
 */
export function saveBrandMedicine(drug: BrandMedicine): void {
  const current = getAllBrandMedicines();
  const existingIdx = current.findIndex((d) => d.id === drug.id);
  let updated: BrandMedicine[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = drug;
  } else {
    updated = [drug, ...current];
  }
  localStorage.setItem(DRUGS_STORAGE_KEY, JSON.stringify(updated));
}

/**
 * Deletes brand medicine (Admin)
 */
export function deleteBrandMedicine(id: string): void {
  const current = getAllBrandMedicines();
  const updated = current.filter((d) => d.id !== id);
  localStorage.setItem(DRUGS_STORAGE_KEY, JSON.stringify(updated));
}

/**
 * Safe localStorage setter with automatic quota exhaustion recovery
 */
function safeSetStorage(key: string, items: any[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (e: any) {
    console.warn('[Storage] Quota exceeded or error writing to localStorage, evicting heavy image payloads:', e);
    try {
      // Step 1: Strip base64 imageUrls from older items
      const stripped = items.map((p: any, idx: number) => {
        if (idx > 0 && typeof p.imageUrl === 'string' && p.imageUrl.startsWith('data:')) {
          return { ...p, imageUrl: '/samples/prescription_dmch.svg' };
        }
        return p;
      });
      localStorage.setItem(key, JSON.stringify(stripped));
    } catch (e2) {
      try {
        // Step 2: Keep only the 3 most recent prescriptions without base64 data URLs
        const minimalist = items.slice(0, 3).map((p: any) => ({
          ...p,
          imageUrl: p.imageUrl?.startsWith('data:') ? '/samples/prescription_dmch.svg' : p.imageUrl,
        }));
        localStorage.setItem(key, JSON.stringify(minimalist));
      } catch (e3) {
        console.error('[Storage] Critical storage failure, skipping local persistence:', e3);
      }
    }
  }
}

/**
 * Gets all prescriptions
 */
export function getAllPrescriptions(): PrescriptionRecord[] {
  if (typeof window === 'undefined') return INITIAL_PRESCRIPTIONS;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error reading prescriptions from localStorage:', e);
  }
  return INITIAL_PRESCRIPTIONS;
}

/**
 * Gets a single prescription by ID
 */
export function getPrescriptionById(id: string): PrescriptionRecord | null {
  try {
    const all = getAllPrescriptions();
    return all.find((p) => p.id === id) || null;
  } catch {
    return null;
  }
}

/**
 * Saves or updates a prescription safely
 */
export function savePrescription(prescription: PrescriptionRecord): void {
  try {
    const current = getAllPrescriptions();
    const index = current.findIndex((p) => p.id === prescription.id);
    let updated: PrescriptionRecord[];
    if (index >= 0) {
      updated = [...current];
      updated[index] = prescription;
    } else {
      updated = [prescription, ...current];
    }
    safeSetStorage(STORAGE_KEY, updated);
  } catch (err) {
    console.error('[savePrescription] Unexpected error:', err);
  }
}

/**
 * Helper to parse daily dose count from schedule (e.g., "1-0-1" -> 2, "1-1-1" -> 3)
 */
export function parseDailyDoseCount(schedule: string): number {
  if (!schedule) return 2;
  const parts = schedule.split(/[-+–]/).map((s) => parseInt(s.trim(), 10) || 0);
  const sum = parts.reduce((acc, val) => acc + val, 0);
  return sum > 0 ? sum : 2;
}

/**
 * Helper to parse duration days from string (e.g. "7 days" -> 7, "1 month" -> 30)
 */
export function parseDurationDays(durationStr: string): number {
  if (!durationStr) return 7;
  const match = durationStr.match(/^(\d+)\s*(days?|months?|weeks?|দিন|মাস|সপ্তাহ)?/i);
  if (!match) return 7;
  const num = parseInt(match[1], 10);
  const unit = (match[2] || 'days').toLowerCase();

  if (unit.startsWith('m') || unit.includes('মাস')) return num * 30;
  if (unit.startsWith('w') || unit.includes('সপ্তাহ')) return num * 7;
  return num || 7;
}

const normalizeStrength = (s?: string) =>
  (s || '').toLowerCase().replace(/\s+/g, '').trim();

const normalizeForm = (f?: string) =>
  (f || '').toLowerCase().trim();

/**
 * Computes alternative generic comparison matrix for a specific medicine item.
 * Defaults to same generic + same strength + same dosage form unless includeOtherStrengths is true.
 */
export function getAlternativeComparison(
  genericNameOrId: string,
  prescribedBrandName: string,
  itemStrength?: string,
  itemForm?: string,
  includeOtherStrengths = false
): AlternativeComparison | null {
  const allBrands = getAllBrandMedicines();
  const allGenerics = getAllGenericDrugs();

  const gName = (genericNameOrId || '').toLowerCase().trim();
  const bName = (prescribedBrandName || '').toLowerCase().trim();
  const targetStrength = normalizeStrength(itemStrength);
  const targetForm = normalizeForm(itemForm);

  // Find Generic
  const generic = allGenerics.find(
    (g) =>
      g.id === genericNameOrId ||
      (g.genericName || '').toLowerCase() === gName ||
      (gName.length > 2 && gName.includes((g.genericName || '').toLowerCase()))
  );

  // Find Prescribed Brand (prefer exact strength match if multiple variants exist)
  const brandCandidates = allBrands.filter(
    (b) => (b.brandName || '').toLowerCase() === bName
  );
  let prescribed =
    (targetStrength
      ? brandCandidates.find((b) => normalizeStrength(b.strength) === targetStrength)
      : undefined) || brandCandidates[0];

  if (!prescribed && generic) {
    const genericBrands = allBrands.filter((b) => b.genericId === generic.id);
    const sameStrengthGeneric = targetStrength
      ? genericBrands.find((b) => normalizeStrength(b.strength) === targetStrength)
      : undefined;
    prescribed = sameStrengthGeneric || genericBrands[0];
  }

  if (!generic || !prescribed) return null;

  const refStrength = targetStrength || normalizeStrength(prescribed.strength);
  const refForm = targetForm || normalizeForm(prescribed.form);

  // All brands belonging to this generic compound
  const allGenericBrands = allBrands.filter((b) => b.genericId === generic.id);
  if (allGenericBrands.length === 0) return null;

  const exactMatches = allGenericBrands.filter((b) => {
    const strengthMatch = !refStrength || normalizeStrength(b.strength) === refStrength;
    const formMatch = !refForm || normalizeForm(b.form) === refForm;
    return strengthMatch && formMatch;
  });

  const otherStrengthAlternativesCount = Math.max(0, allGenericBrands.length - exactMatches.length);
  const matchingBrands = includeOtherStrengths
    ? allGenericBrands
    : exactMatches.length > 0
    ? exactMatches
    : [prescribed];

  const prescribedPrice = prescribed.unitPrice;
  const lowestPrice = Math.min(...matchingBrands.map((b) => b.unitPrice));
  const lowestBrand = matchingBrands.find((b) => b.unitPrice === lowestPrice) || matchingBrands[0];

  const allAlternatives = matchingBrands.map((b) => {
    const isSameStrengthAndForm =
      (!refStrength || normalizeStrength(b.strength) === refStrength) &&
      (!refForm || normalizeForm(b.form) === refForm);
    const savingsPerUnit = Math.max(0, prescribedPrice - b.unitPrice);
    const savingsPercentage =
      prescribedPrice > 0 ? Math.round((savingsPerUnit / prescribedPrice) * 100) : 0;

    return {
      ...b,
      savingsPerUnit: Math.round(savingsPerUnit * 100) / 100,
      savingsPercentage,
      isPrescribedBrand: b.id === prescribed!.id,
      isLowestPrice: b.unitPrice === lowestPrice && isSameStrengthAndForm,
      isSameStrengthAndForm,
    };
  });

  // Sort: prescribed brand first, then same-strength equivalents by price ascending
  allAlternatives.sort((a, b) => {
    if (a.isPrescribedBrand) return -1;
    if (b.isPrescribedBrand) return 1;
    if (a.isSameStrengthAndForm !== b.isSameStrengthAndForm) {
      return a.isSameStrengthAndForm ? -1 : 1;
    }
    return a.unitPrice - b.unitPrice;
  });

  const sameStrengthLowest = Math.min(
    ...allAlternatives.filter((a) => a.isSameStrengthAndForm).map((a) => a.unitPrice),
    prescribedPrice
  );
  const maxSavingsPercentage =
    prescribedPrice > 0
      ? Math.max(0, Math.round(((prescribedPrice - sameStrengthLowest) / prescribedPrice) * 100))
      : 0;

  return {
    prescribedBrand: prescribed,
    generic,
    allAlternatives,
    otherStrengthAlternativesCount,
    lowestPriceBrand: lowestBrand,
    maxSavingsPercentage,
  };
}

/**
 * Calculates comprehensive prescription savings summary across comparable items.
 * Excludes items not found in the database and only compares same-strength, same-form equivalents.
 */
export function calculatePrescriptionSavings(
  prescription: PrescriptionRecord,
  overrideDurationDays?: number
): PrescriptionSavingsSummary {
  let totalPrescribedCost = 0;
  let totalOptimalGenericCost = 0;
  let comparedCount = 0;

  const itemsComparison = (prescription.parsedItems || []).map((item) => {
    const dailyDoseUnits = parseDailyDoseCount(item.dosageSchedule);
    const durationDays = overrideDurationDays || parseDurationDays(item.duration);
    const totalUnits = dailyDoseUnits * durationDays;

    const comparison = getAlternativeComparison(
      item.matchedGeneric,
      item.matchedBrand,
      item.strength,
      item.form,
      false
    );

    if (!comparison) {
      return {
        item,
        prescribedBrand: undefined,
        optimalAlternative: undefined,
        dailyDoseUnits,
        durationDays,
        totalUnits,
        originalCost: 0,
        alternativeCost: 0,
        itemSavingsBDT: 0,
      };
    }

    comparedCount += 1;
    const { prescribedBrand, lowestPriceBrand } = comparison;
    const unitPricePrescribed = prescribedBrand.unitPrice;
    // Never let optimal alternative cost exceed prescribed brand
    const effectiveAlt =
      lowestPriceBrand.unitPrice <= unitPricePrescribed ? lowestPriceBrand : prescribedBrand;
    const unitPriceAlternative = effectiveAlt.unitPrice;

    const originalCost = Math.round(unitPricePrescribed * totalUnits * 100) / 100;
    const alternativeCost = Math.round(unitPriceAlternative * totalUnits * 100) / 100;
    const itemSavingsBDT = Math.max(0, Math.round((originalCost - alternativeCost) * 100) / 100);

    totalPrescribedCost += originalCost;
    totalOptimalGenericCost += alternativeCost;

    return {
      item,
      prescribedBrand,
      optimalAlternative: effectiveAlt,
      dailyDoseUnits,
      durationDays,
      totalUnits,
      originalCost,
      alternativeCost,
      itemSavingsBDT,
    };
  });

  const totalSavingsBDT = Math.max(
    0,
    Math.round((totalPrescribedCost - totalOptimalGenericCost) * 100) / 100
  );
  const savingsPercentage =
    totalPrescribedCost > 0
      ? Math.round((totalSavingsBDT / totalPrescribedCost) * 1000) / 10
      : 0;

  return {
    prescriptionId: prescription.id,
    totalPrescribedCost: Math.round(totalPrescribedCost * 100) / 100,
    totalOptimalGenericCost: Math.round(totalOptimalGenericCost * 100) / 100,
    totalSavingsBDT,
    savingsPercentage,
    itemCount: prescription.parsedItems.length,
    comparedCount,
    itemsComparison,
  };
}
