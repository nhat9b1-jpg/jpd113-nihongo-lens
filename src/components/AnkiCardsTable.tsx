import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Pencil,
  Plus,
  Square,
  Trash2,
  Volume2,
  FolderPlus,
} from 'lucide-react';
import type { AnkiCard, AnkiCardFields, AnkiCardType, AnkiFilterTab } from '../types';
import type { SpeechController } from '../hooks/useSpeech';
import { RubyText } from './RubyText';

interface AnkiCardsTableProps {
  cards: AnkiCard[];
  showFurigana: boolean;
  showMeaning: boolean;
  speech: SpeechController;
  onUpdateCard: (id: string, patch: Partial<AnkiCard>) => void;
  onToggleCard: (id: string) => void;
  onToggleAll: (ids: string[], checked: boolean) => void;
  onDeleteCard: (id: string) => void;
  onAddBlankCard: (type: AnkiCardType) => void;
  onDownload: (selectedCards: AnkiCard[]) => void;
  onSaveToBasket: (selectedCards: AnkiCard[]) => void;
}

const EDITABLE_KEYS: Array<Exclude<keyof AnkiCardFields, 'Type' | 'Audio'>> = [
  'Front',
  'Reading',
  'Meaning',
  'Example',
  'ExampleMeaning',
  'Note',
];

