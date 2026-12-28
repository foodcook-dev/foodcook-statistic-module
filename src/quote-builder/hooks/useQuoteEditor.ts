// 견적서 편집 상태(zustand) — 작성 중 내용 · 지금 단계 · 역할(목업)
import { create } from 'zustand';
import type {
  CalcSettings,
  FeeKind,
  FeeSetting,
  PriceDefault,
  PriceMode,
  QuoteDraft,
  QuoteLine,
  Role,
} from '../types';

interface EditorState {
  draft: QuoteDraft | null;
  /** 마지막으로 임시 저장한 내용(JSON) — 저장 안 한 변경이 있는지 본다 */
  saved: string | null;
  step: number;
  role: Role;
  load: (d: QuoteDraft) => void;
  markSaved: () => void;
  setStep: (s: number) => void;
  setRole: (r: Role) => void;
  updateLine: (id: number, patch: Partial<QuoteLine>) => void;
  setFeeDefault: (kind: FeeKind, s: FeeSetting) => void;
  setPriceDefault: (d: PriceDefault) => void;
  /** 여러 줄의 가격 설정을 한 번에 */
  setPriceModes: (ids: number[], mode: PriceMode, value: number | null) => void;
  setFees: (target: { lines: number[]; extras: number[] }, kind: FeeKind, s: FeeSetting) => void;
  setSettings: (patch: Partial<CalcSettings>) => void;
}

const ROLE_KEY = 'qb.role';

export const useQuoteEditor = create<EditorState>((set, get) => ({
  draft: null,
  saved: null,
  step: 1,
  role: (localStorage.getItem(ROLE_KEY) as Role) || 'writer',
  load: (d) => set({ draft: d, saved: JSON.stringify(d) }),
  markSaved: () => set({ saved: JSON.stringify(get().draft) }),
  setStep: (step) => set({ step }),
  setRole: (role) => {
    localStorage.setItem(ROLE_KEY, role);
    set({ role });
  },
  updateLine: (id, patch) =>
    set(({ draft }) =>
      draft
        ? {
            draft: {
              ...draft,
              lines: draft.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
            },
          }
        : {},
    ),
  setFeeDefault: (kind, s) =>
    set(({ draft }) =>
      draft ? { draft: { ...draft, feeDefaults: { ...draft.feeDefaults, [kind]: s } } } : {},
    ),
  setPriceDefault: (priceDefault) =>
    set(({ draft }) => (draft ? { draft: { ...draft, priceDefault } } : {})),
  setPriceModes: (ids, mode, value) =>
    set(({ draft }) => {
      if (!draft) return {};
      const on = new Set(ids);
      return {
        draft: {
          ...draft,
          lines: draft.lines.map((l) => (on.has(l.id) ? { ...l, mode, value } : l)),
        },
      };
    }),
  setFees: (target, kind, s) =>
    set(({ draft }) => {
      if (!draft) return {};
      const lines = new Set(target.lines);
      const extras = new Set(target.extras);
      return {
        draft: {
          ...draft,
          lines: draft.lines.map((l) => (lines.has(l.id) ? { ...l, [kind]: { ...s } } : l)),
          extras: draft.extras.map((x) =>
            extras.has(x.productId) ? { ...x, [kind]: { ...s } } : x,
          ),
        },
      };
    }),
  setSettings: (patch) =>
    set(({ draft }) =>
      draft ? { draft: { ...draft, settings: { ...draft.settings, ...patch } } } : {},
    ),
}));

/** 임시 저장하지 않은 변경이 있는가 */
export const useUnsaved = () =>
  useQuoteEditor((s) => !!s.draft && s.saved !== JSON.stringify(s.draft));
