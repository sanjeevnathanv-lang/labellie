import React, { useEffect, useRef, useState } from 'react';
import { UploadCloud, X, ScanSearch, Camera, Image as ImageIcon } from 'lucide-react';

function CameraModal({ label, onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [camError, setCamError] = useState('');

  useEffect(() => {
    let active = true;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setCamError('Camera access denied or unavailable. Please allow camera permissions or use Gallery.');
      }
    }
    startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `${label.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        onCapture(file);
        onClose();
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-stone-900">Capture {label}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {camError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {camError}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-black">
            <video ref={videoRef} autoPlay playsInline muted className="h-72 w-full object-cover" />
          </div>
        )}

        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
          {!camError && (
            <button
              type="button"
              onClick={handleSnap}
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2 text-xs font-bold text-white hover:bg-stone-800"
            >
              <Camera className="h-4 w-4" />
              Capture Photo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DropZone({ label, sublabel, file, previewUrl, onSelect, onClear, onOpenCamera }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files[0]) {
      onSelect(files[0]);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group relative flex min-h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 transition-all ${
        dragging
          ? 'border-stone-900 bg-stone-100'
          : file
            ? 'border-stone-300 bg-stone-50'
            : 'border-stone-300 bg-stone-50/50 hover:border-stone-400 hover:bg-stone-50'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {previewUrl ? (
        <div className="relative flex w-full flex-col items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            aria-label={`Remove ${label}`}
            className="absolute right-0 top-0 rounded-full border border-stone-200 bg-white p-1.5 text-stone-600 shadow-sm hover:bg-red-50 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
          <img
            src={previewUrl}
            alt={label}
            className="max-h-40 rounded-lg object-contain shadow-sm"
          />
          <span className="max-w-full truncate text-xs font-medium text-stone-600">
            {file?.name}
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 rounded-xl border border-stone-200 bg-white p-3 text-stone-700 shadow-sm">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-stone-900">{label}</p>
          <p className="mt-1 text-xs text-stone-500">{sublabel}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-100"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Gallery
            </button>
            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-stone-800"
            >
              <Camera className="h-3.5 w-3.5" />
              Camera
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function UploadPanel({ onAudit, loading }) {
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [backPreview, setBackPreview] = useState(null);
  const [cameraTarget, setCameraTarget] = useState(null);

  const selectFront = (f) => {
    setFrontFile(f);
    setFrontPreview(URL.createObjectURL(f));
  };

  const selectBack = (f) => {
    setBackFile(f);
    setBackPreview(URL.createObjectURL(f));
  };

  const clearFront = () => {
    if (frontPreview) URL.revokeObjectURL(frontPreview);
    setFrontFile(null);
    setFrontPreview(null);
  };

  const clearBack = () => {
    if (backPreview) URL.revokeObjectURL(backPreview);
    setBackFile(null);
    setBackPreview(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!frontFile || !backFile || loading) return;
    onAudit(frontFile, backFile);
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4">
          <h2 className="text-base font-bold text-stone-900">Scan Product Labels</h2>
          <p className="text-xs text-stone-500">
            Capture with your camera or upload from your gallery to cross-check marketing claims against nutrition facts.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <DropZone
            label="1. Front Marketing Label"
            sublabel="Claims like 'No Added Sugar', 'High Fiber'"
            file={frontFile}
            previewUrl={frontPreview}
            onSelect={selectFront}
            onClear={clearFront}
            onOpenCamera={() => setCameraTarget('front')}
          />
          <DropZone
            label="2. Back Nutrition & Ingredients"
            sublabel="Nutrition Facts table & ingredient list"
            file={backFile}
            previewUrl={backPreview}
            onSelect={selectBack}
            onClear={clearBack}
            onOpenCamera={() => setCameraTarget('back')}
          />
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={!frontFile || !backFile || loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            <ScanSearch className="h-4 w-4" />
            {loading ? 'Auditing Labels...' : 'Run LabelLie Audit'}
          </button>
        </div>
      </form>

      {cameraTarget && (
        <CameraModal
          label={cameraTarget === 'front' ? 'Front Label' : 'Back Label'}
          onCapture={(file) => {
            if (cameraTarget === 'front') selectFront(file);
            else selectBack(file);
          }}
          onClose={() => setCameraTarget(null)}
        />
      )}
    </>
  );
}
