import { useEffect, useId, useRef } from 'react';
import {
  Download,
  FolderOpen,
  History,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { HistoryEntry } from '../types';

interface HistoryDialogProps {
  open: boolean;
  onClose: () => void;
  entries: HistoryEntry[];
  onLoadEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryDialog({
  open,
  onClose,
  entries,
  onLoadEntry,
  onDeleteEntry,
  onClearAll,
  onExportBackup,
  onImportBackup,
}: HistoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const importId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="history-dialog-title"
      className="basket-dialog m-auto w-[min(92vw,720px)] rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-soft text-indigo-jp"
            aria-hidden="true"
          >
            <History className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 id="history-dialog-title" className="text-base font-semibold text-ink">
              Lịch sử học tập ({entries.length} bài)
            </h2>
            <p className="text-xs text-ink-muted">
              Lưu cục bộ bằng IndexedDB (chỉ trên thiết bị này) · Sao lưu JSON không chứa API Key
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng lịch sử học tập"
          className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-sand hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[56vh] overflow-y-auto px-5 py-4">
        {entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-muted">
            Chưa có bài học nào được lưu. Mỗi lần phân tích ảnh thành công sẽ tự động lưu tại đây.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-3 rounded-xl border border-line bg-washi/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-ink">
                      {entry.lessonSource || 'Bài học chưa đặt tên'}
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>

                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <span>{entry.result.dialogues.length} hội thoại</span>
                    <span>{entry.result.grammar.length} ngữ pháp</span>
                    <span className="font-medium text-matcha">
                      {entry.result.ankiCards.length} thẻ Anki
                    </span>
                    {entry.imageName && (
                      <span className="truncate max-w-44" title={entry.imageName}>
                        ({entry.imageName})
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadEntry(entry)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink/90"
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Mở lại
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Xóa bài học ${entry.lessonSource}`}
                    className="cursor-pointer rounded-lg border border-line bg-paper p-1.5 text-ink-muted hover:border-hanko/40 hover:bg-hanko-soft hover:text-hanko"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-washi px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-sand"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Sao lưu JSON
          </button>

          <input
            id={importId}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = '';
            }}
          />
          <label
            htmlFor={importId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-sand"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Khôi phục JSON
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            disabled={entries.length === 0}
            className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:bg-hanko-soft hover:text-hanko disabled:opacity-40"
          >
            Xóa hết lịch sử
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-line bg-paper px-3.5 py-2 text-sm font-medium text-ink hover:bg-sand"
          >
            Đóng
          </button>
        </div>
      </div>
    </dialog>
  );
}
