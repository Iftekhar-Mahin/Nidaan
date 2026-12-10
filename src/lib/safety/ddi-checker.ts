import { ParsedMedicineItem } from '../types';

export type SafetySeverity = 'MAJOR' | 'MODERATE';
export type SafetyCategory = 'DDI' | 'DUPLICATE_INGREDIENT' | 'DUPLICATE_CLASS';

export interface SafetyAlert {
  id: string;
  severity: SafetySeverity;
  category: SafetyCategory;
  drugA: string;
  drugB: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  guidanceEn: string;
  guidanceBn: string;
}

interface DdiRule {
  id: string;
  groupA: string[];
  groupB: string[];
  severity: SafetySeverity;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  guidanceEn: string;
  guidanceBn: string;
}

const THERAPEUTIC_CLASSES: {
  id: string;
  nameEn: string;
  nameBn: string;
  members: string[];
}[] = [
  {
    id: 'ppi',
    nameEn: 'Proton Pump Inhibitor (Gastric Acid Reducer)',
    nameBn: 'গ্যাস্ট্রিকের ওষুধ (পিপিআই)',
    members: ['omeprazole', 'esomeprazole', 'pantoprazole', 'rabeprazole', 'lansoprazole', 'dexlansoprazole'],
  },
  {
    id: 'nsaid',
    nameEn: 'NSAID (Pain / Anti-inflammatory)',
    nameBn: 'ব্যথানাশক ওষুধ (NSAID)',
    members: ['naproxen', 'ketorolac', 'diclofenac', 'ibuprofen', 'aceclofenac', 'etoricoxib', 'indomethacin'],
  },
  {
    id: 'arb_acei',
    nameEn: 'Blood Pressure Medicine (ARB / ACE Inhibitor)',
    nameBn: 'উচ্চ রক্তচাপের ওষুধ (ARB/ACEi)',
    members: ['losartan', 'olmesartan', 'telmisartan', 'valsartan', 'ramipril', 'enalapril', 'lisinopril'],
  },
];

