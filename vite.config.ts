import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command }) => ({
  // Dùng đường dẫn tương đối để chạy mượt trên GitHub Pages với mọi tên repo
  base: './',
  // Chỉ nạp biến VITE_* khi chạy dev local; bản build production tuyệt đối không nhúng API key vào dist/
  envPrefix: command === 'serve' ? 'VITE_' : '__NO_BUILD_ENV__',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: true,
  },
}));
