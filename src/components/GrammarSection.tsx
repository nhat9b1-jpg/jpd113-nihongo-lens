import { BookOpen, Square, Volume2 } from 'lucide-react';
import type { GrammarItem } from '../types';
import type { SpeechController } from '../hooks/useSpeech';
import { RubyText } from './RubyText';

interface GrammarSectionProps {
  grammar: GrammarItem[];
  showFurigana: boolean;
  speech: SpeechController;
}

/**
 * Tách phần tiếng Nhật đầu câu ví dụ (nếu AI ghép kèm dịch Việt trong ngoặc) để đọc TTS sạch hơn.
 */
function extractJapaneseForTts(example: string): string {
  const beforeParen = example.split('(')[0]?.trim();
  const candidate = beforeParen || example;
  return candidate.replace(/\s*[-—–]\s*[A-Za-zÀ-ỹ\s,.!?]+$/u, '').trim() || example;
}

export function GrammarSection({ grammar, showFurigana, speech }: GrammarSectionProps) {
  if (grammar.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="grammar-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="grammar-heading" className="text-lg font-semibold text-ink">
          Ngữ pháp cốt lõi ({grammar.length} điểm)
        </h2>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {grammar.map((item) => {
          const isSpeaking = speech.speakingId === item.id;
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-paper p-4 shadow-2xs"
            >
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-soft text-indigo-jp">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <h3 className="font-jp text-base font-semibold text-indigo-jp" lang="ja">
                    {item.pattern}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-ink">{item.explanation}</p>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-line/70 bg-washi p-3">
                <button
                  type="button"
                  onClick={() => speech.speak(extractJapaneseForTts(item.example), item.id)}
                  disabled={!speech.supported}
                  aria-label={isSpeaking ? 'Dừng đọc ví dụ ngữ pháp' : `Nghe ví dụ: ${item.pattern}`}
                  aria-pressed={isSpeaking}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
                    isSpeaking
                      ? 'border-hanko bg-hanko text-white'
                      : 'border-line bg-paper text-ink-muted hover:border-hanko hover:text-hanko'
                  }`}
                >
                  {isSpeaking ? (
                    <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <div className="min-w-0 text-sm leading-relaxed text-ink">
                  <RubyText text={item.example} showFurigana={showFurigana} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
