// 장한 마진 대시보드 진입점 — margin.html 전용. 기존 모듈 · 견적서 · 백과사전과 따로 묶인다.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { TooltipProvider } from '@foodcook/ui';
import { getCurrentToken } from '@/utils/token';
import MarginLayout from './components/MarginLayout';
import PageA from './pages/PageA';
import PageB from './pages/PageB';
import './styles.css';

// 기존 모듈과 같은 방식으로 #/?token= 을 받아 둔다(목데이터라 지금은 쓰지 않는다)
getCurrentToken();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <HashRouter>
        <Routes>
          <Route element={<MarginLayout />}>
            <Route index element={<Navigate to="/a" replace />} />
            {/* 시안 A — 한 화면에 요약 · 품목 · 확인 필요를 모두 */}
            <Route path="a" element={<PageA />} />
            {/* 시안 B — 탭 3개(?tab=summary | products | check) */}
            <Route path="b" element={<PageB />} />
            <Route path="*" element={<Navigate to="/a" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </TooltipProvider>
  </StrictMode>,
);
