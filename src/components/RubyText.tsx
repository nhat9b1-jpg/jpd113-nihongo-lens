import { parseFuriganaSegments } from '../utils/furigana';

interface RubyTextProps {
  text: string;
  showFurigana: boolean;
  className?: string;
}

/**
 * Hiển thị chuỗi chứa cú pháp Anki `学生[がくせい]` thành thẻ HTML `<ruby>` chuẩn.
 * Khi `showFurigana = false`, ẩn phần `<rt>` để luyện đọc chủ động (Active Recall).
 */
export function RubyText({ text, showFurigana, className = '' }: RubyTextProps) {
  const segments = parseFuriganaSegments(text);

  return (
    <span className={`font-jp ${className}`} lang="ja">
      {segments.map((seg, idx) =>
        seg.reading ? (
          <ruby key={idx}>
            {seg.text}
            {showFurigana ? (
              <>
                <rp>(</rp>
                <rt>{seg.reading}</rt>
                <rp>)</rp>
              </>
            ) : null}
          </ruby>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </span>
  );
}
