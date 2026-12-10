'use client';

import React, { useState, useRef, ChangeEvent, DragEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/lib/i18n/context';
import { ImageQualityReport } from '@/lib/types';
import { analyzeImageQuality } from '@/lib/ocr/preprocessor';
import { getAllBrandMedicines, savePrescription } from '@/lib/prescription-store';
import { SAMPLE_PRESETS } from '@/lib/sample-data';
import { ImageEditorModal } from './ImageEditorModal';
import { CameraCapture } from './CameraCapture';
import {
  UploadCloud,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Sparkles,
  ArrowRight,
  Loader2,
  FileImage,
  RefreshCw,
  Crop,
  X,
  ShieldCheck,
  SunMedium,
  Focus,
  FileText,
} from 'lucide-react';

export function ImageUploader() {
  const { t, language, toBangla } = useTranslation();
  const router = useRouter();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [qualityReport, setQualityReport] = useState<ImageQualityReport | null>(null);
  const [isAnalyzingQuality, setIsAnalyzingQuality] = useState(false);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [ocrStep, setOcrStep] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);

  const [scanError, setScanError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const formatScore = (val: number) =>
    language === 'bn' ? `${toBangla(val)}/১০০` : `${val}/100`;

  // Downscale and compress image to avoid hitting payload limits and localStorage quotas
  const downscaleImageFile = async (file: File, maxDim = 1600, quality = 0.82): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          if (w <= maxDim && h <= maxDim && file.size < 600000) {
            resolve(dataUrl);
            return;
          }
          let targetW = w;
          let targetH = h;
          if (w > h) {
            if (w > maxDim) {
              targetW = maxDim;
              targetH = Math.round((h * maxDim) / w);
            }
          } else {
            if (h > maxDim) {
              targetH = maxDim;
              targetW = Math.round((w * maxDim) / h);
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  // Convert base64 data URL to Blob directly without network fetch
  const dataURLtoBlob = (dataurl: string): Blob => {
    try {
      const arr = dataurl.split(',');
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return new Blob([u8arr], { type: mime });
    } catch {
      return new Blob([], { type: 'image/jpeg' });
    }
  };

  const processSelectedFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setScanError('Please upload a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    setScanError(null);
    const optimizedDataUrl = await downscaleImageFile(file);
    if (optimizedDataUrl) {
      setSelectedImage(optimizedDataUrl);
      setSelectedPresetId('');
      await runQualityCheck(optimizedDataUrl);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
  };

  const handleClearImage = () => {
    setSelectedImage(null);
    setSelectedPresetId('');
    setQualityReport(null);
    setScanError(null);
  };

  const runQualityCheck = async (imgSource: string) => {
    setIsAnalyzingQuality(true);
    try {
      const report = await analyzeImageQuality(imgSource);
      setQualityReport(report);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzingQuality(false);
    }
  };

  const handleSelectPreset = async (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setScanError(null);
    setSelectedPresetId(presetId);
    setSelectedImage(preset.imageUrl);
    await runQualityCheck(preset.imageUrl);
  };

  // OCR Processing Pipeline
  const handleStartOcr = async () => {
    if (!selectedImage) return;

    setScanError(null);
    setIsProcessingOcr(true);
    setOcrStep(1);

    await new Promise((resolve) => setTimeout(resolve, 400));
    setOcrStep(2);

    const database = getAllBrandMedicines();
    const newId = `rx-${Date.now()}`;
    const activePreset = SAMPLE_PRESETS.find((p) => p.id === selectedPresetId);

    let parsedItems: any[] = [];
    if (activePreset) {
      parsedItems = activePreset.medicines.map((m, idx) => ({
        id: `item-${idx + 1}-${Date.now()}`,
        rawOcrText: m.rawOcr,
        matchedBrand: m.brand,
        matchedGeneric:
          database.find((b) => b.brandName.toLowerCase() === m.brand.toLowerCase())?.generic?.genericName ||
          'Generic Compound',
        strength: m.strength,
        form: m.form,
        dosageSchedule: m.schedule,
        duration: m.duration,
        instructions: m.instructions,
        confidence: m.confidence,
        isUserVerified: m.confidence >= 0.85,
        boundingBox: m.box,
      }));
    } else {
      try {
        const blob = dataURLtoBlob(selectedImage);
        const formData = new FormData();
        formData.append('image', blob, 'prescription.jpg');

        const scanRes = await fetch('/api/scan', {
          method: 'POST',
          body: formData,
        });

        const scanData = await scanRes.json().catch(() => ({}));

        if (scanRes.ok && Array.isArray(scanData.parsedMedicines) && scanData.parsedMedicines.length > 0) {
          parsedItems = scanData.parsedMedicines;
        } else {
          const errMsg =
            scanData.error ||
            'Could not clearly recognize medicines from this prescription. Please crop the medicine area and retry.';
          setScanError(errMsg);
          setIsProcessingOcr(false);
          return;
        }
      } catch (err: any) {
        console.error('Scan API call failed:', err);
        setScanError('Connection to OCR engine failed. Please verify your internet connection and retry.');
        setIsProcessingOcr(false);
        return;
      }
    }

    setOcrStep(3);
    await new Promise((resolve) => setTimeout(resolve, 300));

    const newPrescription = {
      id: newId,
      userId: 'user-patient-1',
      patientName: 'Kazi Farhan Ahmed',
      doctorName: activePreset?.doctorName || 'Senior Consultant Physician',
      clinicHospital: activePreset?.clinic || 'Dhaka Outpatient Clinic',
      date: new Date().toISOString().split('T')[0],
      imageUrl: selectedImage,
      status: 'PENDING' as const,
      parsedItems,
      totalOriginalCost: 1200.0,
      totalGenericCost: 750.0,
      estimatedSavings: 450.0,
      savingsPercentage: 37.5,
      createdAt: new Date().toISOString(),
    };

    savePrescription(newPrescription);

    fetch('/api/prescriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newId,
        imageUrl: selectedImage.startsWith('data:') ? '/samples/prescription_dmch.svg' : selectedImage,
        status: 'PENDING',
        items: parsedItems.map((item: any) => ({
          rawOcrText: item.rawOcrText || '',
          matchedBrand: item.matchedBrand || null,
          matchedGeneric: item.matchedGeneric || null,
          strength: item.strength || null,
          dosageSchedule: item.dosageSchedule || null,
          duration: item.duration || null,
          confidence: item.confidence || 0.85,
        })),
      }),
    }).catch((err) => console.warn('Could not sync prescription to DB:', err));

    setIsProcessingOcr(false);
    router.push(`/scan/review/${newId}`);
  };

  const blurOk = (qualityReport?.blurScore ?? 0) >= 55;
  const contrastOk = (qualityReport?.contrastScore ?? 0) >= 45;

  return (
    <div className="space-y-8">
      {/* Main 2-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Upload Dropzone / Prescription Stage */}
        <div className="lg:col-span-7 space-y-5">
          {selectedImage ? (
            <div className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              {/* Stage Top Bar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <FileImage className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <span>
                    {selectedPresetId
                      ? language === 'bn'
                        ? 'নমুনা প্রেসক্রিপশন লোড হয়েছে'
                        : 'Sample Prescription Loaded'
                      : language === 'bn'
                      ? 'আপলোড করা প্রেসক্রিপশন'
                      : 'Uploaded Prescription'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClearImage}
                  aria-label="Remove image"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'মুছুন' : 'Remove'}</span>
                </button>
              </div>

              {/* Image Preview Canvas */}
              <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-900/70 flex items-center justify-center relative min-h-[340px]">
                <img
                  src={selectedImage}
                  alt="Prescription Preview"
                  className="max-h-[380px] w-auto object-contain rounded-lg shadow-sm border border-slate-200/80 dark:border-slate-700"
                />
                {isProcessingOcr && (
                  <div className="absolute inset-x-4 h-1 bg-brand-500 shadow-[0_0_12px_#0d9488] animate-scan-line pointer-events-none" />
                )}
              </div>

              {/* Stage Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 dark:border-slate-700/80 bg-white dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                  <span>{t('scan.openEditor')}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    <span>{language === 'bn' ? 'ছবি বদলান' : 'Replace'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5 text-slate-500" />
                    <span>{language === 'bn' ? 'ক্যামেরা' : 'Camera'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`p-8 sm:p-10 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center min-h-[380px] text-center ${
                isDragging
                  ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 scale-[0.995]'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-brand-400 dark:hover:border-brand-600'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4 border border-brand-100 dark:border-brand-900">
                <UploadCloud className="w-8 h-8" />
              </div>

              <h2 className="font-heading font-bold text-lg text-slate-900 dark:text-white">
                {t('scan.dropzoneTitle')}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                {t('scan.dropzoneSubtitle')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{language === 'bn' ? 'ফাইল নির্বাচন করুন' : 'Browse Files'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t('scan.useCamera')}</span>
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Sample Prescriptions Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('scan.samplePresets')}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SAMPLE_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-brand-50/70 dark:bg-brand-950/40 border-brand-500 ring-1 ring-brand-500/40'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSelected
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {language === 'bn' ? preset.titleBn : preset.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {preset.clinic} · {preset.medicines.length}{' '}
                        {language === 'bn' ? 'টি ওষুধ' : 'medicines'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Quality Diagnostic & Extraction Action */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          {selectedImage ? (
            <>
              {/* Real Image Quality Diagnostic Card */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <FileImage className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <span>{t('scan.qualityCheckTitle')}</span>
                  </h3>
                  {isAnalyzingQuality ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
                      <span>{language === 'bn' ? 'পরীক্ষা হচ্ছে...' : 'Checking...'}</span>
                    </span>
                  ) : qualityReport?.isAcceptable ? (
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
                      {language === 'bn' ? 'মান ভালো' : 'Optimal Quality'}
                    </span>
                  ) : qualityReport ? (
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 rounded-full">
                      {language === 'bn' ? 'সংশোধন প্রয়োজন' : 'Needs Check'}
                    </span>
                  ) : null}
                </div>

                {/* Quality Gauges */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        {language === 'bn' ? 'লেখার স্পষ্টতা' : 'Text Sharpness'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {qualityReport ? formatScore(qualityReport.blurScore) : '--'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          blurOk ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${qualityReport?.blurScore ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        {language === 'bn' ? 'আলো ও কনট্রাস্ট' : 'Lighting & Contrast'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {qualityReport ? formatScore(qualityReport.contrastScore) : '--'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          contrastOk ? 'bg-sky-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${qualityReport?.contrastScore ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Dynamic Diagnostic Advice */}
                {qualityReport && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/80 text-xs space-y-1.5">
                    <p className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                      {blurOk ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      <span>{blurOk ? t('scan.blurGood') : t('scan.blurWarning')}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {contrastOk ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      <span>{contrastOk ? t('scan.lightingGood') : t('scan.lightingWarning')}</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Scan Error Banner */}
              {scanError && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">{scanError}</p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        {language === 'bn'
                          ? 'ওষুধের অংশটুকু ক্রপ করলে এআই আরও নির্ভুলভাবে পড়তে পারে।'
                          : 'Cropping out extra headers and focusing on the medicine list improves recognition.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditorOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'ওষুধের অংশ ক্রপ করুন' : 'Crop Medicine Area'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScanError(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors"
                    >
                      {language === 'bn' ? 'বাতিল' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Launch Card */}
              <div className="p-5 rounded-2xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-white shadow-md space-y-4">
                <div>
                  <h3 className="font-heading font-bold text-base text-white">
                    {isProcessingOcr
                      ? t('scan.processingOcr')
                      : language === 'bn'
                      ? 'এআই দিয়ে ওষুধ শনাক্ত করুন'
                      : 'Ready to Extract Medicines'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    {isProcessingOcr
                      ? ocrStep === 1
                        ? t('scan.processingStep1')
                        : ocrStep === 2
                        ? t('scan.processingStep2')
                        : t('scan.processingStep3')
                      : language === 'bn'
                      ? 'হাতের লেখা পড়ে ওষুধের নাম, মাত্রা ও জেনেরিক তথ্য বের করা হবে।'
                      : 'Reads handwriting, extracts dosage schedules, and matches Bangladeshi generics.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isProcessingOcr}
                  onClick={handleStartOcr}
                  className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold text-sm bg-brand-600 hover:bg-brand-500 text-white shadow-sm active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {isProcessingOcr ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {language === 'bn'
                          ? `প্রক্রিয়া চলছে (${toBangla(ocrStep)}/৩)...`
                          : `Processing (Step ${ocrStep}/3)...`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{t('scan.startOcr')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            /* Clean Empty-State Guidance Card (No fake bars or disabled CTA) */
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-5">
              <div className="space-y-1">
                <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                  <span>
                    {language === 'bn' ? 'নির্ভুল স্ক্যানের জন্য টিপস' : 'Tips for Best Accuracy'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'bn'
                    ? 'ছবি আপলোড করলে এখানে স্বয়ংক্রিয় মান পরীক্ষা শুরু হবে।'
                    : 'Upload or pick a sample prescription on the left to run quality checks and AI extraction.'}
                </p>
              </div>

              <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60">
                  <SunMedium className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {language === 'bn' ? 'উজ্জ্বল ও সমান আলো' : 'Bright, even lighting'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {language === 'bn'
                        ? 'কাগজের ওপর ছায়া বা ঝলকানি এড়িয়ে চলুন।'
                        : 'Avoid heavy shadows or glare across the ink.'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60">
                  <Focus className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {language === 'bn' ? 'সোজাসুজি পরিষ্কার ছবি' : 'Flat and in focus'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {language === 'bn'
                        ? 'ফোন সোজা ধরে পুরো ওষুধের তালিকা ফ্রেমে রাখুন।'
                        : 'Hold the camera steady directly above the medicine list.'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60">
                  <Crop className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {language === 'bn' ? 'প্রয়োজনে ক্রপ ও কনট্রাস্ট ঠিক করুন' : 'Crop & enhance after upload'}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {language === 'bn'
                        ? 'আপলোডের পর অপ্রয়োজনীয় অংশ কেটে বাদ দিতে পারবেন।'
                        : 'You can crop headers and boost contrast before running AI.'}
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Editor Modal */}
      {selectedImage && (
        <ImageEditorModal
          imageSrc={selectedImage}
          isOpen={editorOpen}
          onClose={() => setEditorOpen(false)}
          onApply={(enhanced) => {
            setSelectedImage(enhanced);
            runQualityCheck(enhanced);
          }}
        />
      )}

      {/* Camera Capture Modal */}
      <CameraCapture
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(img) => {
          setSelectedImage(img);
          setSelectedPresetId('');
          runQualityCheck(img);
        }}
      />
    </div>
  );
}
