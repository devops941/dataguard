export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'analyst' | 'viewer';
  avatar_url?: string;
  created_at: string;
  last_login?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Dataset {
  id: string;
  name: string;
  description?: string;
  workspace_id: string;
  created_by: string;
  uploaded_by?: string;
  file_name: string;
  file_size: number;
  file_type: string;
  format?: string;
  row_count?: number;
  column_count?: number;
  columns?: string[];
  checksum?: string;
  storage_key?: string;
  latest_version?: number;
  status: string;
  quality_score?: number;
  is_active?: boolean;
  tags?: string[];
  created_at: string;
  updated_at?: string;
}

export interface DatasetVersion {
  id: string;
  dataset_id: string;
  version_number: number;
  change_description?: string;
  operations?: CleaningOperation[];
  file_path?: string;
  file_size?: number;
  checksum?: string;
  row_count?: number;
  column_count?: number;
  quality_score?: number;
  created_at: string;
  created_by: string;
}

export interface ColumnProfile {
  name: string;
  dtype: string;
  count: number;
  null_count: number;
  null_percentage: number;
  unique_count: number;
  unique_percentage: number;
  min?: number | string;
  max?: number | string;
  mean?: number;
  median?: number;
  std?: number;
  q25?: number;
  q75?: number;
  mode?: string | number;
  sample_values: (string | number | null)[];
  distribution?: { value: string | number; count: number }[];
  is_numeric: boolean;
  is_categorical: boolean;
  is_datetime: boolean;
}

export interface ProfilingResult {
  id: string;
  dataset_id: string;
  job_id: string;
  row_count: number;
  column_count: number;
  duplicate_row_count: number;
  total_missing_cells: number;
  missing_percentage: number;
  memory_usage: number;
  columns: ColumnProfile[];
  created_at: string;
}

export interface QualityIssue {
  id: string;
  dataset_id: string;
  job_id: string;
  column: string | null;
  issue_type: 'missing_values' | 'duplicates' | 'invalid_format' | 'outlier' | 'inconsistent' | 'type_mismatch' | 'constraint_violation';
  severity: 'critical' | 'warning' | 'info';
  description: string;
  affected_count: number;
  total_count: number;
  percentage: number;
  sample_values?: (string | number | null)[];
  suggested_fix?: string;
  rule_name?: string;
}

export interface DimensionScore {
  name: string;
  score: number;
  weight: number;
  issues_count: number;
  columns_checked: number;
  description: string;
}

export interface QualityScore {
  id: string;
  dataset_id: string;
  job_id: string;
  overall_score: number;
  completeness: DimensionScore;
  uniqueness: DimensionScore;
  validity: DimensionScore;
  consistency: DimensionScore;
  timeliness?: DimensionScore;
  total_issues: number;
  critical_issues: number;
  warning_issues: number;
  rows_analyzed: number;
  columns_analyzed: number;
  computed_at: string;
}

export interface OutlierResult {
  id: string;
  dataset_id: string;
  job_id: string;
  column: string;
  method: 'iqr' | 'zscore' | 'modified_zscore';
  outlier_count: number;
  total_count: number;
  percentage: number;
  lower_bound?: number;
  upper_bound?: number;
  threshold?: number;
  flagged_rows: OutlierRow[];
}

export interface OutlierRow {
  row_index: number;
  value: number;
  score: number;
  is_upper: boolean;
}

export interface CleaningOperation {
  id?: string;
  type: 'drop_duplicates' | 'fill_missing' | 'strip_whitespace' | 'normalize_case' | 'drop_columns' | 'rename_column' | 'convert_type' | 'clip_outliers' | 'drop_rows';
  column?: string;
  columns?: string[];
  params?: Record<string, unknown>;
  description: string;
}

export interface CleaningPreview {
  original_shape: { rows: number; columns: number };
  preview_shape: { rows: number; columns: number };
  changes_summary: { type: string; count: number; description: string }[];
  sample_before: Record<string, unknown>[];
  sample_after: Record<string, unknown>[];
  columns: string[];
}

export interface Report {
  id: string;
  dataset_id: string;
  dataset_name?: string;
  title?: string;
  format: string;
  report_type?: string;
  status: string;
  file_url?: string;
  file_path?: string;
  file_size?: number;
  sections?: string[];
  created_by: string;
  created_at: string;
  completed_at?: string;
}

export interface AnalysisJob {
  id: string;
  dataset_id: string;
  job_type: 'profiling' | 'quality_check' | 'outlier_analysis' | 'cleaning';
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface DatasetPreview {
  columns: string[];
  dtypes: Record<string, string>;
  rows: Record<string, unknown>[];
  total_rows: number;
  shape: { rows: number; columns: number };
}

export interface ComparisonResult {
  dataset_id: string;
  version_a: DatasetVersion;
  version_b: DatasetVersion;
  schema_diff: {
    added_columns: string[];
    removed_columns: string[];
    type_changes: { column: string; from: string; to: string }[];
  };
  quality_diff: {
    score_change: number;
    dimension_changes: { name: string; before: number; after: number; delta: number }[];
    new_issues: number;
    resolved_issues: number;
  };
  row_diff: {
    added: number;
    removed: number;
    modified: number;
  };
}

export interface WorkspaceSettings {
  id: string;
  name: string;
  description?: string;
  default_quality_threshold: number;
  auto_profile_on_upload: boolean;
  notification_email?: string;
  retention_days: number;
}

export interface ValidationRule {
  id: string;
  name: string;
  description: string;
  rule_type: 'range' | 'regex' | 'enum' | 'not_null' | 'unique' | 'custom';
  column_pattern: string;
  params: Record<string, unknown>;
  severity: 'critical' | 'warning' | 'info';
  is_active: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface ApiError {
  detail: string;
  code?: string;
  field?: string;
}
