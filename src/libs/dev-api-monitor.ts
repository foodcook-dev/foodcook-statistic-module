// 개발 환경 전용: 실제로 나간 API 요청을 기록해 DevApiBadge에서 보여준다.
export type ApiLogEntry = {
  id: number;
  server: string;
  method: string;
  url: string;
  status: number | 'ERR';
  at: number;
};

const MAX_LOGS = 30;
let logs: ApiLogEntry[] = [];
let seq = 0;
const listeners = new Set<() => void>();

export const recordApiLog = (entry: Omit<ApiLogEntry, 'id' | 'at'>) => {
  logs = [{ ...entry, id: ++seq, at: Date.now() }, ...logs].slice(0, MAX_LOGS);
  listeners.forEach((listener) => listener());
};

export const subscribeApiLogs = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getApiLogs = () => logs;