const DDI_RULES: DdiRule[] = [
  {
    id: 'nsaid-antiplatelet',
    groupA: ['naproxen', 'ketorolac', 'diclofenac', 'ibuprofen', 'aceclofenac', 'etoricoxib'],
    groupB: ['clopidogrel', 'aspirin', 'warfarin', 'rivaroxaban', 'apixaban'],
    severity: 'MAJOR',
    titleEn: 'Increased Bleeding Risk',
    titleBn: 'রক্তপাতের ঝুঁকি বৃদ্ধি',
    descriptionEn: 'Taking an NSAID painkiller together with a blood thinner increases the risk of stomach bleeding.',
    descriptionBn: 'রক্ত পাতলা করার ওষুধের সাথে ব্যথানাশক (NSAID) একসাথে খেলে পাকস্থলীতে রক্তপাতের ঝুঁকি বাড়ে।',
    guidanceEn: 'Consult your doctor or pharmacist before taking both; ask if stomach protection or an alternative is needed.',
    guidanceBn: 'দুটি ওষুধ একসাথে খাওয়ার আগে চিকিৎসক বা ফার্মাসিস্টের পরামর্শ নিন।',
  },
  {
    id: 'ppi-clopidogrel',
    groupA: ['omeprazole', 'esomeprazole'],
    groupB: ['clopidogrel'],
    severity: 'MAJOR',
    titleEn: 'Reduced Blood-Thinner Effectiveness',
    titleBn: 'রক্ত পাতলা করার ওষুধের কার্যকারিতা কমতে পারে',
    descriptionEn: 'Omeprazole and esomeprazole can reduce how well clopidogrel prevents blood clots.',
    descriptionBn: 'ওমিপ্রাজল বা ইসোমিপ্রাজল ক্লোপিডোগ্রেলের কার্যকারিতা কমিয়ে দিতে পারে।',
    guidanceEn: 'Ask your physician or pharmacist whether a different gastric medicine (such as pantoprazole) is preferred.',
    guidanceBn: 'বিকল্প গ্যাস্ট্রিকের ওষুধ প্রয়োজন কি না তা চিকিৎসক বা ফার্মাসিস্টকে জিজ্ঞাসা করুন।',
  },
  {
    id: 'sulfonylurea-fluoroquinolone',
    groupA: ['gliclazide', 'glimepiride', 'glibenclamide'],
    groupB: ['ciprofloxacin', 'levofloxacin', 'moxifloxacin'],
    severity: 'MAJOR',
    titleEn: 'Blood Sugar Fluctuation Risk',
    titleBn: 'রক্তে শর্করা কমে যাওয়ার ঝুঁকি',
    descriptionEn: 'Combining this antibiotic with a sulfonylurea diabetes medicine can cause sudden low blood sugar.',
    descriptionBn: 'এই অ্যান্টিবায়োটিক ও ডায়াবেটিসের ওষুধ একসাথে খেলে রক্তের সুগার হঠাৎ কমে যেতে পারে।',
    guidanceEn: 'Monitor blood glucose closely and consult your doctor if you feel dizzy, shaky, or sweaty.',
    guidanceBn: 'নিয়মিত সুগার পরীক্ষা করুন এবং মাথা ঘোরা বা ঘাম হলে দ্রুত চিকিৎসকের পরামর্শ নিন।',
  },
  {
    id: 'qt-prolongation',
    groupA: ['azithromycin', 'ciprofloxacin', 'levofloxacin', 'moxifloxacin', 'clarithromycin'],
    groupB: ['domperidone', 'ondansetron'],
    severity: 'MAJOR',
    titleEn: 'Heart Rhythm (QT) Precaution',
    titleBn: 'হৃদস্পন্দন সংক্রান্ত সতর্কতা',
    descriptionEn: 'Taking these medicines together may rarely affect heart rhythm in sensitive patients.',
    descriptionBn: 'এই দুটি ওষুধ একসাথে সেবনে কিছু রোগীর হৃদস্পন্দনে প্রভাব পড়তে পারে।',
    guidanceEn: 'Confirm with your doctor or pharmacist, especially if you have a heart condition.',
    guidanceBn: 'হৃদরোগের ইতিহাস থাকলে অবশ্যই চিকিৎসক বা ফার্মাসিস্টের সাথে যাচাই করুন।',
  },
  {
    id: 'nsaid-bp',
    groupA: ['naproxen', 'ketorolac', 'diclofenac', 'ibuprofen', 'aceclofenac', 'etoricoxib'],
    groupB: ['losartan', 'olmesartan', 'telmisartan', 'valsartan', 'ramipril', 'enalapril', 'amlodipine'],
    severity: 'MODERATE',
    titleEn: 'Reduced Blood Pressure Control',
    titleBn: 'রক্তচাপ নিয়ন্ত্রণে প্রভাব পড়তে পারে',
    descriptionEn: 'NSAID painkillers can blunt the effect of blood pressure medicines and add strain on the kidneys.',
    descriptionBn: 'ব্যথানাশক ওষুধ রক্তচাপের ওষুধের কার্যকারিতা কমাতে পারে এবং কিডনির ওপর চাপ ফেলতে পারে।',
    guidanceEn: 'Use the painkiller for the shortest prescribed duration and stay hydrated.',
    guidanceBn: 'শুধুমাত্র নির্ধারিত স্বল্প সময়ের জন্য ব্যথানাশক ব্যবহার করুন এবং পর্যাপ্ত পানি পান করুন।',
  },
  {
    id: 'steroid-nsaid',
    groupA: ['prednisolone', 'dexamethasone', 'deflazacort', 'methylprednisolone'],
    groupB: ['naproxen', 'ketorolac', 'diclofenac', 'ibuprofen', 'aceclofenac'],
    severity: 'MODERATE',
    titleEn: 'Stomach Irritation / Ulcer Risk',
    titleBn: 'পাকস্থলীতে জ্বালাপোড়া বা আলসারের ঝুঁকি',
    descriptionEn: 'Combining steroids and NSAID painkillers increases stomach irritation and ulcer risk.',
    descriptionBn: 'স্টেরয়েড ও ব্যথানাশক একসাথে খেলে পাকস্থলীতে গ্যাস্ট্রিক বা আলসারের ঝুঁকি বাড়ে।',
    guidanceEn: 'Take after food and confirm with your pharmacist whether stomach protection is included.',
    guidanceBn: 'ভরা পেটে সেবন করুন এবং গ্যাস্ট্রিকের সুরক্ষা ওষুধ আছে কি না যাচাই করুন।',
  },
  {
    id: 'antibiotic-minerals',
    groupA: ['ciprofloxacin', 'levofloxacin', 'azithromycin', 'doxycycline'],
    groupB: ['calcium', 'iron', 'zinc', 'magnesium', 'aluminium'],
    severity: 'MODERATE',
    titleEn: 'Reduced Antibiotic Absorption',
    titleBn: 'অ্যান্টিবায়োটিক শোষণে বাধা',
    descriptionEn: 'Calcium, iron, zinc, or antacids can block full absorption of this antibiotic if taken at the same time.',
    descriptionBn: 'ক্যালসিয়াম, আয়রন, জিংক বা এন্টাসিড একসাথে খেলে অ্যান্টিবায়োটিকের কার্যকারিতা কমে যায়।',
    guidanceEn: 'Space the antibiotic and mineral/antacid doses at least 2 hours apart.',
    guidanceBn: 'অ্যান্টিবায়োটিক এবং ক্যালসিয়াম/আয়রন/এন্টাসিডের মাঝে কমপক্ষে ২ ঘণ্টার বিরতি রাখুন।',
  },
];

const splitActiveIngredients = (genericName: string): string[] => {
  return genericName
    .toLowerCase()
    .split(/[+/&,]/)
    .map((part) =>
      part
        .replace(/\b(hydrochloride|sodium|hemifumarate|maleate|besylate|potassium|trihydrate|dihydrate)\b/g, '')
        .trim()
    )
    .filter((p) => p.length >= 3);
};

