// 정산 백과사전 진입점 — guide.html 전용. 기존 모듈 · 견적서와 따로 묶인다.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router';
import { TooltipProvider } from '@foodcook/ui';
import { getCurrentToken } from '@/utils/token';
import GuideLayout from './components/GuideLayout';
import HomePage from './pages/HomePage';
import PartnersPage from './pages/PartnersPage';
import IncentivePage from './pages/IncentivePage';
import JangsungPage from './pages/JangsungPage';
import NotesPage from './pages/NotesPage';
import './styles.css';

// 기존 모듈과 같은 방식으로 #/?token= 을 받아 둔다(정적 페이지라 지금은 쓰지 않는다)
getCurrentToken();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <HashRouter>
        <Routes>
          <Route element={<GuideLayout />}>
            {/* 처음 보는 분께: 돈의 흐름 · 정산 3종 · 용어 사전 (?term=) */}
            <Route index element={<HomePage />} />
            {/* 파트너사 정산: 수랑 · 싱싱 · 장한 (?p=) */}
            <Route path="partners" element={<PartnersPage />} />
            {/* 프랜차이즈 장려금 (?id= 상세 드로어) */}
            <Route path="incentive" element={<IncentivePage />} />
            {/* 장한유통(정성유통) PB 정산 (?brand=) */}
            <Route path="jangsung" element={<JangsungPage />} />
            {/* 헷갈리기 쉬운 점 */}
            <Route path="notes" element={<NotesPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </TooltipProvider>
  </StrictMode>,
);
