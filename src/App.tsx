import { useCallback, useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderArchive,
  History,
  Volume2,
} from 'lucide-react';
import type { AnkiCard, AnkiCardType, ExtractionResult, HistoryEntry } from './types';
import { useSpeech } from './hooks/useSpeech';
import { prepareImageForGemini, type PreparedImage } from './utils/image';
import { analyzeJapaneseImage, getApiKeyStatus } from './utils/gemini';
import { downloadAnkiTxt } from './utils/anki';
import {
  clearAllHistoryEntries,
  deleteHistoryEntry,
  downloadBackupJson,
  getAllHistoryEntries,
  parseBackupJson,
  putManyHistoryEntries,
  saveHistoryEntry,
} from './utils/historyDb';
import { ImageDropzone } from './components/ImageDropzone';
import { ApiKeyBar } from './components/ApiKeyBar';
import { DialogueSection } from './components/DialogueSection';
import { GrammarSection } from './components/GrammarSection';
import { AnkiCardsTable } from './components/AnkiCardsTable';
import { ExportBasketDialog } from './components/ExportBasketDialog';
import { HistoryDialog } from './components/HistoryDialog';

const STORAGE_BASKET_KEY = 'jpd113_anki_basket_v1';
const STORAGE_SOURCE_KEY = 'jpd113_lesson_source_v1';
const STORAGE_API_KEY = 'jpd113_gemini_api_key_v1';

const SAMPLE_RESULT: ExtractionResult = {
  dialogues: [
    {
      id: 'sample-dlg-1',
      speaker: 'A',
      japanese: 'はじめまして。私は学生です。',
      furigana: 'はじめまして。わたしは がくせいです。',
      vietnamese: 'Rất vui được gặp bạn. Tôi là học sinh/sinh viên.',
    },
    {
      id: 'sample-dlg-2',
      speaker: 'B',
      japanese: 'お元気ですか。毎日日本語を勉強します。',
      furigana: 'おげんきですか。まいにち にほんごを べんきょうします。',
      vietnamese: 'Bạn có khỏe không? Mỗi ngày tôi học tiếng Nhật.',
    },
  ],
  grammar: [
    {
      id: 'sample-grm-1',
      pattern: 'N1 は N2 です',
      explanation:
        'Mẫu câu khẳng định cơ bản giới thiệu danh tính, nghề nghiệp hoặc tính chất (N1 là N2). Trợ từ は viết là "ha" nhưng phát âm là "wa".',
      example: '私[わたし]は 学生[がくせい]です。 (Tôi là sinh viên.)',
    },
    {
      id: 'sample-grm-2',
      pattern: 'N を V ます',
      explanation:
        'Trợ từ を (phát âm là "o") đứng sau tân ngữ để chỉ đối tượng chịu tác động của hành động V.',
      example: '毎日[まいにち] 日本語[にほんご]を 勉強[べんきょう]します。 (Mỗi ngày học tiếng Nhật.)',
    },
  ],
  ankiCards: [
    {
      id: 'sample-card-1',
      selected: true,
      Type: 'Từ vựng',
      Front: '学生[がくせい]',
      Reading: '',
      Meaning: 'Học sinh, sinh viên',
      Audio: '',
      Example: '私[わたし]は 学生[がくせい]です。',
      ExampleMeaning: 'Tôi là sinh viên.',
      Note: 'Bài 1 — Minna no Nihongo',
    },
    {
      id: 'sample-card-2',
      selected: true,
      Type: 'Từ vựng',
      Front: 'お 元気[げんき]',
      Reading: '',
      Meaning: 'Khỏe mạnh (Tt -na)',
      Audio: '',
      Example: 'お 元気[げんき]ですか。',
      ExampleMeaning: 'Bạn có khỏe không?',
      Note: 'Bài 1 — Dekiru Nihongo',
    },
    {
      id: 'sample-card-3',
      selected: true,
      Type: 'Kanji',
      Front: '日',
      Reading: '音: ニチ・ジツ ｜ 訓: ひ・か',
      Meaning: 'NHẬT — Ngày, Mặt trời',
      Audio: '',
      Example: '日本[にほん] ・ 毎日[まいにち]',
      ExampleMeaning: 'Nhật Bản • Mỗi ngày',
      Note: '4 nét — hình mặt trời',
    },
  ],
};

