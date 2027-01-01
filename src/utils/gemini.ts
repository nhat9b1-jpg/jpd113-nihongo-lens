import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { AnkiCard, AnkiCardType, DialogueItem, ExtractionResult, GrammarItem } from '../types';
import {
  ensureAnkiKanjiSpacing,
  normalizeKanjiExampleSeparator,
  normalizeKanjiMeaningSeparator,
} from './furigana';

const MODEL_NAME = 'gemini-4-hydrogen';

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    dialogues: {
      type: Type.ARRAY,
      description: 'Từng câu hội thoại hoặc câu văn xuất hiện trong ảnh.',
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: {
            type: Type.STRING,
            description: 'Tên người nói nếu có (VD: A, B, 田中), không có thì để chuỗi rỗng "".',
          },
          japanese: {
            type: Type.STRING,
            description: 'Nguyên văn tiếng Nhật như trong ảnh (giữ nguyên Kanji/Kana).',
          },
          furigana: {
            type: Type.STRING,
            description:
              'Cách đọc 100% bằng Hiragana (Katakana giữ nguyên nếu cần) cho toàn bộ câu. TUYỆT ĐỐI KHÔNG dùng Romaji.',
          },
          vietnamese: {
            type: Type.STRING,
            description: 'Bản dịch tiếng Việt sát nghĩa, tự nhiên.',
          },
        },
        required: ['japanese', 'furigana', 'vietnamese'],
      },
    },
    grammar: {
      type: Type.ARRAY,
      description: 'Các điểm ngữ pháp cốt lõi xuất hiện trong ảnh.',
      items: {
        type: Type.OBJECT,
        properties: {
          pattern: {
            type: Type.STRING,
            description: 'Mẫu ngữ pháp (dùng ngoặc 「...」 hoặc N/V/A thay cho ký tự < >).',
          },
          explanation: {
            type: Type.STRING,
            description: 'Giải thích ngắn gọn, dễ hiểu cho người mới học (JPD113).',
          },
          example: {
            type: Type.STRING,
            description: '1 câu ví dụ ngắn kèm dịch Việt, ưu tiên bám sát ngữ cảnh ảnh. KHÔNG dùng Romaji.',
          },
        },
        required: ['pattern', 'explanation', 'example'],
      },
    },
    ankiCards: {
      type: Type.ARRAY,
      description: 'Danh sách thẻ Từ vựng và Kanji trích xuất từ ảnh, đúng 8 trường Anki.',
      items: {
        type: Type.OBJECT,
        properties: {
          Type: {
            type: Type.STRING,
            enum: ['Từ vựng', 'Kanji'],
            description: 'Chỉ nhận đúng giá trị "Từ vựng" hoặc "Kanji".',
          },
          Front: {
            type: Type.STRING,
            description:
              'Từ vựng: 漢字[ふりがな] (thêm khoảng trắng trước Kanji nếu có Hiragana phía trước, VD: "お 元気[げんき]"). Kana thuần ghi bình thường. Kanji: đúng 1 chữ Hán (VD: "日").',
          },
          Reading: {
            type: Type.STRING,
            description:
              'Từ vựng: "". Kanji: ghi âm On/Kun đúng mẫu "音: ニチ・ジツ ｜ 訓: ひ・か".',
          },
          Meaning: {
            type: Type.STRING,
            description:
              'Từ vựng: nghĩa tiếng Việt (có thể ghi ngắn loại từ nếu dễ nhầm như "(Đt nhóm 2)" hoặc "(Tt -na)"). Kanji: HÁN VIỆT VIẾT HOA — nghĩa (VD: "NHẬT — Ngày, Mặt trời").',
          },
          Audio: {
            type: Type.STRING,
            description: 'Luôn để chuỗi rỗng "".',
          },
          Example: {
            type: Type.STRING,
            description:
              'Từ vựng: 1 câu ví dụ ngắn có Furigana, luôn đặt khoảng trắng trước cụm Kanji (VD: "私[わたし]は 学生[がくせい]です。"). Kanji: 2 từ ghép có Furigana ngăn cách bằng " ・ " (VD: "日本[にほん] ・ 毎日[まいにち]").',
          },
          ExampleMeaning: {
            type: Type.STRING,
            description:
              'Nghĩa tiếng Việt của Example. Nếu là Kanji thì ngăn cách bằng " • " (VD: "Nhật Bản • Mỗi ngày").',
          },
          Note: {
            type: Type.STRING,
            description:
              'Từ vựng: nguồn bài học. Kanji: số nét và mẹo nhớ ngắn (VD: "4 nét — hình mặt trời").',
          },
        },
        required: [
          'Type',
          'Front',
          'Reading',
          'Meaning',
          'Audio',
          'Example',
          'ExampleMeaning',
          'Note',
        ],
      },
    },
  },
  required: ['dialogues', 'grammar', 'ankiCards'],
};

