import axios from 'axios';
import { PATH } from '@/constants/api-path';
import { getCurrentToken } from '@/utils/token';
import { recordApiLog } from '@/libs/dev-api-monitor';

// 기본 API 인스턴스
const createInstance = (baseURL?: string, serverName = 'API') => {
  const instance = axios.create({
    baseURL: baseURL || PATH.base,
  });

  instance.interceptors.request.use(
    (config) => {
      const newConfig = { ...config };
      const token = getCurrentToken();

      if (token) {
        newConfig.headers.Authorization = `Bearer ${token}`;
      }

      // newConfig.headers.Authorization = `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VybmFtZSI6ImFkbWluIiwicGhvbmVfbnVtIjoiMDEwMzQzMzU2NzMiLCJwaG9uZV9udW1iZXIiOiIwMTAzNDMzNTY3MyIsImVtYWlsIjoieWFyZ2V1NThAZ21haWwuY29tIn0.OyqgJy7_fE4gleCI5yvi7muDkoiRHtf0ZE0-vlro3zc`;
      return newConfig;
    },
    (err) => Promise.reject(err),
  );

  // 개발 환경 전용: 요청 결과를 DevApiBadge에 기록 (에러는 그대로 다음 핸들러로 전달)
  if (import.meta.env.DEV) {
    const log = (config: any, status: number | 'ERR') =>
      recordApiLog({
        server: serverName,
        method: (config?.method ?? 'get').toUpperCase(),
        url: `${config?.baseURL ?? ''}${config?.url ?? ''}`,
        status,
      });
    instance.interceptors.response.use(
      (response) => {
        log(response.config, response.status);
        return response;
      },
      (error) => {
        log(error?.config, error?.response?.status ?? 'ERR');
        return Promise.reject(error);
      },
    );
  }

  instance.interceptors.response.use(undefined, (error) => {
    const { response } = error;

    if (response.status === 302) {
      return Promise.resolve({
        data: { ...response.data, status: response.status },
      });
    }

    if (response.status === 500) {
      return Promise.reject({
        status: 500,
        code: 99999,
        message: 'Network Error',
      });
    }

    return Promise.reject({
      ...response.data,
      status: response.status,
    });
  });

  return instance;
};

// 대시보드 API 인스턴스
const API = createInstance(undefined, 'API');
// ERP API 인스턴스 (야채매입, 사용자통합관리)
const ERP_API = createInstance(PATH.erp, 'ERP_API');

const TEST_ERP_API = createInstance(PATH.test_erp, 'TEST_ERP_API');

export { API, ERP_API, TEST_ERP_API };
