export interface FuriganaSegment {
  text: string;
  reading?: string;
}

const FURIGANA_TOKEN_RE = /([\u4E00-\u9FFF\u3400-\u4DBF々ヶ]+)\[([^\]]+)\]/g;

/**
 * Tách chuỗi dạng "お 元気[げんき]です。" thành các đoạn thường và đoạn có <ruby>.
 */
export function parseFuriganaSegments(input: string): FuriganaSegment[] {
  if (!input) return [];

  const segments: FuriganaSegment[] = [];
  let lastIndex = 0;

  FURIGANA_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = FURIGANA_TOKEN_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index) });
    }
    segments.push({
      text: match[1],
      reading: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments;
}

/**
 * Loại bỏ hoàn toàn phần [ふりがな] và khoảng trắng dư giữa ký tự tiếng Nhật
 * để gửi chuỗi sạch cho Web Speech API (TTS không đọc lẫn ngoặc vuông).
 */
export function stripFuriganaForSpeech(input: string): string {
  if (!input) return '';

  return input
    .replace(/\[[^\]]*\]/g, '')
    // Đổi dấu chấm giữa phân cách 2 từ ghép Kanji thành khoảng ngắt tự nhiên
    .replace(/\s*[・•]\s*/g, '、')
    // Bỏ khoảng trắng nhân tạo đặt trước Kanji cho Anki (VD: "お 元気" -> "お元気")
    .replace(
      /([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF々])\s+([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF々])/g,
      '$1$2',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Đảm bảo có khoảng trắng đứng trước cụm Kanji[ふりがな] khi ký tự ngay trước nó là Kana
 * để Anki hiển thị Furigana chuẩn (VD: "お元気[げんき]" -> "お 元気[げんき]").
 */
export function ensureAnkiKanjiSpacing(input: string): string {
  if (!input) return '';

  return input
    .replace(
      /([\u3040-\u309F\u30A0-\u30FF])([\u4E00-\u9FFF\u3400-\u4DBF々ヶ]+\[[^\]]+\])/g,
      '$1 $2',
    )
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Chuẩn hóa dấu phân cách cho thẻ Kanji theo đúng spec:
 * - Example: " ・ " (có khoảng trắng hai bên)
 * - ExampleMeaning: " • " (có khoảng trắng hai bên)
 */
export function normalizeKanjiExampleSeparator(input: string): string {
  if (!input) return '';
  return input
    .split(/\s*[・•]\s*/)
    .map((part) => ensureAnkiKanjiSpacing(part.trim()))
    .filter(Boolean)
    .join(' ・ ');
}

export function normalizeKanjiMeaningSeparator(input: string): string {
  if (!input) return '';
  return input
    .split(/\s*[•・]\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' • ');
}
