import { ParsedMedicineItem } from './types';

export type TimeSlotKey = 'morning' | 'noon' | 'night' | 'bedtime' | 'asNeeded';

export type MealTiming = 'before_meal' | 'after_meal' | 'empty_stomach' | 'bedtime' | 'anytime';

export interface ParsedRegimen {
  slots: {
    morning: number;
    noon: number;
    night: number;
    bedtime: number;
  };
  isAsNeeded: boolean;
  mealTiming: MealTiming;
  plainTextEn: string;
  plainTextBn: string;
}

const toBanglaDigits = (val: string | number): string => {
  const map: Record<string, string> = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return String(val).replace(/\d/g, (d) => map[d] || d);
};

const parseDoseToken = (tok: string): number => {
  const clean = tok.trim();
  if (clean === '1/2' || clean === '½') return 0.5;
  const n = parseFloat(clean);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function detectMealTiming(instructions?: string, schedule?: string): MealTiming {
  const text = `${instructions || ''} ${schedule || ''}`.toLowerCase();
  if (/\b(empty\s*stomach|খালি\s*পেটে)\b/.test(text)) return 'empty_stomach';
  if (/\b(a\/c|ac|before\s*meal|before\s*food|খাবার\s*আগে|খাওয়ার\s*আগে)\b/.test(text)) {
    return 'before_meal';
  }
  if (/\b(p\/c|pc|after\s*meal|after\s*food|with\s*food|খাবার\s*পর|খাওয়ার\s*পর)\b/.test(text)) {
    return 'after_meal';
  }
  if (/\b(bedtime|hs|at\s*night|ঘুমানোর\s*আগে)\b/.test(text)) {
    return 'bedtime';
  }
  return 'anytime';
}

export function getMealTimingLabel(timing: MealTiming, language: 'en' | 'bn'): string {
  const labels: Record<MealTiming, { en: string; bn: string }> = {
    before_meal: { en: 'Before meal', bn: 'খাবারের আগে' },
    after_meal: { en: 'After meal', bn: 'খাবারের পর' },
    empty_stomach: { en: 'Empty stomach', bn: 'খালি পেটে' },
    bedtime: { en: 'At bedtime', bn: 'ঘুমানোর আগে' },
    anytime: { en: 'With or without food', bn: 'যেকোনো সময়' },
  };
  return labels[timing][language];
}

const formLabelBn = (form?: string): string => {
  const f = (form || 'Tablet').toLowerCase();
  if (f.includes('cap')) return 'ক্যাপসুল';
  if (f.includes('syr')) return 'সিরাপ';
  if (f.includes('inj')) return 'ইনজেকশন';
  if (f.includes('drop')) return 'ড্রপ';
  if (f.includes('oint') || f.includes('cream')) return 'মলম';
  return 'ট্যাবলেট';
};

/**
 * Parses cryptic prescription shorthand (e.g. "1-0-1", "1+0+1", "BD", "SOS", "a/c")
 * into structured time-of-day slots and plain-language English & Bengali instructions.
 */
export function parseMedicationRegimen(item: ParsedMedicineItem): ParsedRegimen {
  const rawSched = (item.dosageSchedule || '').trim();
  const schedLower = rawSched.toLowerCase();
  const mealTiming = detectMealTiming(item.instructions, item.dosageSchedule);

  const slots = { morning: 0, noon: 0, night: 0, bedtime: 0 };
  let isAsNeeded = false;

  if (/\b(sos|prn|as\s*needed|প্রয়োজনে)\b/.test(schedLower)) {
    isAsNeeded = true;
  } else if (/^[\d.\s/½+-]+$/.test(rawSched) && /[-+]/.test(rawSched)) {
    const parts = rawSched.split(/[-+–]/).map(parseDoseToken);
    if (parts.length === 3) {
      slots.morning = parts[0];
      slots.noon = parts[1];
      slots.night = parts[2];
    } else if (parts.length === 4) {
      slots.morning = parts[0];
      slots.noon = parts[1];
      slots.night = parts[2];
      slots.bedtime = parts[3];
    } else if (parts.length === 2) {
      slots.morning = parts[0];
      slots.night = parts[1];
    } else if (parts.length === 1) {
      slots.morning = parts[0];
    }
  } else if (/\b(od|once\s*daily)\b/.test(schedLower)) {
    if (mealTiming === 'bedtime') {
      slots.bedtime = 1;
    } else {
      slots.morning = 1;
    }
  } else if (/\b(bd|bid|twice)\b/.test(schedLower)) {
    slots.morning = 1;
    slots.night = 1;
  } else if (/\b(tds|tid|thrice)\b/.test(schedLower)) {
    slots.morning = 1;
    slots.noon = 1;
    slots.night = 1;
  } else if (/\b(qds|qid)\b/.test(schedLower)) {
    slots.morning = 1;
    slots.noon = 1;
    slots.night = 1;
    slots.bedtime = 1;
  } else if (/\b(hs|bedtime)\b/.test(schedLower)) {
    slots.bedtime = 1;
  } else {
    // Safe fallback for unrecognized format
    slots.morning = 1;
    slots.night = 1;
  }

  // If 0-0-1 and bedtime instruction, move night slot to bedtime for clarity
  if (slots.morning === 0 && slots.noon === 0 && slots.night > 0 && mealTiming === 'bedtime') {
    slots.bedtime = slots.night;
    slots.night = 0;
  }

  const formEn = (item.form || 'tablet').toLowerCase();
  const formBn = formLabelBn(item.form);
  const mealEn = mealTiming === 'anytime' ? '' : `, ${getMealTimingLabel(mealTiming, 'en').toLowerCase()}`;
  const mealBn = mealTiming === 'anytime' ? '' : ` (${getMealTimingLabel(mealTiming, 'bn')})`;
  const durEn = item.duration ? ` for ${item.duration}` : '';
  const durBn = item.duration ? `, ${toBanglaDigits(item.duration)} ধরে` : '';

  let plainTextEn: string;
  let plainTextBn: string;

  if (isAsNeeded) {
    plainTextEn = `Take ${item.matchedBrand} (${item.strength || formEn}) only as needed${mealEn}${durEn}.`;
    plainTextBn = `${item.matchedBrand} ${formBn} শুধুমাত্র প্রয়োজনে${mealBn}${durBn} সেবন করুন।`;
  } else {
    const enParts: string[] = [];
    const bnParts: string[] = [];
    if (slots.morning > 0) {
      enParts.push(`${slots.morning} in the morning`);
      bnParts.push(`সকালে ${toBanglaDigits(slots.morning)}টি`);
    }
    if (slots.noon > 0) {
      enParts.push(`${slots.noon} at noon`);
      bnParts.push(`দুপুরে ${toBanglaDigits(slots.noon)}টি`);
    }
    if (slots.night > 0) {
      enParts.push(`${slots.night} at night`);
      bnParts.push(`রাতে ${toBanglaDigits(slots.night)}টি`);
    }
    if (slots.bedtime > 0) {
      enParts.push(`${slots.bedtime} at bedtime`);
      bnParts.push(`ঘুমানোর আগে ${toBanglaDigits(slots.bedtime)}টি`);
    }

    const scheduleEn = enParts.join(', ').replace(/, ([^,]*)$/, ' and $1');
    const scheduleBn = bnParts.join(', ').replace(/, ([^,]*)$/, ' এবং $1');

    plainTextEn = `Take ${item.matchedBrand} (${item.strength || formEn}): ${scheduleEn}${mealEn}${durEn}.`;
    plainTextBn = `${item.matchedBrand} ${formBn} ${scheduleBn} করে${mealBn}${durBn} খাবেন।`;
  }

  return {
    slots,
    isAsNeeded,
    mealTiming,
    plainTextEn,
    plainTextBn,
  };
}
