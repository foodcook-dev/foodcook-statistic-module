import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    // cook-ui(@foodcook/ui)와 앱이 같은 React · 라우터를 쓰게 한다
    dedupe: ['react', 'react-dom', 'react-router'],
  },
  build: {
    rollupOptions: {
      // 기존 모듈(index.html) · 견적서 프로토타입(quote.html) · 정산 백과사전(guide.html)을 따로 묶는다 — 스타일이 섞이지 않는다
      input: {
        index: path.resolve(__dirname, 'index.html'),
        quote: path.resolve(__dirname, 'quote.html'),
        guide: path.resolve(__dirname, 'guide.html'),
        margin: path.resolve(__dirname, 'margin.html'),
      },
    },
  },
});
