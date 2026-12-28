// 목업 API 조회 · 저장(react-query)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api/mock-api';
import type { QuoteDraft } from '../types';

export const qk = {
  meta: (id: number) => ['qb', 'meta', id] as const,
  applied: (id: number) => ['qb', 'applied', id] as const,
  draft: (id: number) => ['qb', 'draft', id] as const,
  sales: ['qb', 'sales'] as const,
  approvals: ['qb', 'approvals'] as const,
  approval: (id: string) => ['qb', 'approval', id] as const,
};

export const useEstimateMeta = (id: number | null) =>
  useQuery({ queryKey: qk.meta(id ?? 0), queryFn: () => api.getEstimateMeta(id!), enabled: !!id });

export const useApplied = (id: number | null) =>
  useQuery({ queryKey: qk.applied(id ?? 0), queryFn: () => api.getApplied(id!), enabled: !!id });

export const useDraftQuery = (id: number | null) =>
  useQuery({
    queryKey: qk.draft(id ?? 0),
    queryFn: () => api.getDraft(id!),
    enabled: !!id,
    staleTime: Infinity,
  });

export const useSales = () =>
  useQuery({ queryKey: qk.sales, queryFn: api.getSales, staleTime: Infinity });

export const useApprovals = () => useQuery({ queryKey: qk.approvals, queryFn: api.listApprovals });

export const useApproval = (id: string | undefined) =>
  useQuery({ queryKey: qk.approval(id ?? ''), queryFn: () => api.getApproval(id!), enabled: !!id });

/** 이 견적서의 결재 상태 — 대기 중 요청 · 마지막 요청 */
export function useEstimateApproval(estimateId: number | null) {
  const q = useApprovals();
  const mine = (q.data ?? []).filter((a) => a.estimateId === estimateId);
  return {
    pending: mine.find((a) => a.status === 'pending') ?? null,
    latest: mine[0] ?? null,
    loading: q.isLoading,
  };
}

function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['qb'] });
}

export function useSaveDraft() {
  return useMutation({ mutationFn: (d: QuoteDraft) => api.saveDraft(d) });
}

export function useSubmitApproval() {
  const inv = useInvalidateAll();
  return useMutation({ mutationFn: api.submitApproval, onSuccess: inv });
}

export function useApprove() {
  const inv = useInvalidateAll();
  return useMutation({
    mutationFn: (v: { id: string; by: string }) => api.approve(v.id, v.by),
    onSuccess: inv,
  });
}

export function useReject() {
  const inv = useInvalidateAll();
  return useMutation({
    mutationFn: (v: { id: string; by: string; reason: string; comments: Record<string, string> }) =>
      api.reject(v.id, v.by, v.reason, v.comments),
    onSuccess: inv,
  });
}
