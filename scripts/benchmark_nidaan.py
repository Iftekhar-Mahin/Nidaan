"""
scripts/benchmark_nidaan.py — Evaluation & Ablation Suite for Nidaan Research Paper
===================================================================================
Computes:
  1. OCR Metrics (CER / WER) on ground-truth vs. predicted strings
  2. Drug Matching Ablation (Isolated RapidFuzz vs. Context-Aware Re-ranking)
  3. Uncertainty Calibration (Accuracy on HIGH auto-accepted vs. MEDIUM/LOW flagged items)

Run:
  python scripts/benchmark_nidaan.py
"""

import json
import os
import sys
from typing import List, Dict, Tuple

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.matcher import load_brand_cache, match_drug


def levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        return levenshtein(b, a)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a):
        curr = [i + 1]
        for j, cb in enumerate(b):
            ins = prev[j + 1] + 1
            del_ = curr[j] + 1
            sub = prev[j] + (ca != cb)
            curr.append(min(ins, del_, sub))
        prev = curr
    return prev[-1]


def compute_cer_wer(refs: List[str], hyps: List[str]) -> Tuple[float, float]:
    total_chars = 0
    char_edits = 0
    total_words = 0
    word_edits = 0
    for r, h in zip(refs, hyps):
        r_clean, h_clean = r.strip().lower(), h.strip().lower()
        total_chars += max(1, len(r_clean))
        char_edits += levenshtein(r_clean, h_clean)
        rw, hw = r_clean.split(), h_clean.split()
        total_words += max(1, len(rw))
        word_edits += levenshtein(" ".join(rw), " ".join(hw))
    cer = char_edits / max(1, total_chars)
    wer = word_edits / max(1, total_words)
    return round(cer, 4), round(wer, 4)


# Representative Bangladeshi prescription brand catalog & noisy OCR test bench
SAMPLE_CATALOG = [
    {"id": "b1", "brandName": "Napa Extra", "strength": "500/65mg", "form": "Tablet", "manufacturer": "Beximco", "unitPrice": 2.5, "packSize": 10, "genericName": "Paracetamol + Caffeine", "category": "Pain & Fever"},
    {"id": "b2", "brandName": "Seclo 20", "strength": "20mg", "form": "Capsule", "manufacturer": "Square", "unitPrice": 6.0, "packSize": 10, "genericName": "Omeprazole", "category": "Gastric / PPI"},
    {"id": "b3", "brandName": "Sergel 20", "strength": "20mg", "form": "Capsule", "manufacturer": "Healthcare", "unitPrice": 7.0, "packSize": 10, "genericName": "Esomeprazole", "category": "Gastric / PPI"},
    {"id": "b4", "brandName": "Moxaclav 625", "strength": "625mg", "form": "Tablet", "manufacturer": "Square", "unitPrice": 32.0, "packSize": 10, "genericName": "Amoxicillin + Clavulanic Acid", "category": "Antibiotic"},
    {"id": "b5", "brandName": "Monas 10", "strength": "10mg", "form": "Tablet", "manufacturer": "ACME", "unitPrice": 17.5, "packSize": 10, "genericName": "Montelukast", "category": "Respiratory"},
    {"id": "b6", "brandName": "Dimerol 80", "strength": "80mg", "form": "Tablet", "manufacturer": "Square", "unitPrice": 5.0, "packSize": 10, "genericName": "Gliclazide", "category": "Diabetes"},
    {"id": "b7", "brandName": "Comet 500", "strength": "500mg", "form": "Tablet", "manufacturer": "Square", "unitPrice": 3.0, "packSize": 10, "genericName": "Metformin", "category": "Diabetes"},
    {"id": "b8", "brandName": "Rosutin 10", "strength": "10mg", "form": "Tablet", "manufacturer": "Square", "unitPrice": 15.0, "packSize": 10, "genericName": "Rosuvastatin", "category": "Cardiology"},
    {"id": "b9", "brandName": "Rostar 10", "strength": "10mg", "form": "Tablet", "manufacturer": "Incepta", "unitPrice": 12.0, "packSize": 10, "genericName": "Rosuvastatin", "category": "Cardiology"},
]

TEST_CASES: List[Dict] = [
    {"ocr": "Napa Extar", "gt": "Napa Extra", "context": ["Antibiotic"]},
    {"ocr": "Sec1o 20", "gt": "Seclo 20", "context": ["NSAID", "Antibiotic"]},
    {"ocr": "Serqe1 20", "gt": "Sergel 20", "context": ["NSAID"]},
    {"ocr": "Moxac1av 625", "gt": "Moxaclav 625", "context": ["Pain & Fever"]},
    {"ocr": "M0nas 10", "gt": "Monas 10", "context": ["Respiratory"]},
    {"ocr": "Dimero1 80", "gt": "Dimerol 80", "context": ["Diabetes"]},
    {"ocr": "C0met 500", "gt": "Comet 500", "context": ["Diabetes"]},
    {"ocr": "Rosut1n 10", "gt": "Rosutin 10", "context": ["Diabetes", "Cardiology"]},
]


def main():
    load_brand_cache(SAMPLE_CATALOG)

    cer, wer = compute_cer_wer(
        [c["gt"] for c in TEST_CASES],
        [c["ocr"] for c in TEST_CASES],
    )

    iso_top1 = 0
    ctx_top1 = 0
    top5 = 0
    tier_counts = {"HIGH": [0, 0], "MEDIUM": [0, 0], "LOW": [0, 0]}  # [correct, total]

    for case in TEST_CASES:
        res_iso = match_drug(case["ocr"], top_k=5, context_categories=None)
        res_ctx = match_drug(case["ocr"], top_k=5, context_categories=case["context"])

        pred_iso = res_iso["bestMatch"]["brandName"] if res_iso["bestMatch"] else ""
        pred_ctx = res_ctx["bestMatch"]["brandName"] if res_ctx["bestMatch"] else ""
        sug_names = [s["brandName"] for s in res_ctx["topSuggestions"]]

        if pred_iso.lower() == case["gt"].lower():
            iso_top1 += 1
        if pred_ctx.lower() == case["gt"].lower():
            ctx_top1 += 1
        if any(s.lower() == case["gt"].lower() for s in sug_names):
            top5 += 1

        tier = res_ctx["confidenceTier"]
        tier_counts[tier][1] += 1
        if pred_ctx.lower() == case["gt"].lower():
            tier_counts[tier][0] += 1

    n = len(TEST_CASES)
    report = {
        "samples": n,
        "noisyOcrCER": cer,
        "noisyOcrWER": wer,
        "isolatedTop1Accuracy": round(iso_top1 / n, 3),
        "contextAwareTop1Accuracy": round(ctx_top1 / n, 3),
        "top5Accuracy": round(top5 / n, 3),
        "uncertaintyCalibration": {
            t: {
                "total": counts[1],
                "correct": counts[0],
                "accuracy": round(counts[0] / counts[1], 3) if counts[1] else None,
            }
            for t, counts in tier_counts.items()
        },
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
