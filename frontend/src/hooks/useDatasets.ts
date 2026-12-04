import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { datasetService } from '../services/datasetService';
import { CleaningOperation } from '../types';

// Query keys
export const datasetKeys = {
  all: ['datasets'] as const,
  lists: () => [...datasetKeys.all, 'list'] as const,
  list: (params: object) => [...datasetKeys.lists(), params] as const,
  details: () => [...datasetKeys.all, 'detail'] as const,
  detail: (id: string) => [...datasetKeys.details(), id] as const,
  preview: (id: string) => [...datasetKeys.detail(id), 'preview'] as const,
  profiling: (id: string) => [...datasetKeys.detail(id), 'profiling'] as const,
  qualityIssues: (id: string) => [...datasetKeys.detail(id), 'quality-issues'] as const,
  qualityScore: (id: string) => [...datasetKeys.detail(id), 'quality-score'] as const,
  outliers: (id: string, method?: string) => [...datasetKeys.detail(id), 'outliers', method] as const,
  versions: (id: string) => [...datasetKeys.detail(id), 'versions'] as const,
  job: (jobId: string) => ['jobs', jobId] as const,
};

export function useDatasets(params?: { page?: number; page_size?: number; search?: string; status?: string }) {
  return useQuery({
    queryKey: datasetKeys.list(params ?? {}),
    queryFn: () => datasetService.listDatasets(params),
  });
}

export function useDataset(id: string) {
  return useQuery({
    queryKey: datasetKeys.detail(id),
    queryFn: () => datasetService.getDataset(id),
    enabled: !!id,
  });
}

export function useDatasetPreview(id: string, rows = 10) {
  return useQuery({
    queryKey: datasetKeys.preview(id),
    queryFn: () => datasetService.previewDataset(id, rows),
    enabled: !!id,
  });
}

export function useProfilingResults(id: string) {
  return useQuery({
    queryKey: datasetKeys.profiling(id),
    queryFn: () => datasetService.getProfilingResults(id),
    enabled: !!id,
  });
}

export function useQualityIssues(id: string) {
  return useQuery({
    queryKey: datasetKeys.qualityIssues(id),
    queryFn: () => datasetService.getQualityIssues(id),
    enabled: !!id,
  });
}

export function useQualityScore(id: string) {
  return useQuery({
    queryKey: datasetKeys.qualityScore(id),
    queryFn: () => datasetService.getQualityScore(id),
    enabled: !!id,
  });
}

export function useOutlierResults(id: string, method?: string) {
  return useQuery({
    queryKey: datasetKeys.outliers(id, method),
    queryFn: () => datasetService.getOutlierResults(id, method),
    enabled: !!id,
  });
}

export function useDatasetVersions(id: string) {
  return useQuery({
    queryKey: datasetKeys.versions(id),
    queryFn: () => datasetService.getVersions(id),
    enabled: !!id,
  });
}

export function useJobStatus(jobId: string | null, refetchInterval = 2000) {
  return useQuery({
    queryKey: datasetKeys.job(jobId ?? ''),
    queryFn: () => datasetService.getJobStatus(jobId!),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === 'completed' || data?.status === 'failed') return false;
      return refetchInterval;
    },
  });
}

export function useStartProfiling() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => datasetService.startProfiling(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: datasetKeys.detail(id) });
    },
  });
}

export function useRunQualityChecks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => datasetService.runQualityChecks(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: datasetKeys.detail(id) });
    },
  });
}

export function useRunOutlierAnalysis() {
  return useMutation({
    mutationFn: ({ id, method, columns }: { id: string; method?: string; columns?: string[] }) =>
      datasetService.runOutlierAnalysis(id, { method, columns }),
  });
}

export function usePreviewCleaning(id: string) {
  return useMutation({
    mutationFn: (ops: CleaningOperation[]) => datasetService.previewCleaning(id, ops),
  });
}

export function useCommitCleaning() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ops,
      description,
    }: {
      id: string;
      ops: CleaningOperation[];
      description?: string;
    }) => datasetService.commitCleaning(id, ops, description),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: datasetKeys.all });
    },
  });
}
