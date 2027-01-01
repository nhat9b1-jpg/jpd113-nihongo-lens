# JPD113 Nihongo Lens

Ứng dụng web học tiếng Nhật sơ cấp (Vite + React + TypeScript + Tailwind CSS) dùng model `gemini-2.5-flash` để trích xuất ảnh giáo trình thành hội thoại, ngữ pháp và thẻ Anki (`JPD113 - No Romaji`), hỗ trợ phát âm TTS tiếng Nhật (`ja-JP`) và xuất file `.txt` chuẩn UTF-8 + BOM.

## Bảo mật (BYOK — Bring Your Own Key)

- Khi deploy lên **GitHub Pages**, ứng dụng **không nhúng bất kỳ API Key nào** vào mã nguồn hay file build (`dist/`).
- Mỗi người dùng tự dán **Gemini API Key** của riêng mình vào mục **Gemini API Key (BYOK)** trên giao diện. Key chỉ lưu cục bộ trong `localStorage` của trình duyệt và gửi thẳng tới Google Gemini.
- **Lịch sử học tập** được lưu cục bộ bằng `IndexedDB` trên chính thiết bị đó, kèm tính năng **Sao lưu / Khôi phục JSON** (file sao lưu không chứa API Key).

## Chạy local

```bash
npm install
npm run dev
```

*(Tùy chọn local: tạo file `.env` từ `.env.example` và điền `VITE_GEMINI_API_KEY`. Ở chế độ `npm run build`, Vite được cấu hình không nhúng `VITE_*` vào bundle.)*

## Deploy GitHub Pages

1. Đẩy mã nguồn lên nhánh `main` của repo GitHub.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` sẽ tự động build và xuất bản trang web.
