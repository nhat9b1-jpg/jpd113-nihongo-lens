import { useEffect, useId, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ApiKeyStatus } from '../utils/gemini';

interface ApiKeyBarProps {
  apiKey: string;
  status: ApiKeyStatus;
  onSave: (key: string) => void;
  onClear: () => void;
}

export function ApiKeyBar({ apiKey, status, onSave, onClear }: ApiKeyBarProps) {
  const [draft, setDraft] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [expanded, setExpanded] = useState(!status.configured);
  const inputId = useId();

  useEffect(() => {
    setDraft(apiKey);
  }, [apiKey]);

  // Nếu chưa có key nào thì tự mở để người dùng nhập ngay
  useEffect(() => {
    if (!status.configured) {
      setExpanded(true);
    }
  }, [status.configured]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSave(cleaned);
    setShowKey(false);
    setExpanded(false);
  };

  return (
    <section
      aria-labelledby="apikey-heading"
      className="rounded-2xl border border-line bg-paper px-4 py-3 shadow-xs sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              status.configured
                ? 'bg-matcha-soft text-matcha'
                : 'bg-amber-50 text-amber-700'
            }`}
            aria-hidden="true"
          >
            {status.configured ? (
              <ShieldCheck className="h-4.5 w-4.5" />
            ) : (
              <KeyRound className="h-4.5 w-4.5" />
            )}
          </span>

          <div>
            <h2 id="apikey-heading" className="text-sm font-semibold text-ink">
              Gemini API Key (BYOK)
            </h2>
            <p className="text-xs text-ink-muted">
              {status.source === 'user' && (
                <span className="inline-flex items-center gap-1 font-medium text-matcha">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã lưu trên trình duyệt này (localStorage)
                </span>
              )}
              {status.source === 'env' && (
                <span className="font-medium text-matcha">
                  Đang dùng biến <code className="rounded bg-sand px-1">VITE_GEMINI_API_KEY</code> (chạy local)
                </span>
              )}
              {status.source === 'none' && (
                <span className="font-medium text-amber-800">
                  Chưa có key — dán API Key của riêng bạn để phân tích ảnh
                </span>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-washi px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-sand"
        >
          {expanded ? 'Thu gọn' : status.source === 'user' ? 'Đổi / Xóa key' : 'Nhập key'}
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && (
        <form onSubmit={handleSubmit} className="mt-3 space-y-2.5 border-t border-line pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor={inputId} className="visually-hidden">
              Gemini API Key cá nhân
            </label>
            <div className="relative flex-1">
              <input
                id={inputId}
                type={showKey ? 'text' : 'password'}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Dán Gemini API Key (bắt đầu bằng AIza...)"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-line bg-washi py-2 pl-3 pr-10 text-sm text-ink placeholder:text-ink-muted/60 focus:border-hanko focus:bg-paper"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
                aria-pressed={showKey}
                className="absolute inset-y-0 right-1.5 my-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-sand hover:text-ink"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!draft.trim()}
                className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Lưu key
              </button>

              {status.source === 'user' && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft('');
                    setShowKey(false);
                    onClear();
                  }}
                  aria-label="Xóa API Key khỏi trình duyệt"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-paper px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:border-hanko/40 hover:bg-hanko-soft hover:text-hanko"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Xóa key
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <p>
              Key chỉ lưu cục bộ trong <code>localStorage</code> của trình duyệt này và gửi thẳng tới Google Gemini — không lưu trên GitHub hay server trung gian. Hãy bấm <strong>Xóa key</strong> nếu dùng trên máy lạ.
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex shrink-0 items-center gap-1 font-medium text-indigo-jp hover:underline"
            >
              Lấy API Key miễn phí
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </form>
      )}
    </section>
  );
}