function buildPrompt(lessonSource: string): string {
  const sourceLine = lessonSource.trim() || 'Bài 1 — Dekiru Nihongo';
  return `Bạn là giáo viên tiếng Nhật chuyên dạy giáo trình sơ cấp (JPD113 / Dekiru Nihongo / Minna no Nihongo) cho người Việt.
Hãy phân tích kỹ ảnh tài liệu tiếng Nhật được gửi kèm và trích xuất dữ liệu dưới dạng JSON đúng schema với 3 mảng: dialogues, grammar, ankiCards.

QUY TẮC BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG dùng Romaji ở BẤT KỲ trường nào.
2. Không sử dụng ký tự HTML (<, >, &) trong nội dung; nếu cần placeholder ngữ pháp hãy dùng N, V, A hoặc ngoặc vuông/ngoặc 「...」.
3. Mảng "dialogues":
   - Trích xuất từng câu hội thoại (hoặc câu văn chính) theo thứ tự trong ảnh.
   - "japanese": nguyên văn tiếng Nhật (giữ Kanji/Kana gốc).
   - "furigana": cách đọc Hiragana đầy đủ cho toàn câu (từ Katakana giữ nguyên), TUYỆT ĐỐI KHÔNG Romaji.
   - "vietnamese": dịch tiếng Việt sát nghĩa, tự nhiên.
4. Mảng "grammar":
   - Trích xuất các mẫu/điểm ngữ pháp cốt lõi có trong ảnh (1–6 điểm quan trọng nhất).
   - "pattern", "explanation" (giải thích dễ hiểu cho người mới), "example" (câu ví dụ ngắn tiếng Nhật kèm nghĩa Việt, KHÔNG Romaji).
5. Mảng "ankiCards" (trích xuất từ vựng quan trọng và các chữ Kanji xuất hiện trong ảnh, ưu tiên đủ dùng và chính xác):
   Mỗi phần tử BẮT BUỘC đúng 8 trường:
   - "Type": chỉ "Từ vựng" hoặc "Kanji".
   - "Front":
     + Từ vựng: viết kèm Furigana dạng 漢字[ふりがな] (ví dụ: 学生[がくせい], 食[た]べる). Nếu có Hiragana đứng trước Kanji thì THÊM 1 khoảng trắng trước Kanji (ví dụ: "お 元気[げんき]"). Nếu từ chỉ có Hiragana/Katakana thì ghi bình thường, KHÔNG thêm ngoặc vuông.
     + Kanji: chỉ ghi đúng 1 chữ Hán (ví dụ: 日).
   - "Reading":
     + Từ vựng: chuỗi rỗng "".
     + Kanji: ghi âm On/Kun theo đúng mẫu "音: ニチ・ジツ ｜ 訓: ひ・か" (dùng dấu ｜ full-width và ・ giữa các âm).
   - "Meaning":
     + Từ vựng: nghĩa tiếng Việt rõ ràng; với động từ dễ nhầm nhóm hoặc tính từ dễ nhầm đuôi (như きれい, ゆうめい, 帰る), ghi chú ngắn cuối câu như "(Đt nhóm 1)" / "(Tt -na)".
     + Kanji: âm Hán Việt VIẾT HOA + " — " + nghĩa (ví dụ: "NHẬT — Ngày, Mặt trời").
   - "Audio": LUÔN để chuỗi rỗng "".
   - "Example":
     + Từ vựng: 1 câu ví dụ ngắn bám sát ngữ cảnh bài học, có Furigana dạng "私[わたし]は 学生[がくせい]です。" (luôn có khoảng trắng trước cụm Kanji để Anki hiển thị Furigana chuẩn).
     + Kanji: đúng 2 từ ghép tiêu biểu có Furigana ngăn cách bằng " ・ " (có khoảng trắng hai bên dấu chấm giữa, ví dụ: "日本[にほん] ・ 毎日[まいにち]").
   - "ExampleMeaning":
     + Từ vựng: dịch nghĩa câu ví dụ.
     + Kanji: nghĩa 2 từ ghép ngăn cách bằng " • " (có khoảng trắng hai bên dấu chấm tròn, ví dụ: "Nhật Bản • Mỗi ngày").
   - "Note":
     + Từ vựng: ghi đúng "${sourceLine}".
     + Kanji: ghi số nét và mẹo nhớ ngắn (ví dụ: "4 nét — hình mặt trời").

Nếu ảnh chỉ là danh sách từ vựng hoặc bảng Kanji không có hội thoại thì mảng "dialogues" có thể trả mảng rỗng [].`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface RawResponse {
  dialogues?: Array<{
    speaker?: string;
    japanese?: string;
    furigana?: string;
    vietnamese?: string;
  }>;
  grammar?: Array<{
    pattern?: string;
    explanation?: string;
    example?: string;
  }>;
  ankiCards?: Array<{
    Type?: string;
    Front?: string;
    Reading?: string;
    Meaning?: string;
    Audio?: string;
    Example?: string;
    ExampleMeaning?: string;
    Note?: string;
  }>;
}

export interface ApiKeyStatus {
  configured: boolean;
  source: 'user' | 'env' | 'none';
}

export function getApiKeyStatus(userApiKey?: string): ApiKeyStatus {
  const userKey = userApiKey?.trim();
  if (userKey) {
    return { configured: true, source: 'user' };
  }
  const envKey = import.meta.env.DEV ? import.meta.env.VITE_GEMINI_API_KEY?.trim() : undefined;
  if (envKey && envKey !== 'your_gemini_api_key_here') {
    return { configured: true, source: 'env' };
  }
  return { configured: false, source: 'none' };
}

export async function analyzeJapaneseImage(
  base64Image: string,
  mimeType: string,
  lessonSource: string,
  userApiKey?: string,
): Promise<ExtractionResult> {
  const userKey = userApiKey?.trim();
  const envKey = import.meta.env.DEV ? import.meta.env.VITE_GEMINI_API_KEY?.trim() : undefined;
  const apiKey = userKey || (envKey && envKey !== 'your_gemini_api_key_here' ? envKey : '');

  if (!apiKey) {
    throw new Error(
      'Chưa có Gemini API Key. Hãy nhập API Key của bạn vào ô cấu hình phía trên trước khi phân tích ảnh.',
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          role: 'user',
          parts: [
            { text: buildPrompt(lessonSource) },
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });
    responseText = response.text ?? '';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('429') || message.toLowerCase().includes('quota')) {
      throw new Error(
        'Gemini API đang chạm giới hạn tốc độ (429 / Quota). Chờ vài giây rồi thử lại nhé.',
      );
    }
    if (message.includes('401') || message.includes('403') || message.toLowerCase().includes('api key')) {
      throw new Error('API Key không hợp lệ hoặc không có quyền truy cập model gemini-4-hydrogen.');
    }
    throw new Error(`Lỗi khi gọi Gemini API: ${message}`);
  }

  if (!responseText.trim()) {
    throw new Error('Gemini không trả về nội dung. Vui lòng thử ảnh rõ nét hơn.');
  }

  let parsed: RawResponse;
  try {
    parsed = JSON.parse(responseText) as RawResponse;
  } catch {
    throw new Error('Không thể phân tích JSON từ Gemini. Vui lòng thử lại.');
  }

  const dialogues: DialogueItem[] = (parsed.dialogues ?? [])
    .filter((d) => d.japanese?.trim())
    .map((d) => ({
      id: makeId('dlg'),
      speaker: d.speaker?.trim() || undefined,
      japanese: d.japanese!.trim(),
      furigana: (d.furigana ?? '').trim(),
      vietnamese: (d.vietnamese ?? '').trim(),
    }));

  const grammar: GrammarItem[] = (parsed.grammar ?? [])
    .filter((g) => g.pattern?.trim())
    .map((g) => ({
      id: makeId('grm'),
      pattern: g.pattern!.trim(),
      explanation: (g.explanation ?? '').trim(),
      example: (g.example ?? '').trim(),
    }));

  const fallbackSource = lessonSource.trim() || 'Bài 1 — Dekiru Nihongo';

  const ankiCards: AnkiCard[] = (parsed.ankiCards ?? [])
    .filter((c) => c.Front?.trim())
    .map((c) => {
      const cardType: AnkiCardType = c.Type === 'Kanji' ? 'Kanji' : 'Từ vựng';
      const isKanji = cardType === 'Kanji';

      return {
        id: makeId('card'),
        selected: true,
        Type: cardType,
        Front: isKanji
          ? c.Front!.trim().slice(0, 2)
          : ensureAnkiKanjiSpacing(c.Front!.trim()),
        Reading: isKanji ? (c.Reading ?? '').trim() : '',
        Meaning: (c.Meaning ?? '').trim(),
        Audio: '',
        Example: isKanji
          ? normalizeKanjiExampleSeparator(c.Example ?? '')
          : ensureAnkiKanjiSpacing((c.Example ?? '').trim()),
        ExampleMeaning: isKanji
          ? normalizeKanjiMeaningSeparator(c.ExampleMeaning ?? '')
          : (c.ExampleMeaning ?? '').trim(),
        Note: isKanji
          ? (c.Note ?? '').trim()
          : (c.Note ?? '').trim() || fallbackSource,
      };
    });

  return { dialogues, grammar, ankiCards };
}
