// 주문 상세 — mock/orders.json 은 git 에 올리지 않아 없을 수 있다(없으면 missing)
import { useEffect, useState } from 'react';
import type { OrdersFile } from '../types';

// 파일이 없으면 빈 객체가 되어 빌드가 깨지지 않는다
const files = import.meta.glob<{ default: OrdersFile }>('../mock/orders.json');
const loader: (() => Promise<{ default: OrdersFile }>) | undefined = Object.values(files)[0];

let cache: Promise<OrdersFile> | undefined;

export type OrdersState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; data: OrdersFile };

export function useOrders(): OrdersState {
  const [state, setState] = useState<OrdersState>(
    loader ? { status: 'loading' } : { status: 'missing' },
  );
  useEffect(() => {
    if (!loader) return;
    let alive = true;
    cache ??= loader().then((m) => m.default);
    cache.then(
      (data) => alive && setState({ status: 'ready', data }),
      () => alive && setState({ status: 'error' }),
    );
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
