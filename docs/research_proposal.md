# Research Paper Proposal

**Author:** MD. Iftekhar Mahin  
**ID:** UG02-64-24-011  

**Working Title:** *Nidaan: A Human-Centered, Uncertainty-Aware Prescription Comprehension and Medication Safety System for Low-Resource Healthcare*

**Target Track:** Healthcare / Human-Computer Interaction (HCI) with Applied AI/ML (~70% Healthcare & HCI, ~30% AI/ML)  
**Target Venues (Examples):** *JMIR*, *JAMIA*, *ACM COMPASS*, *ICTD*, *CHI* (Health/Accessibility), or *IEEE JBHI*

---

## 1. Problem Statement & Motivation

In Bangladesh and many developing healthcare systems, handwritten paper prescriptions remain the primary medium between physicians and patients. This creates three interconnected public health problems:

1. **Medication Comprehension & Adherence Errors:** Cryptic medical shorthand (e.g., `1-0-1`, `a/c`, `p/c`, `SOS`) and illegible handwriting frequently cause patients—especially elderly or low-literacy individuals—to misunderstand dosing schedules, leading to under-dosing, overdosing, or premature discontinuation.
2. **Undetected Medication Safety Risks:** Without electronic health records or centralized pharmacy checks, drug-drug interactions (DDIs), duplicate therapies (e.g., two brands of the same generic prescribed concurrently), and dosage anomalies often go unnoticed.
3. **Financial Burden from Branded Prescribing:** Physicians routinely prescribe specific commercial brand names. Patients often lack transparent, trustworthy information about bioequivalent, lower-cost generic alternatives available in the local market.

While Optical Character Recognition (OCR) alone can transcribe text, **raw OCR output is not a complete healthcare solution**: transcription errors can create dangerous false reassurance, and plain text still fails low-literacy patients.

---

## 2. Current Baseline (Existing Prototype: *Nidaan*)

An initial full-stack prototype (**Nidaan**) has already been developed as the technical foundation for this research:

- **OCR & Drug Matching Backend (FastAPI / Python):**
  - OpenCV image preprocessing pipeline (grayscale, resizing, deskewing, adaptive binarization, morphological denoising).
  - Line segmentation via optional YOLOv8 layout detection with EasyOCR fallback, followed by a fine-tuned **TrOCR** model trained on Bangladeshi handwritten prescriptions (`RxHandBD` dataset).
  - Two-stage fuzzy drug-name matching using **RapidFuzz** (in-memory brand cache) and PostgreSQL `pg_trgm` trigram similarity, plus a **Gemini Vision** API fallback.
- **Web Application & Database (Next.js / Prisma / PostgreSQL):**
  - Prescription upload/camera capture, side-by-side review & editing UI, generic medicine price comparison matrix (BDT savings calculator), user scan history dashboard, and an initial `OcrAuditLog` schema with `PATIENT`, `PHARMACIST`, and `ADMIN` roles.

**Gap:** Currently, Nidaan functions primarily as a *prescription OCR + generic price lookup* tool. To become a complete, publishable research contribution, it requires **patient-centered comprehension features, clinical safety validation, uncertainty-aware human-in-the-loop workflows, and formal empirical evaluation**.

---

## 3. Proposed System Extensions

### A. Healthcare & HCI Core (Primary Contribution)
1. **Plain-Language Bengali & English Medication Guide + Audio (TTS):**
   - Rule-based and structured parsing of prescription shorthand (`1-0-1`, `0-0-1`, `a/c`, `p/c`, `SOS`) into an intuitive **visual Morning / Noon / Night / Bedtime pill schedule** with meal-timing icons.
   - **Bengali and English Text-to-Speech (TTS)** audio playback for each medication instruction to support elderly and low-literacy patients.
2. **Deterministic Drug-Drug Interaction (DDI) & Duplicate Therapy Alerts:**
   - Cross-check all identified generics on a prescription against a curated, deterministic clinical knowledge base (top 100–200 commonly prescribed generics in Bangladesh) to flag:
     - **Major/Moderate Drug-Drug Interactions**
     - **Duplicate Active Ingredients** (different brand names sharing the same generic)
   - Present alerts in plain, non-alarmist Bengali/English language with actionable guidance (*"Consult your pharmacist before taking these together"*).
3. **Pharmacist-in-the-Loop Verification & Digital Prescription QR:**
   - Operationalize the `PHARMACIST` role and `OcrAuditLog` into a **confidence-gated verification queue**.
   - Low-confidence OCR/matching items are flagged in a **Traffic-Light UI** (Green: high confidence, Amber: verify with pharmacist, Red: unreadable/manual entry required).
   - Once verified, generate a clean, printable/shareable **Digital Prescription Summary with a QR code** for safer dispensing.