const matchesAnyKeyword = (ingredients: string[], keywords: string[]): boolean =>
  ingredients.some((ing) => keywords.some((kw) => ing.includes(kw)));

/**
 * Deterministic, rule-based Drug-Drug Interaction (DDI) & Duplicate Therapy checker.
 * Zero LLM calls: every alert comes from curated pharmacological rules.
 */
export function checkPrescriptionSafety(items: ParsedMedicineItem[]): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const seenKeys = new Set<string>();

  const parsedItems = items.map((item) => ({
    item,
    ingredients: splitActiveIngredients(item.matchedGeneric || ''),
  }));

  for (let i = 0; i < parsedItems.length; i++) {
    for (let j = i + 1; j < parsedItems.length; j++) {
      const a = parsedItems[i];
      const b = parsedItems[j];

      if (a.ingredients.length === 0 || b.ingredients.length === 0) continue;

      // 1. Check Duplicate Active Ingredients
      const shared = a.ingredients.filter((ingA) =>
        b.ingredients.some((ingB) => ingA === ingB || (ingA.length >= 5 && ingB.includes(ingA)))
      );
      if (shared.length > 0) {
        const key = `dup-ing-${[a.item.matchedBrand, b.item.matchedBrand].sort().join('|')}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          alerts.push({
            id: key,
            severity: 'MAJOR',
            category: 'DUPLICATE_INGREDIENT',
            drugA: a.item.matchedBrand,
            drugB: b.item.matchedBrand,
            titleEn: 'Duplicate Active Ingredient',
            titleBn: 'একই উপাদানের দ্বৈত ওষুধ',
            descriptionEn: `${a.item.matchedBrand} and ${b.item.matchedBrand} both contain ${shared[0]}. Taking both may cause an accidental overdose.`,
            descriptionBn: `${a.item.matchedBrand} এবং ${b.item.matchedBrand} উভয়েই ${shared[0]} রয়েছে। একসাথে খেলে মাত্রাতিরিক্ত ডোজ হতে পারে।`,
            guidanceEn: 'Verify with your doctor or pharmacist before taking both brands together.',
            guidanceBn: 'দুটি ব্র্যান্ড একসাথে খাওয়ার আগে অবশ্যই চিকিৎসক বা ফার্মাসিস্টের সাথে যাচাই করুন।',
          });
        }
      }

      // 2. Check Curated DDI Rules
      for (const rule of DDI_RULES) {
        const matchAB =
          matchesAnyKeyword(a.ingredients, rule.groupA) &&
          matchesAnyKeyword(b.ingredients, rule.groupB);
        const matchBA =
          matchesAnyKeyword(b.ingredients, rule.groupA) &&
          matchesAnyKeyword(a.ingredients, rule.groupB);

        if (matchAB || matchBA) {
          const key = `${rule.id}-${[a.item.matchedBrand, b.item.matchedBrand].sort().join('|')}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            alerts.push({
              id: key,
              severity: rule.severity,
              category: 'DDI',
              drugA: a.item.matchedBrand,
              drugB: b.item.matchedBrand,
              titleEn: rule.titleEn,
              titleBn: rule.titleBn,
              descriptionEn: rule.descriptionEn,
              descriptionBn: rule.descriptionBn,
              guidanceEn: rule.guidanceEn,
              guidanceBn: rule.guidanceBn,
            });
          }
        }
      }

      // 3. Check Duplicate Therapeutic Class (only if not already flagged as duplicate ingredient)
      if (shared.length === 0) {
        for (const cls of THERAPEUTIC_CLASSES) {
          if (
            matchesAnyKeyword(a.ingredients, cls.members) &&
            matchesAnyKeyword(b.ingredients, cls.members)
          ) {
            const key = `dup-cls-${cls.id}-${[a.item.matchedBrand, b.item.matchedBrand].sort().join('|')}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              alerts.push({
                id: key,
                severity: 'MODERATE',
                category: 'DUPLICATE_CLASS',
                drugA: a.item.matchedBrand,
                drugB: b.item.matchedBrand,
                titleEn: `Duplicate ${cls.nameEn}`,
                titleBn: `একই শ্রেণির একাধিক ওষুধ (${cls.nameBn})`,
                descriptionEn: `${a.item.matchedBrand} and ${b.item.matchedBrand} belong to the same therapeutic class.`,
                descriptionBn: `${a.item.matchedBrand} এবং ${b.item.matchedBrand} একই শ্রেণির ওষুধ।`,
                guidanceEn: 'Confirm with your pharmacist that both are intended.',
                guidanceBn: 'দুটিই প্রয়োজন কি না তা ফার্মাসিস্ট বা চিকিৎসকের সাথে নিশ্চিত করুন।',
              });
            }
          }
        }
      }
    }
  }

  // Sort MAJOR alerts first
  return alerts.sort((x, y) => (x.severity === y.severity ? 0 : x.severity === 'MAJOR' ? -1 : 1));
}
