import { Square, Volume2 } from 'lucide-react';
import type { DialogueItem } from '../types';
import type { SpeechController } from '../hooks/useSpeech';

interface DialogueSectionProps {
  dialogues: DialogueItem[];
  showFurigana: boolean;
  showMeaning: boolean;
  speech: SpeechController;
}

export function DialogueSection({
  dialogues,
  showFurigana,
  showMeaning,
  speech,
}: DialogueSectionProps) {
  if (dialogues.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="dialogues-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="dialogues-heading" className="text-lg font-semibold text-ink">
          Hội thoại ({dialogues.length} câu)
        </h2>
        <span className="text-xs text-ink-muted">
          Đọc nguyên văn tiếng Nhật · Không Romaji
        </span>
      </div>

      <ul className="space-y-3">
        {dialogues.map((line, index) => {
          const isSpeaking = speech.speakingId === line.id;
          return (
            <li
              key={line.id}
              className="flex items-start gap-3 rounded-xl border border-line bg-paper p-4 shadow-2xs transition-colors hover:border-hanko/30"
            >
              <button
                type="button"
                onClick={() => speech.speak(line.japanese, line.id)}
                disabled={!speech.supported}
                aria-label={isSpeaking ? `Dừng đọc câu ${index + 1}` : `Nghe câu ${index + 1}: ${line.japanese}`}
                aria-pressed={isSpeaking}
                className={`mt-0.5 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  isSpeaking
                    ? 'border-hanko bg-hanko text-white'
                    : 'border-line bg-washi text-ink hover:border-hanko hover:bg-hanko-soft hover:text-hanko'
                }`}
              >
                {isSpeaking ? (
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-sand px-2 py-0.5 text-xs font-semibold text-ink-muted">
                    {line.speaker || `Câu ${index + 1}`}
                  </span>
                </div>

                <p className="font-jp text-lg font-medium leading-relaxed text-ink" lang="ja">
                  {line.japanese}
                </p>

                {showFurigana && line.furigana && (
                  <p className="font-jp text-sm text-matcha" lang="ja">
                    {line.furigana}
                  </p>
                )}

                {showMeaning && line.vietnamese && (
                  <p className="text-sm text-ink-muted">{line.vietnamese}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
