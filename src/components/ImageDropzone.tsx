import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Camera, ClipboardPaste, ImagePlus, Loader2, Sparkles, Trash2, Upload } from 'lucide-react';
import type { PreparedImage } from '../utils/image';

interface ImageDropzoneProps {
  image: PreparedImage | null;
  lessonSource: string;
  onLessonSourceChange: (value: string) => void;
  onFileSelected: (file: File) => void;
  onClearImage: () => void;
  onAnalyze: () => void;
  onLoadSample: () => void;
  isLoading: boolean;
  apiConfigured: boolean;
}

export function ImageDropzone({
  image,
  lessonSource,
  onLessonSourceChange,
  onFileSelected,
  onClearImage,
  onAnalyze,
  onLoadSample,
  isLoading,
  apiConfigured,
}: ImageDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [cancelledPick, setCancelledPick] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const sourceInputId = useId();
  const fileInputId = useId();
  const cameraInputId = useId();

  useEffect(() => {
    const fileEl = fileInputRef.current;
    const camEl = cameraInputRef.current;
    const handleCancel = () => {
      if (!image) setCancelledPick(true);
    };
    fileEl?.addEventListener('cancel', handleCancel);
    camEl?.addEventListener('cancel', handleCancel);
    return () => {
      fileEl?.removeEventListener('cancel', handleCancel);
      camEl?.removeEventListener('cancel', handleCancel);
    };
  }, [image]);

  // Bắt sự kiện Ctrl+V dán ảnh từ clipboard trên toàn trang
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onFileSelected(file);
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onFileSelected]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelected(file);
    }
  };

  return (
    <section
      aria-labelledby="upload-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="upload-heading" className="text-base font-semibold text-ink">
            1. Tải ảnh giáo trình hoặc dán trực tiếp (Ctrl+V)
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            Chụp màn hình hội thoại, ngữ pháp, danh sách từ vựng hoặc bảng Kanji rồi dán thẳng vào đây.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label
            htmlFor={sourceInputId}
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Nguồn bài học (tự điền vào cột Note)
          </label>
          <input
            id={sourceInputId}
            type="text"
            value={lessonSource}
            onChange={(e) => onLessonSourceChange(e.target.value)}
            placeholder="VD: Bài 1 — Dekiru Nihongo"
            className="w-full rounded-lg border border-line bg-washi px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-hanko focus:bg-paper"
          />
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed transition-colors ${
          isDragging
            ? 'border-hanko bg-hanko-soft/60'
            : image
              ? 'border-line bg-washi/60'
              : 'border-line bg-washi hover:border-hanko/60 hover:bg-sand/50'
        }`}
      >
        <input
          id={fileInputId}
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setCancelledPick(false);
              onFileSelected(file);
            }
            e.target.value = '';
          }}
        />
        <input
          id={cameraInputId}
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setCancelledPick(false);
              onFileSelected(file);
            }
            e.target.value = '';
          }}
        />

        {!image ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-hanko-soft text-hanko">
              <ImagePlus className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-ink">
              Kéo thả ảnh vào đây, hoặc nhấn{' '}
              <kbd className="rounded border border-line bg-paper px-1.5 py-0.5 text-xs font-semibold text-ink shadow-2xs">
                Ctrl+V
              </kbd>{' '}
              để dán từ clipboard
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Hỗ trợ PNG, JPG, WEBP, GIF — ảnh lớn sẽ tự thu gọn tối đa 1600px để gửi Gemini nhanh hơn
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <label
                htmlFor={fileInputId}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Chọn ảnh từ máy
              </label>

              <label
                htmlFor={cameraInputId}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-hanko/40 bg-hanko-soft px-3.5 py-2 text-sm font-medium text-hanko transition-colors hover:bg-hanko hover:text-white md:hidden"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                Chụp ảnh
              </label>

              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand"
              >
                Dùng dữ liệu mẫu
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-center">
            <div className="overflow-hidden rounded-lg border border-line bg-paper">
              <img
                src={image.previewUrl}
                alt={`Ảnh tài liệu tiếng Nhật: ${image.originalName}`}
                className="max-h-56 w-full object-contain"
              />
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <p className="truncate text-sm font-semibold text-ink">{image.originalName}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                  <span>
                    {image.width} × {image.height}px
                  </span>
                  <span>~{image.sizeKB} KB</span>
                  <span className="inline-flex items-center gap-1">
                    <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                    Có thể Ctrl+V đè ảnh mới
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onAnalyze}
                  disabled={isLoading || !apiConfigured}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-hanko px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-hanko-dark disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Đang phân tích bằng Gemini 2.5 Flash…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Phân tích ảnh (No Romaji)
                    </>
                  )}
                </button>

                <label
                  htmlFor={fileInputId}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-sand"
                >
                  Đổi ảnh
                </label>

                <button
                  type="button"
                  onClick={onClearImage}
                  disabled={isLoading}
                  aria-label="Xóa ảnh đã chọn"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:border-hanko/40 hover:bg-hanko-soft hover:text-hanko disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Xóa
                </button>
              </div>

              {!apiConfigured && (
                <p role="alert" className="text-xs font-medium text-hanko">
                  Chưa có Gemini API Key. Hãy nhập key của bạn ở mục <strong>Gemini API Key (BYOK)</strong> phía trên để bắt đầu phân tích ảnh.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dedicated red status box for "No file chosen" placed below dropzone so buttons never shift */}
      {!image && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
            cancelledPick
              ? 'border-red-400 bg-red-100 text-red-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>
            Chưa có ảnh nào được chọn (No file chosen)
            {cancelledPick ? ' — bạn vừa hủy thao tác chọn/chụp ảnh.' : '.'}
          </span>
        </div>
      )}
    </section>
  );
}