function loadStoredBasket(): AnkiCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_BASKET_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const speech = useSpeech();
  const speedId = useId();
  const voiceSelectId = useId();

  const [userApiKey, setUserApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_API_KEY) || '';
    } catch {
      return '';
    }
  });
  const apiStatus = getApiKeyStatus(userApiKey);

  const [image, setImage] = useState<PreparedImage | null>(null);
  const [lessonSource, setLessonSource] = useState<string>(
    () => localStorage.getItem(STORAGE_SOURCE_KEY) || 'Bài 1 — Dekiru Nihongo',
  );
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [showFurigana, setShowFurigana] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);

  const [basket, setBasket] = useState<AnkiCard[]>(loadStoredBasket);
  const [basketOpen, setBasketOpen] = useState(false);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    void getAllHistoryEntries().then(setHistory);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_SOURCE_KEY, lessonSource);
  }, [lessonSource]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BASKET_KEY, JSON.stringify(basket));
    } catch {
      // Bỏ qua nếu bộ nhớ localStorage đầy
    }
  }, [basket]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const handleFileSelected = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      try {
        const prepared = await prepareImageForGemini(file);
        setImage(prepared);
        showToast(`Đã nhận ảnh "${prepared.originalName}" (~${prepared.sizeKB} KB).`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể xử lý ảnh.');
      }
    },
    [showToast],
  );

  const handleSaveApiKey = (nextKey: string) => {
    const cleaned = nextKey.trim();
    setUserApiKey(cleaned);
    try {
      if (cleaned) localStorage.setItem(STORAGE_API_KEY, cleaned);
      else localStorage.removeItem(STORAGE_API_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    setErrorMsg(null);
    showToast('Đã lưu Gemini API Key vào trình duyệt này.');
  };

  const handleClearApiKey = () => {
    setUserApiKey('');
    try {
      localStorage.removeItem(STORAGE_API_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    showToast('Đã xóa Gemini API Key khỏi trình duyệt này.');
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setIsLoading(true);
    setErrorMsg(null);
    speech.stop();

    try {
      const extracted = await analyzeJapaneseImage(
        image.base64,
        image.mimeType,
        lessonSource,
        userApiKey,
      );
      setResult(extracted);

      const entry: HistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        lessonSource: lessonSource.trim() || 'Bài học chưa đặt tên',
        imageName: image.originalName,
        result: extracted,
      };
      try {
        await saveHistoryEntry(entry);
        setHistory((prev) => [entry, ...prev]);
      } catch {
        // Không chặn kết quả chính nếu trình duyệt khóa IndexedDB
      }

      showToast(
        `Đã trích xuất và lưu lịch sử: ${extracted.dialogues.length} hội thoại, ${extracted.grammar.length} ngữ pháp, ${extracted.ankiCards.length} thẻ Anki.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi Gemini.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    speech.stop();
    setResult({
      dialogues: SAMPLE_RESULT.dialogues.map((d) => ({ ...d })),
      grammar: SAMPLE_RESULT.grammar.map((g) => ({ ...g })),
      ankiCards: SAMPLE_RESULT.ankiCards.map((c) => ({ ...c })),
    });
    showToast('Đã nạp dữ liệu mẫu để thử TTS, ẩn/hiện Furigana và xuất file Anki.');
  };

  const handleUpdateCard = (id: string, patch: Partial<AnkiCard>) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            ankiCards: prev.ankiCards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          }
        : prev,
    );
  };

  const handleToggleCard = (id: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            ankiCards: prev.ankiCards.map((c) =>
              c.id === id ? { ...c, selected: !c.selected } : c,
            ),
          }
        : prev,
    );
  };

  const handleToggleAll = (ids: string[], checked: boolean) => {
    const idSet = new Set(ids);
    setResult((prev) =>
      prev
        ? {
            ...prev,
            ankiCards: prev.ankiCards.map((c) =>
              idSet.has(c.id) ? { ...c, selected: checked } : c,
            ),
          }
        : prev,
    );
  };

  const handleDeleteCard = (id: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            ankiCards: prev.ankiCards.filter((c) => c.id !== id),
          }
        : prev,
    );
  };

  const handleAddBlankCard = (type: AnkiCardType) => {
    const newCard: AnkiCard = {
      id: `manual-${Date.now()}`,
      selected: true,
      Type: type,
      Front: '',
      Reading: type === 'Kanji' ? '音:  ｜ 訓: ' : '',
      Meaning: '',
      Audio: '',
      Example: '',
      ExampleMeaning: '',
      Note: type === 'Từ vựng' ? lessonSource.trim() || 'Bài 1 — Dekiru Nihongo' : '',
    };
    setResult((prev) =>
      prev
        ? { ...prev, ankiCards: [newCard, ...prev.ankiCards] }
        : { dialogues: [], grammar: [], ankiCards: [newCard] },
    );
  };

  const handleDownload = (cardsToExport: AnkiCard[]) => {
    if (cardsToExport.length === 0) return;
    downloadAnkiTxt(cardsToExport, lessonSource || 'JPD113_Anki');
    showToast(`Đã tải file Anki (.txt) gồm ${cardsToExport.length} thẻ (UTF-8 + BOM).`);
  };

  const handleSaveToBasket = (cardsToSave: AnkiCard[]) => {
    if (cardsToSave.length === 0) return;
    setBasket((prev) => {
      const existingKeys = new Set(prev.map((c) => `${c.Type}::${c.Front.trim()}`));
      const fresh: AnkiCard[] = [];
      for (const card of cardsToSave) {
        const key = `${card.Type}::${card.Front.trim()}`;
        if (!existingKeys.has(key) && card.Front.trim()) {
          existingKeys.add(key);
          fresh.push({ ...card, id: `basket-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
        }
      }
      if (fresh.length === 0) {
        showToast('Tất cả thẻ đã chọn đều đã có sẵn trong Giỏ Anki.');
        return prev;
      }
      showToast(`Đã thêm ${fresh.length} thẻ mới vào Giỏ Anki (bỏ qua ${cardsToSave.length - fresh.length} thẻ trùng).`);
      return [...prev, ...fresh];
    });
  };

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    speech.stop();
    setErrorMsg(null);
    setResult(entry.result);
    if (entry.lessonSource) setLessonSource(entry.lessonSource);
    setHistoryOpen(false);
    showToast(`Đã mở lại bài "${entry.lessonSource}" từ lịch sử.`);
  };

  const handleDeleteHistoryEntry = async (id: string) => {
    try {
      await deleteHistoryEntry(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setErrorMsg('Không thể xóa bài học trong IndexedDB.');
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearAllHistoryEntries();
      setHistory([]);
      setHistoryOpen(false);
      showToast('Đã xóa toàn bộ lịch sử học tập cục bộ.');
    } catch {
      setErrorMsg('Không thể xóa lịch sử trong IndexedDB.');
    }
  };

  const handleExportBackup = () => {
    downloadBackupJson(lessonSource, basket, history);
    showToast(`Đã tải file sao lưu JSON (${history.length} bài lịch sử, ${basket.length} thẻ giỏ).`);
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const backup = parseBackupJson(text);

      if (backup.lessonSource) setLessonSource(backup.lessonSource);

      if (backup.basket.length > 0) {
        setBasket((prev) => {
          const seen = new Set(prev.map((c) => `${c.Type}::${c.Front.trim()}`));
          const merged = [...prev];
          for (const card of backup.basket) {
            const key = `${card.Type}::${(card.Front ?? '').trim()}`;
            if (card.Front?.trim() && !seen.has(key)) {
              seen.add(key);
              merged.push(card);
            }
          }
          return merged;
        });
      }

      if (backup.history.length > 0) {
        await putManyHistoryEntries(backup.history);
        const refreshed = await getAllHistoryEntries();
        setHistory(refreshed);
      }

      showToast(
        `Đã khôi phục ${backup.history.length} bài lịch sử và gộp ${backup.basket.length} thẻ từ file sao lưu.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc file sao lưu JSON.');
    }
  };

  const speedPercent = ((speech.rate - 0.7) / (1.0 - 0.7)) * 100;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky header with study controls */}
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-hanko text-base font-bold text-white shadow-2xs font-jp"
              aria-hidden="true"
            >
              日
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                JPD113 Nihongo Lens
              </h1>
              <p className="text-[11px] font-medium text-ink-muted">
                No Romaji · Gemini 2.5 Flash · Anki Export
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Active recall toggles */}
            <div className="flex items-center gap-1 rounded-lg border border-line bg-washi p-0.5">
              <button
                type="button"
                onClick={() => setShowFurigana((v) => !v)}
                aria-pressed={showFurigana}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showFurigana
                    ? 'bg-paper text-matcha shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {showFurigana ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Furigana
              </button>

              <button
                type="button"
                onClick={() => setShowMeaning((v) => !v)}
                aria-pressed={showMeaning}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showMeaning
                    ? 'bg-paper text-ink shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {showMeaning ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Nghĩa Việt
              </button>
            </div>

            {/* TTS speed control (0.7x - 1.0x) */}
            <div className="flex items-center gap-2 rounded-lg border border-line bg-washi px-3 py-1.5">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-hanko" aria-hidden="true" />
              <label htmlFor={speedId} className="whitespace-nowrap text-xs font-medium text-ink-muted">
                Tốc độ: <strong className="text-ink">{speech.rate.toFixed(2)}x</strong>
              </label>
              <input
                id={speedId}
                type="range"
                min={0.7}
                max={1.0}
                step={0.05}
                value={speech.rate}
                onChange={(e) => speech.setRate(Number(e.target.value))}
                style={{ '--progress': `${speedPercent}%` } as React.CSSProperties}
                className="brand-slider w-20 cursor-pointer"
              />
            </div>

            {/* History button */}
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-indigo-jp/50 hover:bg-indigo-soft hover:text-indigo-jp"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Lịch sử
              <span className="rounded-full bg-indigo-jp px-1.5 py-0.5 text-[11px] font-bold text-white">
                {history.length}
              </span>
            </button>

            {/* Basket button */}
            <button
              type="button"
              onClick={() => setBasketOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-hanko/50 hover:bg-hanko-soft hover:text-hanko"
            >
              <FolderArchive className="h-4 w-4" aria-hidden="true" />
              Giỏ Anki
              <span className="rounded-full bg-hanko px-1.5 py-0.5 text-[11px] font-bold text-white">
                {basket.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Voice availability notice */}
        {speech.supported && speech.voicesReady && !speech.hasJapaneseVoice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Trình duyệt chưa tìm thấy giọng đọc tiếng Nhật (<code>ja-JP</code>). Hãy thử mở trên Edge/Chrome hoặc cài thêm gói ngôn ngữ tiếng Nhật trên Windows (Settings → Time &amp; Language → Language &amp; region → Japanese).
            </p>
          </div>
        )}

        {/* Voice selector if multiple Japanese voices exist */}
        {speech.japaneseVoices.length > 1 && (
          <div className="flex items-center justify-end gap-2 text-xs text-ink-muted">
            <label htmlFor={voiceSelectId}>Giọng đọc Nhật:</label>
            <select
              id={voiceSelectId}
              value={speech.selectedVoiceURI}
              onChange={(e) => speech.setSelectedVoiceURI(e.target.value)}
              className="rounded-md border border-line bg-paper px-2 py-1 text-xs text-ink"
            >
              {speech.japaneseVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* BYOK API Key bar */}
        <ApiKeyBar
          apiKey={userApiKey}
          status={apiStatus}
          onSave={handleSaveApiKey}
          onClear={handleClearApiKey}
        />

        {/* Upload / Paste section */}
        <ImageDropzone
          image={image}
          lessonSource={lessonSource}
          onLessonSourceChange={setLessonSource}
          onFileSelected={handleFileSelected}
          onClearImage={() => {
            setImage(null);
            setErrorMsg(null);
          }}
          onAnalyze={handleAnalyze}
          onLoadSample={handleLoadSample}
          isLoading={isLoading}
          apiConfigured={apiStatus.configured}
        />

        {/* Results */}
        {result && (
          <div className="space-y-8">
            <DialogueSection
              dialogues={result.dialogues}
              showFurigana={showFurigana}
              showMeaning={showMeaning}
              speech={speech}
            />

            <GrammarSection
              grammar={result.grammar}
              showFurigana={showFurigana}
              speech={speech}
            />

            <AnkiCardsTable
              cards={result.ankiCards}
              showFurigana={showFurigana}
              showMeaning={showMeaning}
              speech={speech}
              onUpdateCard={handleUpdateCard}
              onToggleCard={handleToggleCard}
              onToggleAll={handleToggleAll}
              onDeleteCard={handleDeleteCard}
              onAddBlankCard={handleAddBlankCard}
              onDownload={handleDownload}
              onSaveToBasket={handleSaveToBasket}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-line bg-paper/70 py-4 text-center text-xs text-ink-muted">
        Chạy hoàn toàn trên trình duyệt (Vite + React + Tailwind CSS) · API Key chỉ lưu cục bộ trên thiết bị của bạn, không gửi lên GitHub
      </footer>

      {/* Floating notifications (fixed position -> 0px layout shift, never pushes buttons down) */}
      <div
        className="pointer-events-none fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:right-5 sm:w-full sm:max-w-md"
        aria-live="polite"
      >
        {errorMsg && (
          <div
            role="alert"
            className="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-lg"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <p>{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="shrink-0 cursor-pointer text-xs font-semibold text-red-700 underline hover:text-red-900"
            >
              Đóng
            </button>
          </div>
        )}

        {toastMsg && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-matcha/30 bg-paper px-4 py-2.5 text-sm font-medium text-matcha shadow-lg ring-1 ring-matcha/15">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>

      <ExportBasketDialog
        open={basketOpen}
        onClose={() => setBasketOpen(false)}
        cards={basket}
        showFurigana={showFurigana}
        onRemoveCard={(id) => setBasket((prev) => prev.filter((c) => c.id !== id))}
        onClearAll={() => {
          setBasket([]);
          setBasketOpen(false);
          showToast('Đã xóa toàn bộ Giỏ Anki.');
        }}
        onExport={() => {
          downloadAnkiTxt(basket, `${lessonSource || 'JPD113'}_TongHop`);
          showToast(`Đã xuất file gộp gồm ${basket.length} thẻ Anki (.txt).`);
        }}
      />

      <HistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        entries={history}
        onLoadEntry={handleLoadHistoryEntry}
        onDeleteEntry={handleDeleteHistoryEntry}
        onClearAll={handleClearHistory}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />
    </div>
  );
}

export default App;