### B. AI / ML Supporting Core (Secondary Contribution)
1. **True Uncertainty Quantification & Abstention:**
   - Replace heuristic confidence scoring with principled uncertainty signals combining **TrOCR token/beam confidence** and the **RapidFuzz Top-1 vs. Top-2 score margin** to reliably trigger abstention and human review.
2. **Clinical Context Re-ranking:**
   - Use co-prescribed medications (and extracted diagnosis/vitals where available) to re-rank ambiguous OCR drug-name candidates (e.g., boosting therapeutic-class consistency).
3. **Multi-Engine Benchmarking on `RxHandBD`:**
   - Systematic comparison of **EasyOCR vs. Fine-tuned TrOCR vs. Gemini Vision** in terms of accuracy, latency, and offline/privacy trade-offs.

---

## 4. Research Questions

- **RQ1 (AI/ML Reliability & Abstention):** How accurately can a hybrid TrOCR + fuzzy-matching pipeline with uncertainty-based abstention extract drug names and regimens from Bangladeshi handwritten prescriptions (`RxHandBD`)?
- **RQ2 (Patient Comprehension & Safety):** To what extent does Nidaan's visual/Bengali-TTS medication schedule and plain-language DDI alert design reduce patient dosage/schedule comprehension errors compared to raw handwritten prescriptions?
- **RQ3 (Usability, Trust & Pharmacist Workflow):** How do patients and pharmacists perceive usability (SUS), trust in generic substitution, and the effectiveness of confidence-gated pharmacist verification?

---

## 5. Evaluation Methodology

### Part 1: Technical & Clinical Safety Evaluation (Automated Benchmarks)
- **OCR Accuracy:** Character Error Rate (CER) and Word Error Rate (WER) on a held-out test split of `RxHandBD`.
- **Drug Matching:** Top-1 and Top-5 Brand & Generic matching accuracy across EasyOCR, TrOCR, and Gemini Vision.
- **Uncertainty Calibration:** Error rate on *auto-accepted* vs. *flagged-for-review* predictions (measuring how well abstention prevents silent clinical errors).
- **DDI Detection:** Precision, Recall, and F1-score on synthetic and real multi-drug prescription test cases.

### Part 2: Healthcare / HCI User Study (Human Evaluation)
- **Patient/Caregiver Comprehension Study ($N = 20\text{–}30$ participants):**
  - *Within-subjects design:* Participants interpret anonymized sample prescriptions (a) as raw handwritten images and (b) through Nidaan's visual + Bengali/English TTS interface (counterbalanced order).
  - *Metrics:* Schedule/dosage comprehension accuracy, time-to-comprehend, and **System Usability Scale (SUS)** score, plus short semi-structured interviews on trust in generic alternatives.
- **Pharmacist Expert Review ($N = 2\text{–}5$ licensed pharmacists):**
  - Qualitative and task-based evaluation of the confidence-gated verification queue, DDI alert usefulness, and clinical safety.

---

## 6. Ethics, Privacy & Clinical Safety Considerations

- **Assistive Framing:** Nidaan will be explicitly framed and presented in the UI as a **patient comprehension and decision-support aid**, never as a replacement for a licensed physician or pharmacist.
- **Zero-Hallucination Safety Layer:** DDI and duplicate-therapy checks will rely strictly on a curated, deterministic pharmacological database rather than generative LLM outputs.
- **Data Privacy & Anonymization:** All prescription images used for benchmarking and user studies will be anonymized (removing patient names, phone numbers, and identifiable doctor metadata). Informed consent will be obtained from all study participants under institutional ethics guidelines.

---

## 7. Proposed 12-Week Execution Plan

| Phase | Weeks | Key Deliverables |
| :--- | :--- | :--- |
| **1. Safety & Clinical KB** | Weeks 1–3 | Curate top 100–200 BD generics DDI/dosage rules; build deterministic DDI + duplicate-therapy engine & plain-language regimen parser. |
| **2. HCI & Accessibility UX** | Weeks 4–6 | Implement visual pill schedule, Bengali/English TTS audio guide, Traffic-Light confidence UI, Pharmacist verification queue, and QR summary. |
| **3. AI/ML Refinement & Eval** | Weeks 7–8 | Implement principled uncertainty scoring + context re-ranking; run `RxHandBD` benchmarks (EasyOCR vs. TrOCR vs. Gemini Vision). |
| **4. User Study & Analysis** | Weeks 9–10 | Conduct $N=20\text{–}30$ comprehension/SUS study + pharmacist expert review (with ethics/consent). |
| **5. Paper Writing** | Weeks 11–12 | Draft, revise, and finalize manuscript for submission. |


