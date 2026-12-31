// 장한 마진 계산 기준 — docs/장한마진-대시보드-기준.md 와 같은 값. 바꾸면 문서도 같이 고친다
import { JANGSUNG_INCENTIVE_RATE } from '@/settlement-guide/config/jangsung-pb';
import type { Group } from '../types';

/** 장한유통 앱 사용료 % — ERP 는 '주식회사 장한유통' 3.3% 로 저장돼 있지만 실제 정산은 6.6% */
export const APP_FEE_RATE = 6.6;

/** 정성유통 장려금 % — 정성유통 브랜드 전체 매출(부가세 제외)에 곱한다. 규칙 원본은 백과사전 jangsung-pb.ts */
export const SALES_INCENTIVE_RATE = JANGSUNG_INCENTIVE_RATE;

/** 장한유통 파트너사 id — 1 장한유통(야채) · 2 주식회사 장한유통 */
export const JANGHAN_PARTNER_IDS = [1, 2];

/** 물류수수료 기준표(LOGISTICS_RULES)의 브랜드명 → ERP 브랜드명 */
export const LOGISTICS_BRAND_ALIAS: Record<string, string> = {
  박만석: '박만석 돼지곰탕',
};

/** 정산 종류 이름 */
export const GROUP_LABEL: Record<Group, string> = {
  logistics: '물류수수료',
  incentive: '매출장려금',
  jangsung: '정성유통 브랜드',
};

/** 부가세 제외 — 과세 상품만 ÷ 1.1. 식 원본은 백과사전 pb-calc.ts */
export { withoutVat } from '@/settlement-guide/libs/pb-calc';
