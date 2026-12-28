// 견적서 프로토타입 진입점 — quote.html 전용. 기존 모듈(src/index.tsx)과 따로 묶인다.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter, Route, Routes } from 'react-router';
import { ToastViewport, TooltipProvider } from '@foodcook/ui';
import { getCurrentToken } from '@/utils/token';
import QuoteLayout from './components/QuoteLayout';
import EditorPage from './pages/EditorPage';
import ApprovalListPage from './pages/ApprovalListPage';
import ApprovalDetailPage from './pages/ApprovalDetailPage';
import './styles.css';

// 기존 모듈과 같은 방식으로 #/?token= 을 받아 둔다(목업이라 지금은 쓰지 않는다)
getCurrentToken();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <HashRouter>
          <Routes>
            <Route element={<QuoteLayout />}>
              {/* 직원: 견적서 작성 (?estimate=321) */}
              <Route index element={<EditorPage />} />
              {/* 관리자: 결재함 · 결재 상세 */}
              <Route path="approvals" element={<ApprovalListPage />} />
              <Route path="approvals/:requestId" element={<ApprovalDetailPage />} />
            </Route>
          </Routes>
        </HashRouter>
        <ToastViewport />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
);
