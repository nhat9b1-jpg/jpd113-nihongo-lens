import { useEffect, useRef } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import type { AnkiCard } from '../types';
import { RubyText } from './RubyText';

interface ExportBasketDialogProps {
  open: boolean;
  onClose: () => void;
  cards: AnkiCard[];
  showFurigana: boolean;
  onRemoveCard: (id: string) => void;
  onClearAll: () => void;
  onExport: () => void;
}

export function ExportBasketDialog({
  open,
  onClose,
  cards,
  showFurigana,
  onRemoveCard,
  onClearAll,
  onExport,
}: ExportBasketDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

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
      aria-labelledby="basket-dialog-title"
      className="basket-dialog m-auto w-[min(92vw,680px)] rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div>
          <h2 id="basket-dialog-title" className="text-base font-semibold text-ink">
            Giỏ Anki ({cards.length} thẻ)
          </h2>
          <p className="text-xs text-ink-muted">
            Lưu tạm trên trình duyệt (localStorage) để gộp nhiều trang ảnh thành 1 file .txt
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng giỏ Anki"
          className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-sand hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[55vh] overflow-y-auto px-5 py-4">
        {cards.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            Giỏ đang trống. Phân tích ảnh xong nhấn “Lưu vào Giỏ” để gom nhiều trang nhé.
          </p>
        ) : (
          <ul className="divide-y divide-line/70">
            {cards.map((card) => (
              <li key={card.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        card.Type === 'Kanji'
                          ? 'bg-matcha-soft text-matcha'
                          : 'bg-hanko-soft text-hanko'
                      }`}
                    >
                      {card.Type}
                    </span>
                    <span className="font-medium text-ink">
                      {card.Type === 'Kanji' ? (
                        <span className="font-jp text-lg font-bold" lang="ja">
                          {card.Front}
                        </span>
                      ) : (
                        <RubyText text={card.Front} showFurigana={showFurigana} />
                      )}
                    </span>
                  </div>
                  <p className="truncate text-xs text-ink-muted">{card.Meaning}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveCard(card.id)}
                  aria-label={`Xóa ${card.Front} khỏi giỏ`}
                  className="cursor-pointer rounded-md p-1.5 text-ink-muted hover:bg-hanko-soft hover:text-hanko"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-washi px-5 py-3.5">
        <button
          type="button"
          onClick={onClearAll}
          disabled={cards.length === 0}
          className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-ink-muted hover:bg-hanko-soft hover:text-hanko disabled:opacity-40"
        >
          Xóa toàn bộ giỏ
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-line bg-paper px-3.5 py-2 text-sm font-medium text-ink hover:bg-sand"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={cards.length === 0}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-hanko px-4 py-2 text-sm font-semibold text-white hover:bg-hanko-dark disabled:opacity-45"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Xuất gộp ({cards.length} thẻ)
          </button>
        </div>
      </div>
    </dialog>
  );
}
