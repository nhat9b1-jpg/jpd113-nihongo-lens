import type { AnkiCard } from '../types';

export const ANKI_HEADERS = [
  '#separator:tab',
  '#html:true',
  '#notetype:JPD113 - No Romaji',
  '#columns:Type\tFront\tReading\tMeaning\tAudio\tExample\tExampleMeaning\tNote',
] as const;

/**
 * Làm sạch 1 trường dữ liệu trước khi nối bằng Tab:
 * - Thay thế mọi ký tự \t, \r, \n thừa thành 1 khoảng trắng để không vỡ cột.
 * - Escape &, <, > vì file bật #html:true (tránh Anki nuốt chữ dạng <Danh từ>).
 */
export function sanitizeAnkiField(value: string): string {
  return value
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Sinh nội dung TSV đúng 4 dòng header + các dòng dữ liệu 8 trường.
 */
export function buildAnkiTsv(cards: AnkiCard[]): string {
  const rows = cards.map((card) => {
    const reading = card.Type === 'Từ vựng' ? '' : card.Reading;
    const fields: string[] = [
      card.Type,
      card.Front,
      reading,
      card.Meaning,
      '', // Audio luôn để chuỗi rỗng
      card.Example,
      card.ExampleMeaning,
      card.Note,
    ];
    return fields.map(sanitizeAnkiField).join('\t');
  });

  return [...ANKI_HEADERS, ...rows].join('\n');
}

/**
 * Xuất file .txt mã hóa UTF-8 có BOM (\uFEFF) để import chuẩn vào Anki.
 */
export function downloadAnkiTxt(cards: AnkiCard[], filenamePrefix = 'JPD113_Anki'): void {
  if (cards.length === 0) return;

  const tsv = buildAnkiTsv(cards);
  const blob = new Blob(['\uFEFF' + tsv], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const safePrefix = filenamePrefix
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .replace(/^_+|_+$/g, '') || 'JPD113_Anki';

  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safePrefix}_${dateStamp}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Thu hồi URL sau 1 nhịp để đảm bảo trình duyệt kịp tải file
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