export function AnkiCardsTable({
  cards,
  showFurigana,
  showMeaning,
  speech,
  onUpdateCard,
  onToggleCard,
  onToggleAll,
  onDeleteCard,
  onAddBlankCard,
  onDownload,
  onSaveToBasket,
}: AnkiCardsTableProps) {
  const [activeTab, setActiveTab] = useState<AnkiFilterTab>('all');
  const [editingId, setEditingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let vocab = 0;
    let kanji = 0;
    let selected = 0;
    for (const c of cards) {
      if (c.Type === 'Từ vựng') vocab += 1;
      else kanji += 1;
      if (c.selected) selected += 1;
    }
    return { all: cards.length, vocab, kanji, selected };
  }, [cards]);

  const visibleCards = useMemo(() => {
    if (activeTab === 'vocab') return cards.filter((c) => c.Type === 'Từ vựng');
    if (activeTab === 'kanji') return cards.filter((c) => c.Type === 'Kanji');
    return cards;
  }, [cards, activeTab]);

  const selectedCards = useMemo(() => cards.filter((c) => c.selected), [cards]);
  const allVisibleSelected =
    visibleCards.length > 0 && visibleCards.every((c) => c.selected);

  const tabs: Array<{ id: AnkiFilterTab; label: string; count: number }> = [
    { id: 'all', label: 'Tất cả', count: counts.all },
    { id: 'vocab', label: 'Từ vựng', count: counts.vocab },
    { id: 'kanji', label: 'Kanji', count: counts.kanji },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIdx];
      setActiveTab(targetTab.id);
      document.getElementById(`anki-tab-${targetTab.id}`)?.focus();
    }
  };

  return (
    <section
      aria-labelledby="anki-heading"
      className="rounded-2xl border border-line bg-paper p-5 shadow-xs sm:p-6"
    >
      {/* Header & actions */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="anki-heading" className="text-lg font-semibold text-ink">
            Bảng thẻ Anki (JPD113 - No Romaji)
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Đủ 8 trường chuẩn UTF-8 + BOM · Nhấn biểu tượng bút để sửa trước khi tải · Cột{' '}
            <code className="rounded bg-sand px-1">Audio</code> luôn để trống
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddBlankCard(activeTab === 'kanji' ? 'Kanji' : 'Từ vựng')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-sand"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Thêm thẻ
          </button>

          <button
            type="button"
            onClick={() => onSaveToBasket(selectedCards)}
            disabled={selectedCards.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-matcha/40 bg-matcha-soft px-3 py-2 text-xs font-semibold text-matcha transition-colors hover:bg-matcha hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Lưu vào Giỏ ({selectedCards.length})
          </button>

          <button
            type="button"
            onClick={() => onDownload(selectedCards)}
            disabled={selectedCards.length === 0}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-hanko px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-hanko-dark disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Tải file Anki (.txt)
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-line">
        <div role="tablist" aria-label="Lọc loại thẻ Anki" className="flex gap-1 overflow-x-auto">
          {tabs.map((tab, index) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`anki-tab-${tab.id}`}
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className="anki-tab shrink-0 cursor-pointer px-3.5 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {tab.label}{' '}
                <span className="ml-1 rounded-full bg-sand px-1.5 py-0.5 text-xs text-ink-muted">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <label className="hidden shrink-0 cursor-pointer items-center gap-2 pb-2 text-xs font-medium text-ink-muted sm:inline-flex">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={(e) => onToggleAll(visibleCards.map((c) => c.id), e.target.checked)}
            className="h-4 w-4 rounded border-line"
          />
          <span>Chọn tất cả ({counts.selected}/{counts.all})</span>
        </label>
      </div>

      {/* Tab panel & responsive table */}
      <div
        role="tabpanel"
        aria-labelledby={`anki-tab-${activeTab}`}
        className="mt-2"
      >
        {visibleCards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-washi py-10 text-center text-sm text-ink-muted">
            Chưa có thẻ nào trong mục này.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="anki-table-caption"
            className="anki-table-wrapper rounded-xl border border-line"
          >
            <table className="anki-table text-left text-sm">
              <caption id="anki-table-caption" className="visually-hidden">
                Danh sách thẻ từ vựng và Kanji chuẩn Anki JPD113 - No Romaji
              </caption>
              <thead className="bg-sand text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <tr>
                  <th scope="col" className="w-10 border-b border-line px-3 py-3 text-center">
                    <span className="visually-hidden">Chọn xuất</span>
                    <button
                      type="button"
                      onClick={() => onToggleAll(visibleCards.map((c) => c.id), !allVisibleSelected)}
                      aria-label={allVisibleSelected ? 'Bỏ chọn tất cả thẻ đang hiển thị' : 'Chọn tất cả thẻ đang hiển thị'}
                      className="cursor-pointer align-middle text-ink-muted hover:text-ink"
                    >
                      {allVisibleSelected ? (
                        <CheckSquare className="h-4 w-4 text-hanko" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </th>
                  <th scope="col" className="w-24 border-b border-line px-3 py-3">
                    Type
                  </th>
                  <th scope="col" className="min-w-40 border-b border-line px-3 py-3">
                    Front
                  </th>
                  <th scope="col" className="min-w-36 border-b border-line px-3 py-3">
                    Reading
                  </th>
                  <th scope="col" className="min-w-44 border-b border-line px-3 py-3">
                    Meaning
                  </th>
                  <th scope="col" className="min-w-52 border-b border-line px-3 py-3">
                    Example
                  </th>
                  <th scope="col" className="min-w-44 border-b border-line px-3 py-3">
                    ExampleMeaning
                  </th>
                  <th scope="col" className="min-w-40 border-b border-line px-3 py-3">
                    Note
                  </th>
                  <th scope="col" className="w-24 border-b border-line px-3 py-3 text-right">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 bg-paper">
                {visibleCards.map((card) => {
                  const isEditing = editingId === card.id;
                  const isKanji = card.Type === 'Kanji';
                  const frontSpeakId = `${card.id}-front`;
                  const exampleSpeakId = `${card.id}-ex`;

                  return (
                    <tr
                      key={card.id}
                      className={`align-top transition-colors ${
                        card.selected ? 'bg-paper' : 'bg-washi/70 opacity-65'
                      }`}
                    >
                      {/* Sticky row header on desktop holds checkbox + Front label nicely? Keep checkbox in td, Front as th */}
                      <td data-label="Chọn" className="px-3 py-3 text-center">
                        <label className="inline-flex cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            checked={card.selected}
                            onChange={() => onToggleCard(card.id)}
                            aria-label={`Chọn thẻ ${card.Front}`}
                            className="h-4 w-4 rounded border-line"
                          />
                        </label>
                      </td>

                      <td data-label="Type" className="px-3 py-3">
                        {isEditing ? (
                          <select
                            value={card.Type}
                            aria-label="Loại thẻ"
                            onChange={(e) => {
                              const nextType = e.target.value as AnkiCardType;
                              onUpdateCard(card.id, {
                                Type: nextType,
                                Reading: nextType === 'Từ vựng' ? '' : card.Reading,
                              });
                            }}
                            className="w-full rounded border border-line bg-paper px-2 py-1 text-xs font-medium text-ink"
                          >
                            <option value="Từ vựng">Từ vựng</option>
                            <option value="Kanji">Kanji</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isKanji
                                ? 'bg-matcha-soft text-matcha'
                                : 'bg-hanko-soft text-hanko'
                            }`}
                          >
                            {card.Type}
                          </span>
                        )}
                      </td>

                      <th
                        scope="row"
                        className="sticky-col bg-paper px-3 py-3 font-normal text-ink"
                      >
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="Front"
                            value={card.Front}
                            onChange={(e) => onUpdateCard(card.id, { Front: e.target.value })}
                            className="font-jp w-full rounded border border-line bg-washi px-2 py-1 text-sm text-ink"
                          />
                        ) : (
                          <div className="flex items-start gap-2">
                            <span className={isKanji ? 'font-jp text-2xl font-bold' : 'text-base font-medium leading-loose'}>
                              {isKanji ? (
                                <span lang="ja">{card.Front}</span>
                              ) : (
                                <RubyText text={card.Front} showFurigana={showFurigana} />
                              )}
                            </span>
                            {!isKanji && (
                              <button
                                type="button"
                                onClick={() => speech.speak(card.Front, frontSpeakId)}
                                disabled={!speech.supported}
                                aria-label={`Phát âm từ ${card.Front}`}
                                className={`mt-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
                                  speech.speakingId === frontSpeakId
                                    ? 'border-hanko bg-hanko text-white'
                                    : 'border-line bg-washi text-ink-muted hover:border-hanko hover:text-hanko'
                                }`}
                              >
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </th>

                      <td data-label="Reading" className="px-3 py-3 text-xs text-ink-muted">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="Reading"
                            value={card.Reading}
                            disabled={!isKanji}
                            placeholder={isKanji ? '音: ニチ ｜ 訓: ひ' : '(Trống)'}
                            onChange={(e) => onUpdateCard(card.id, { Reading: e.target.value })}
                            className="font-jp w-full rounded border border-line bg-washi px-2 py-1 text-xs text-ink disabled:opacity-50"
                          />
                        ) : (
                          <span className="font-jp" lang={card.Reading ? 'ja' : undefined}>
                            {card.Reading || '—'}
                          </span>
                        )}
                      </td>

                      <td data-label="Meaning" className="px-3 py-3 text-ink">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="Meaning"
                            value={card.Meaning}
                            onChange={(e) => onUpdateCard(card.id, { Meaning: e.target.value })}
                            className="w-full rounded border border-line bg-washi px-2 py-1 text-sm text-ink"
                          />
                        ) : showMeaning ? (
                          <span className="text-sm">{card.Meaning}</span>
                        ) : (
                          <span className="rounded bg-sand px-2 py-0.5 text-xs text-ink-muted">
                            Đang ẩn nghĩa
                          </span>
                        )}
                      </td>

                      <td data-label="Example" className="px-3 py-3">
                        {isEditing ? (
                          <textarea
                            rows={2}
                            aria-label="Example"
                            value={card.Example}
                            onChange={(e) => onUpdateCard(card.id, { Example: e.target.value })}
                            className="font-jp w-full rounded border border-line bg-washi px-2 py-1 text-xs text-ink"
                          />
                        ) : (
                          <div className="flex items-start gap-1.5">
                            <div className="text-sm leading-loose text-ink">
                              <RubyText text={card.Example} showFurigana={showFurigana} />
                            </div>
                            {card.Example && (
                              <button
                                type="button"
                                onClick={() => speech.speak(card.Example, exampleSpeakId)}
                                disabled={!speech.supported}
                                aria-label="Phát âm ví dụ"
                                className={`mt-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${
                                  speech.speakingId === exampleSpeakId
                                    ? 'border-hanko bg-hanko text-white'
                                    : 'border-line bg-washi text-ink-muted hover:border-hanko hover:text-hanko'
                                }`}
                              >
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td data-label="ExampleMeaning" className="px-3 py-3 text-xs text-ink-muted">
                        {isEditing ? (
                          <textarea
                            rows={2}
                            aria-label="ExampleMeaning"
                            value={card.ExampleMeaning}
                            onChange={(e) =>
                              onUpdateCard(card.id, { ExampleMeaning: e.target.value })
                            }
                            className="w-full rounded border border-line bg-washi px-2 py-1 text-xs text-ink"
                          />
                        ) : showMeaning ? (
                          card.ExampleMeaning
                        ) : (
                          '•••'
                        )}
                      </td>

                      <td data-label="Note" className="px-3 py-3 text-xs text-ink-muted">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="Note"
                            value={card.Note}
                            onChange={(e) => onUpdateCard(card.id, { Note: e.target.value })}
                            className="w-full rounded border border-line bg-washi px-2 py-1 text-xs text-ink"
                          />
                        ) : (
                          card.Note
                        )}
                      </td>

                      <td data-label="Thao tác" className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              // Tự dọn các trường về rỗng khi hoàn tất chỉnh sửa
                              if (isEditing) {
                                const cleaned: Partial<
                                  Pick<AnkiCardFields, Exclude<keyof AnkiCardFields, 'Type' | 'Audio'>>
                                > = {};
                                for (const k of EDITABLE_KEYS) {
                                  cleaned[k] = card[k].trim();
                                }
                                if (card.Type === 'Từ vựng') cleaned.Reading = '';
                                onUpdateCard(card.id, cleaned);
                                setEditingId(null);
                              } else {
                                setEditingId(card.id);
                              }
                            }}
                            aria-label={isEditing ? 'Xong chỉnh sửa thẻ' : `Chỉnh sửa thẻ ${card.Front}`}
                            className={`cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                              isEditing
                                ? 'bg-matcha text-white hover:bg-matcha/90'
                                : 'text-ink-muted hover:bg-sand hover:text-ink'
                            }`}
                          >
                            {isEditing ? 'Xong' : <Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteCard(card.id)}
                            aria-label={`Xóa thẻ ${card.Front}`}
                            className="cursor-pointer rounded-md p-1.5 text-ink-muted transition-colors hover:bg-hanko-soft hover:text-hanko"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
