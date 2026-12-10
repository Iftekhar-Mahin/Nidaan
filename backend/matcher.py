"""
app/matcher.py — RapidFuzz weighted drug name matching + pg_trgm fallback
"""
from rapidfuzz import fuzz, process

try:
    from backend.db import search_brands_trgm
except Exception:
    def search_brands_trgm(query: str, limit: int = 5) -> list[dict]:
        return []

# In-memory brand cache populated at startup from PostgreSQL
_brand_cache: list[dict] = []

# Co-prescription therapeutic affinity groups for context-aware re-ranking
CONTEXT_AFFINITY: dict[str, set[str]] = {
    "diabetes": {"diabetes", "endocrine", "cardiology", "cardiovascular", "hypertension", "lipid", "statin"},
    "cardiology": {"cardiology", "cardiovascular", "hypertension", "lipid", "statin", "diabetes"},
    "gastric": {"gastric", "ppi", "gastro", "nsaid", "pain", "antibiotic", "antimicrobial"},
    "nsaid": {"nsaid", "pain", "gastric", "ppi", "muscle"},
    "antibiotic": {"antibiotic", "antimicrobial", "gastric", "ppi", "respiratory", "fever"},
    "respiratory": {"respiratory", "allergy", "asthma", "antibiotic"},
}


def _category_matches_context(candidate_cat: str, context_categories: list[str]) -> bool:
    if not candidate_cat or not context_categories:
        return False
    cand = candidate_cat.lower()
    for ctx in context_categories:
        ctx_l = ctx.lower().strip()
        if not ctx_l:
            continue
        if ctx_l in cand or cand in ctx_l:
            return True
        for group_key, related in CONTEXT_AFFINITY.items():
            if group_key in ctx_l and any(r in cand for r in related):
                return True
    return False


def load_brand_cache(brands: list[dict]) -> None:
    """Call at app startup after DB loads."""
    global _brand_cache
    _brand_cache = brands


def match_drug(
    query: str,
    top_k: int = 5,
    context_categories: list[str] | None = None,
) -> dict:
    """
    Two-stage matching with optional clinical context re-ranking:
      Stage 1: RapidFuzz WRatio against in-memory brand cache (fast, ~0ms)
      Stage 2: pg_trgm similarity query against PostgreSQL (fallback for short/partial names)
      Stage 3: Co-prescription therapeutic-category boost (+0.05) for tie-breaking

    Returns:
        {
          bestMatch: {...} | None,
          confidence: float,
          scoreMargin: float,
          confidenceTier: 'HIGH' | 'MEDIUM' | 'LOW',
          needsPharmacistReview: bool,
          contextBoostApplied: bool,
          topSuggestions: [...]
        }
    """
    if not query or len(query.strip()) < 2:
        return {
            "bestMatch": None,
            "confidence": 0.0,
            "scoreMargin": 0.0,
            "confidenceTier": "LOW",
            "needsPharmacistReview": True,
            "contextBoostApplied": False,
            "topSuggestions": [],
        }

    q = query.strip()

    # ── Stage 1: RapidFuzz in-memory (primary) ──────────────────────────
    rapidfuzz_results = []
    if _brand_cache:
        choices = {b["brandName"]: b for b in _brand_cache}
        matches = process.extract(
            q,
            choices.keys(),
            scorer=fuzz.WRatio,
            limit=top_k,
            score_cutoff=40,
        )
        rapidfuzz_results = [
            {**choices[name], "score": round(score / 100, 3), "source": "rapidfuzz"}
            for name, score, _ in matches
        ]

    # ── Stage 2: pg_trgm fallback for very short queries or low RF scores ──
    top_rf_score = rapidfuzz_results[0]["score"] if rapidfuzz_results else 0.0
    trgm_results = []
    if top_rf_score < 0.65 or len(q) <= 4:
        trgm_rows = search_brands_trgm(q, limit=top_k)
        trgm_results = [
            {**r, "score": r.pop("similarity"), "source": "pg_trgm"}
            for r in trgm_rows
        ]

    # ── Merge & deduplicate by brandName ─────────────────────────────────
    seen = set()
    merged = []
    for r in rapidfuzz_results + trgm_results:
        key = r["brandName"]
        if key not in seen:
            seen.add(key)
            merged.append(r)

    # ── Stage 3: Co-prescription context re-ranking ─────────────────────
    context_boost_applied = False
    if context_categories:
        for item in merged:
            cat = item.get("category", "")
            if _category_matches_context(cat, context_categories):
                item["baseScore"] = item["score"]
                item["score"] = round(min(1.0, item["score"] + 0.05), 3)
                item["contextBoost"] = True
                context_boost_applied = True

    # Sort by score descending
    merged.sort(key=lambda x: x["score"], reverse=True)
    merged = merged[:top_k]

    best = merged[0] if merged and merged[0]["score"] >= 0.45 else None
    confidence = merged[0]["score"] if merged else 0.0
    second_score = merged[1]["score"] if len(merged) > 1 else 0.0
    score_margin = round(max(0.0, confidence - second_score), 3)

    if confidence >= 0.85 and (len(merged) == 1 or score_margin >= 0.08):
        confidence_tier = "HIGH"
        needs_review = False
    elif confidence >= 0.60 and score_margin >= 0.04:
        confidence_tier = "MEDIUM"
        needs_review = False
    else:
        confidence_tier = "LOW"
        needs_review = True

    return {
        "bestMatch": best,
        "confidence": round(confidence, 3),
        "scoreMargin": score_margin,
        "confidenceTier": confidence_tier,
        "needsPharmacistReview": needs_review,
        "contextBoostApplied": context_boost_applied,
        "topSuggestions": merged,
    }
