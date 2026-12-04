import apiClient from './api';
import {
  Dataset,
  DatasetVersion,
  AnalysisJob,
  ProfilingResult,
  QualityIssue,
  QualityScore,
  OutlierResult,
  CleaningOperation,
  CleaningPreview,
  DatasetPreview,
  PaginatedResponse,
} from '../types';

// ---------------------------------------------------------------------------
// Response adapters – bridge backend schema → frontend type expectations
// ---------------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptProfilingResult(d: any): ProfilingResult {
  return {
    id: d.id,
    dataset_id: d.dataset_id,
    job_id: d.job_id,
    row_count: d.row_count,
    column_count: d.column_count,
    duplicate_row_count: d.duplicate_rows ?? d.duplicate_row_count ?? 0,
    total_missing_cells: d.total_missing ?? d.total_missing_cells ?? 0,
    missing_percentage: d.missing_percentage ?? 0,
    memory_usage: d.memory_usage ?? 0,
    columns: (d.column_stats ?? d.columns ?? []).map((cs: any) => ({
      name: cs.name,
      dtype: cs.dtype,
      count: (d.row_count ?? 0) - (cs.null_count ?? 0),
      null_count: cs.null_count ?? 0,
      null_percentage: cs.null_percentage ?? 0,
      unique_count: cs.unique_count ?? 0,
      unique_percentage: cs.unique_percentage ?? 0,
      min: cs.min,
      max: cs.max,
      mean: cs.mean,
      median: cs.median,
      std: cs.std_dev ?? cs.std,
      q25: cs.q1 ?? cs.q25,
      q75: cs.q3 ?? cs.q75,
      mode: undefined,
      sample_values: cs.top_values?.map((v: any) => v.value) ?? cs.sample_values ?? [],
      distribution: cs.top_values?.map((v: any) => ({ value: v.value, count: v.count })) ?? cs.distribution ?? [],
      is_numeric: cs.mean != null || cs.min != null,
      is_categorical: cs.unique_count != null && cs.unique_count <= 50,
      is_datetime: cs.dtype?.toLowerCase().includes('date') ?? false,
    })),
    created_at: d.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptQualityIssue(d: any): QualityIssue {
  const severityMap: Record<string, 'critical' | 'warning' | 'info'> = {
    critical: 'critical',
    high: 'critical',
    medium: 'warning',
    low: 'info',
    info: 'info',
    warning: 'warning',
  };
  return {
    id: d.id,
    dataset_id: d.dataset_id,
    job_id: d.job_id,
    column: d.column_name ?? d.column ?? null,
    issue_type: d.issue_type as QualityIssue['issue_type'],
    severity: severityMap[d.severity] ?? 'info',
    description: d.description,
    affected_count: d.affected_rows ?? d.affected_count ?? 0,
    total_count: d.total_count ?? 0,
    percentage: d.affected_percentage ?? d.percentage ?? 0,
    sample_values: d.sample_values,
    suggested_fix: d.recommendation ?? d.suggested_fix,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptQualityScore(d: any): QualityScore {
  const dim = (name: string) => {
    const found = (d.dimensions ?? []).find((x: any) => x.name === name);
    return {
      name,
      score: d[name] ?? found?.score ?? 0,
      weight: found?.weight ?? 0.25,
      issues_count: found?.issues_count ?? 0,
      columns_checked: d.column_count ?? 0,
      description: '',
    };
  };
  return {
    id: d.id,
    dataset_id: d.dataset_id,
    job_id: d.job_id,
    overall_score: d.overall_score,
    completeness: dim('completeness'),
    uniqueness: dim('uniqueness'),
    validity: dim('validity'),
    consistency: dim('consistency'),
    timeliness: d.timeliness != null ? dim('timeliness') : undefined,
    total_issues: (d.dimensions ?? []).reduce((s: number, x: any) => s + (x.issues_count ?? 0), 0),
    critical_issues: 0,
    warning_issues: 0,
    rows_analyzed: d.row_count ?? 0,
    columns_analyzed: d.column_count ?? 0,
    computed_at: d.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptOutlierResults(d: any): OutlierResult[] {
  const cols: any[] = d.outlier_columns ?? [];
  return cols.map((col) => ({
    id: d.id ?? d.job_id ?? '',
    dataset_id: d.dataset_id ?? '',
    job_id: d.job_id ?? '',
    column: col.column_name,
    method: (col.method?.toLowerCase() ?? 'iqr') as OutlierResult['method'],
    outlier_count: col.outlier_count ?? 0,
    total_count: 0,
    percentage: col.outlier_percentage ?? 0,
    lower_bound: col.lower_bound,
    upper_bound: col.upper_bound,
    threshold: undefined,
    flagged_rows: (col.outlier_indices ?? []).map((idx: number) => ({
      row_index: idx,
      value: 0,
      score: 0,
      is_upper: false,
    })),
  }));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptDatasetPreview(d: any): DatasetPreview {
  const columnNames: string[] = (d.columns ?? []).map((c: any) =>
    typeof c === 'string' ? c : c.name
  );
  const dtypes: Record<string, string> = {};
  (d.columns ?? []).forEach((c: any) => {
    if (typeof c === 'object') dtypes[c.name] = c.dtype ?? 'object';
  });
  return {
    columns: columnNames,
    dtypes,
    rows: d.data ?? d.rows ?? [],
    total_rows: d.total_rows ?? 0,
    shape: { rows: d.total_rows ?? 0, columns: columnNames.length },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptCleaningPreview(d: any): CleaningPreview {
  return {
    original_shape: { rows: d.before_rows ?? 0, columns: d.before_columns ?? 0 },
    preview_shape: { rows: d.after_rows ?? 0, columns: d.after_columns ?? 0 },
    changes_summary: (d.operations_summary ?? []).map((op: any) => ({
      type: op.operation ?? op.type ?? '',
      count: op.rows_affected ?? 0,
      description: op.description ?? '',
    })),
    sample_before: d.sample_data ?? [],
    sample_after: d.sample_data ?? [],
    columns: (d.column_diffs ?? []).map((c: any) => c.column_name),
  };
}

// Map frontend CleaningOperation.type to backend operation field
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptCleaningOperations(ops: CleaningOperation[]): any[] {
  return ops.map((op) => ({
    operation: op.type ?? (op as any).operation,
    column: op.column,
    params: op.params ?? {},
    description: op.description,
  }));
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export const datasetService = {
  async uploadDataset(
    file: File,
    name?: string,
    description?: string,
    onProgress?: (pct: number) => void
  ): Promise<Dataset> {
    const formData = new FormData();
    formData.append('file', file);
    if (name) formData.append('name', name);
    if (description) formData.append('description', description);

    const response = await apiClient.post<Dataset>('/v1/datasets/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (evt.total && onProgress) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return response.data;
  },

  async listDatasets(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    status?: string;
  }): Promise<PaginatedResponse<Dataset>> {
    const response = await apiClient.get<PaginatedResponse<Dataset>>('/v1/datasets', { params });
    return response.data;
  },

  async getDataset(id: string): Promise<Dataset> {
    const response = await apiClient.get<Dataset>(`/v1/datasets/${id}`);
    return response.data;
  },

  async deleteDataset(id: string): Promise<void> {
    await apiClient.delete(`/v1/datasets/${id}`);
  },

  async previewDataset(id: string, rows = 10): Promise<DatasetPreview> {
    const response = await apiClient.get<unknown>(`/v1/datasets/${id}/preview`, {
      params: { rows },
    });
    return adaptDatasetPreview(response.data);
  },

  async startProfiling(id: string): Promise<AnalysisJob> {
    const response = await apiClient.post<AnalysisJob>(`/v1/datasets/${id}/profile`);
    return response.data;
  },

  async runQualityChecks(id: string): Promise<AnalysisJob> {
    const response = await apiClient.post<AnalysisJob>(`/v1/datasets/${id}/quality-check`);
    return response.data;
  },

  async runOutlierAnalysis(
    id: string,
    params?: { method?: string; columns?: string[] }
  ): Promise<AnalysisJob> {
    const response = await apiClient.post<AnalysisJob>(`/v1/datasets/${id}/outlier-analysis`, params);
    return response.data;
  },

  async getProfilingResults(id: string): Promise<ProfilingResult> {
    const response = await apiClient.get<unknown>(`/v1/datasets/${id}/profile`);
    return adaptProfilingResult(response.data);
  },

  async getJobStatus(jobId: string): Promise<AnalysisJob> {
    const response = await apiClient.get<AnalysisJob>(`/v1/jobs/${jobId}`);
    return response.data;
  },

  async getQualityIssues(datasetId: string): Promise<QualityIssue[]> {
    const response = await apiClient.get<unknown[]>(`/v1/datasets/${datasetId}/quality-issues`);
    return (response.data ?? []).map(adaptQualityIssue);
  },

  async getQualityScore(id: string): Promise<QualityScore> {
    const response = await apiClient.get<unknown>(`/v1/datasets/${id}/quality-score`);
    return adaptQualityScore(response.data);
  },

  async getOutlierResults(id: string, method?: string): Promise<OutlierResult[]> {
    const response = await apiClient.get<unknown>(`/v1/datasets/${id}/outliers`, {
      params: { method },
    });
    return adaptOutlierResults(response.data);
  },

  async previewCleaning(id: string, ops: CleaningOperation[]): Promise<CleaningPreview> {
    const response = await apiClient.post<unknown>(`/v1/datasets/${id}/clean/preview`, {
      operations: adaptCleaningOperations(ops),
    });
    return adaptCleaningPreview(response.data);
  },

  async commitCleaning(
    id: string,
    ops: CleaningOperation[],
    description?: string
  ): Promise<DatasetVersion> {
    const response = await apiClient.post<DatasetVersion>(`/v1/datasets/${id}/clean/commit`, {
      operations: adaptCleaningOperations(ops),
      description,
    });
    return response.data;
  },

  async getVersions(id: string): Promise<DatasetVersion[]> {
    const response = await apiClient.get<DatasetVersion[]>(`/v1/datasets/${id}/versions`);
    return response.data;
  },
};
