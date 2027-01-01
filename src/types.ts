export type AnkiCardType = 'Từ vựng' | 'Kanji';

export interface DialogueItem {
  id: string;
  speaker?: string;
  japanese: string;
  furigana: string;
  vietnamese: string;
}

export interface GrammarItem {
  id: string;
  pattern: string;
  explanation: string;
  example: string;
}

/**
 * 8 trường BẮT BUỘC khớp đúng Note Type "JPD113 - No Romaji" trong Anki.
 */
export interface AnkiCardFields {
  Type: AnkiCardType;
  Front: string;
  Reading: string;
  Meaning: string;
  Audio: '';
  Example: string;
  ExampleMeaning: string;
  Note: string;
}

export interface AnkiCard extends AnkiCardFields {
  id: string;
  selected: boolean;
}

export interface ExtractionResult {
  dialogues: DialogueItem[];
  grammar: GrammarItem[];
  ankiCards: AnkiCard[];
}

export type AnkiFilterTab = 'all' | 'vocab' | 'kanji';

export interface HistoryEntry {
  id: string;
  createdAt: string;
  lessonSource: string;
  imageName?: string;
  result: ExtractionResult;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  lessonSource: string;
  basket: AnkiCard[];
  history: HistoryEntry[];
}
