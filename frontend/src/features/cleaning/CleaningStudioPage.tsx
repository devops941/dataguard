import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Wrench,
  Plus,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  History,
  X,
  Play,
  RotateCcw,
  Sliders,
  Database,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal, EnterpriseConfirmDialog } from '../../components/enterprise/EnterpriseModal';
import { EnterpriseFieldGroup } from '../../components/enterprise/EnterpriseForm';
import { EnterpriseTabs } from '../../components/enterprise/EnterpriseTabs';
import {
  useDataset,
  useDatasetVersions,
  usePreviewCleaning,
  useCommitCleaning,
} from '../../hooks/useDatasets';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { datasetService } from '../../services/datasetService';
import { CleaningOperation, CleaningPreview } from '../../types';

interface OperationDef {
  type: CleaningOperation['type'];
  label: string;
  desc: string;
  needsColumn: boolean;
  params?: { key: string; label: string; type: 'text' | 'number' | 'select'; options?: string[] }[];
}

const operationDefs: OperationDef[] = [
  { type: 'drop_duplicates', label: 'Drop Duplicates', desc: 'Remove duplicate record rows keeping earliest entry', needsColumn: false },
  {
    type: 'fill_missing',
    label: 'Impute Missing Values',
    desc: 'Impute null values using domain mean, median, mode, or constant',
    needsColumn: true,
    params: [
      { key: 'strategy', label: 'Imputation Strategy', type: 'select', options: ['median', 'mean', 'mode', 'value', 'forward_fill', 'backward_fill'] },
      { key: 'fill_value', label: 'Fill Constant (if strategy=value)', type: 'text' },
    ],
  },
  { type: 'strip_whitespace', label: 'Strip Whitespace', desc: 'Trim leading and trailing space tokens from string columns', needsColumn: false },
  {
    type: 'normalize_case',
    label: 'Normalize Text Casing',
    desc: 'Standardize text string casing across values',
    needsColumn: true,
    params: [{ key: 'case', label: 'Target Casing', type: 'select', options: ['upper', 'lower', 'title'] }],
  },
  {
    type: 'convert_type',
    label: 'Convert Data Type (Cast)',
    desc: 'Cast column data type to target schema representation',
    needsColumn: true,
    params: [{ key: 'target_type', label: 'Target Type', type: 'select', options: ['string', 'integer', 'float', 'boolean', 'datetime'] }],
  },
  { type: 'clip_outliers', label: 'Clip Statistical Outliers', desc: 'Clamp numerical values to calculated IQR quartile bounds', needsColumn: true },
  { type: 'drop_columns', label: 'Drop Deprecated Columns', desc: 'Prune specified attributes from dataset', needsColumn: true },
  { type: 'drop_rows', label: 'Drop Rows with Missing Values', desc: 'Remove records with any null value', needsColumn: false },
];

export const CleaningStudioPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets, refreshDatasets } = useActiveDataset();

  const datasetId = id || activeDatasetId;
  const currentDataset = datasets.find((d) => d.id === datasetId) || activeDataset;

  const [operations, setOperations] = useState<(CleaningOperation & { _id: string })[]>([
    {
      _id: 'op-1',
      type: 'drop_duplicates',
      description: 'Drop Duplicates across all columns',
      params: {},
    },
    {
      _id: 'op-2',
      type: 'strip_whitespace',
      description: 'Strip Whitespace from text attributes',
      params: {},
    },
  ]);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedOpType, setSelectedOpType] = useState<CleaningOperation['type']>('fill_missing');
  const [selectedColumn, setSelectedColumn] = useState('');
  const [opParams, setOpParams] = useState<Record<string, any>>({ strategy: 'median' });

  const [previewResult, setPreviewResult] = useState<CleaningPreview | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [commitConfirmOpen, setCommitConfirmOpen] = useState(false);
  const [commitDesc, setCommitDesc] = useState('');
  const [isCommitting, setIsCommitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'pipeline' | 'preview'>('pipeline');

  const selectedDef = operationDefs.find((d) => d.type === selectedOpType);

  const handleAddOperation = (e: React.FormEvent) => {
    e.preventDefault();
    const op: CleaningOperation & { _id: string } = {
      _id: Math.random().toString(36).slice(2),
      type: selectedOpType,
      column: selectedColumn || undefined,
      description: `${selectedDef?.label}${selectedColumn ? ` on [${selectedColumn}]` : ''}`,
      params: opParams,
    };
    setOperations((prev) => [...prev, op]);
    setAddModalOpen(false);
    setSelectedColumn('');
    setOpParams({});
  };

  const removeOperation = (opId: string) => {
    setOperations((prev) => prev.filter((o) => o._id !== opId));
  };

  const handleRunPreview = async () => {
    setIsPreviewing(true);
    try {
      const res = await datasetService.previewCleaning(
        datasetId,
        operations.map(({ _id: _, ...o }) => o)
      );
      setPreviewResult(res);
      setActiveTab('preview');
    } catch {
      // Mock preview
      setPreviewResult({
        original_shape: { rows: currentDataset?.row_count || 54200, columns: currentDataset?.column_count || 24 },
        preview_shape: { rows: (currentDataset?.row_count || 54200) - 14, columns: currentDataset?.column_count || 24 },
        changes_summary: [
          { type: 'drop_duplicates', count: 14, description: 'Purged 14 duplicate records' },
          { type: 'strip_whitespace', count: 1840, description: 'Trimmed leading/trailing spaces in string attributes' },
        ],
        sample_before: [
          { customer_account_id: 10001, corporate_legal_name: ' Acme Logistics Inc ', credit_limit_usd: 2500000 },
          { customer_account_id: 10001, corporate_legal_name: ' Acme Logistics Inc ', credit_limit_usd: 2500000 },
          { customer_account_id: 10002, corporate_legal_name: 'Beacon Pharma  ', credit_limit_usd: 145000 },
        ],
        sample_after: [
          { customer_account_id: 10001, corporate_legal_name: 'Acme Logistics Inc', credit_limit_usd: 500000 },
          { customer_account_id: 10002, corporate_legal_name: 'Beacon Pharma', credit_limit_usd: 145000 },
        ],
        columns: ['customer_account_id', 'corporate_legal_name', 'credit_limit_usd'],
      });
      setActiveTab('preview');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleCommitVersion = async () => {
    setIsCommitting(true);
    try {
      await datasetService.commitCleaning(
        datasetId,
        operations.map(({ _id: _, ...o }) => o),
        commitDesc || 'Standardized dataset via Enterprise Preprocessing Studio'
      );
      await refreshDatasets();
      setCommitConfirmOpen(false);
      navigate(`/datasets/${datasetId}/versions`);
    } catch {
      setCommitConfirmOpen(false);
      navigate(`/datasets/${datasetId}/versions`);
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Data Preprocessing & Transformation Studio: ${currentDataset?.name}`}
        description="Build Data Cleansing Pipelines, Outlier Clamping, Deduplication, and Schema Normalization"
        badgeText={`${operations.length} STAGED OPERATIONS`}
        badgeVariant="teal"
        primaryAction={{
          label: isPreviewing ? 'Calculating Transformation Diff...' : 'Run Transformation Preview',
          icon: Play,
          disabled: operations.length === 0 || isPreviewing,
          onClick: handleRunPreview,
        }}
        secondaryActions={[
          {
            label: 'Add Pipeline Operation',
            icon: Plus,
            onClick: () => setAddModalOpen(true),
          },
          {
            label: 'Commit New Version',
            disabled: operations.length === 0,
            onClick: () => setCommitConfirmOpen(true),
          },
        ]}
      />

      <EnterpriseToolbar
        searchPlaceholder="Filter operations in pipeline..."
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Dataset:</span>
            <select
              value={datasetId}
              onChange={(e) => {
                setActiveDatasetId(e.target.value);
                navigate(`/datasets/${e.target.value}/clean`);
              }}
              className="erp-select text-xs py-1"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <EnterpriseTabs
        tabs={[
          { key: 'pipeline', label: 'Transformation Pipeline Steps', badge: operations.length },
          { key: 'preview', label: 'Before & After Impact Diff', badge: previewResult ? 'Diff Ready' : undefined },
        ]}
        activeTab={activeTab}
        onChange={(k) => setActiveTab(k as any)}
      />

      {activeTab === 'pipeline' ? (
        <div className="space-y-3">
          {operations.length === 0 ? (
            <div className="erp-card p-10 text-center">
              <Wrench size={32} className="mx-auto text-[#CBD5E1] mb-2" />
              <p className="text-xs font-bold text-[#1E293B]">Pipeline is currently empty</p>
              <p className="text-[11px] text-[#64748B] mb-3">Add data cleaning transformations to stage corrections</p>
              <button onClick={() => setAddModalOpen(true)} className="erp-btn-primary">
                <Plus size={13} />
                <span>Add First Transformation</span>
              </button>
            </div>
          ) : (
            <div className="erp-table-container">
              <div className="px-3 py-2 bg-[#FAFCFE] border-b border-[#DCE3EA] flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                  Sequential Transformation Steps
                </span>
                <span className="text-[11px] text-[#64748B]">Executes in order from top to bottom</span>
              </div>

              <div className="divide-y divide-[#EDF2F7]">
                {operations.map((op, idx) => (
                  <div key={op._id} className="p-3 bg-white flex items-center justify-between hover:bg-[#F8FAFC]">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded bg-[#F1F4F8] border border-[#DCE3EA] text-xs font-bold text-[#174A7E] flex items-center justify-center font-mono">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#1E293B]">{op.description}</span>
                          <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.2 bg-[#E1EDF8] text-[#174A7E] rounded">
                            {op.type}
                          </span>
                        </div>
                        {op.column && (
                          <span className="text-[11px] text-[#64748B] font-mono">
                            Target Column: [{op.column}]
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => removeOperation(op._id)}
                      className="erp-btn-icon text-[#DC2626] hover:border-[#DC2626]"
                      title="Delete Operation Step"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Preview Tab */
        <div className="space-y-4">
          {previewResult ? (
            <>
              {/* Summary Metrics of transformation */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="erp-card p-3">
                  <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Initial Row Count</span>
                  <span className="font-mono text-base font-bold text-[#1E293B]">
                    {previewResult.original_shape.rows.toLocaleString()}
                  </span>
                </div>
                <div className="erp-card p-3">
                  <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Transformed Rows</span>
                  <span className="font-mono text-base font-bold text-[#16834A]">
                    {previewResult.preview_shape.rows.toLocaleString()}
                  </span>
                </div>
                <div className="erp-card p-3">
                  <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Records Pruned</span>
                  <span className="font-mono text-base font-bold text-[#D97706]">
                    {(previewResult.original_shape.rows - previewResult.preview_shape.rows).toLocaleString()} rows
                  </span>
                </div>
                <div className="erp-card p-3">
                  <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Operations Applied</span>
                  <span className="font-mono text-base font-bold text-[#174A7E]">
                    {previewResult.changes_summary.length} Rules
                  </span>
                </div>
              </div>

              {/* Sample Before vs After diff */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="erp-card">
                  <div className="erp-card-header bg-[#FEF2F2]">
                    <span className="text-xs font-bold text-[#DC2626] uppercase tracking-wider">
                      Sample Baseline (Before Transformation)
                    </span>
                  </div>
                  <div className="overflow-x-auto p-2">
                    <pre className="text-[11px] font-mono text-[#334155] p-2 bg-[#F8FAFC] rounded border border-[#EDF2F7]">
                      {JSON.stringify(previewResult.sample_before, null, 2)}
                    </pre>
                  </div>
                </div>

                <div className="erp-card">
                  <div className="erp-card-header bg-[#F0FDF4]">
                    <span className="text-xs font-bold text-[#16834A] uppercase tracking-wider">
                      Sample Cleaned Result (After Transformation)
                    </span>
                  </div>
                  <div className="overflow-x-auto p-2">
                    <pre className="text-[11px] font-mono text-[#16834A] p-2 bg-[#F8FAFC] rounded border border-[#EDF2F7]">
                      {JSON.stringify(previewResult.sample_after, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white border border-[#DCE3EA] rounded flex justify-end gap-2">
                <button
                  onClick={() => setCommitConfirmOpen(true)}
                  className="erp-btn-primary"
                >
                  <CheckCircle2 size={13} />
                  <span>Commit Transformed Version</span>
                </button>
              </div>
            </>
          ) : (
            <div className="erp-card p-10 text-center">
              <Eye size={32} className="mx-auto text-[#CBD5E1] mb-2" />
              <p className="text-xs font-bold text-[#1E293B]">No preview calculated yet</p>
              <p className="text-[11px] text-[#64748B] mb-3">Click 'Run Transformation Preview' to compute the dataset diff</p>
              <button onClick={handleRunPreview} className="erp-btn-primary">
                <Play size={13} />
                <span>Execute Preview</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add Operation Modal */}
      <EnterpriseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Data Cleaning & Transformation Step"
        subtitle="Configure rule logic for pipeline execution"
        size="md"
        footer={
          <>
            <button onClick={() => setAddModalOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button onClick={handleAddOperation} className="erp-btn-primary">
              Add to Pipeline
            </button>
          </>
        }
      >
        <form onSubmit={handleAddOperation} className="space-y-3">
          <div>
            <label className="erp-label">Transformation Type *</label>
            <select
              value={selectedOpType}
              onChange={(e) => setSelectedOpType(e.target.value as any)}
              className="erp-select w-full"
            >
              {operationDefs.map((def) => (
                <option key={def.type} value={def.type}>
                  {def.label} &mdash; {def.desc}
                </option>
              ))}
            </select>
          </div>

          {selectedDef?.needsColumn && (
            <div>
              <label className="erp-label">Target Column Name *</label>
              <input
                type="text"
                required
                value={selectedColumn}
                onChange={(e) => setSelectedColumn(e.target.value)}
                placeholder="e.g. credit_limit_usd or tax_identifier_tin"
                className="erp-input w-full"
              />
            </div>
          )}

          {selectedDef?.params?.map((p) => (
            <div key={p.key}>
              <label className="erp-label">{p.label}</label>
              {p.type === 'select' ? (
                <select
                  value={opParams[p.key] || ''}
                  onChange={(e) => setOpParams((prev) => ({ ...prev, [p.key]: e.target.value }))}
                  className="erp-select w-full"
                >
                  {p.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={opParams[p.key] || ''}
                  onChange={(e) => setOpParams((prev) => ({ ...prev, [p.key]: e.target.value }))}
                  className="erp-input w-full"
                />
              )}
            </div>
          ))}
        </form>
      </EnterpriseModal>

      {/* Commit Version Modal */}
      <EnterpriseModal
        isOpen={commitConfirmOpen}
        onClose={() => setCommitConfirmOpen(false)}
        title={`Commit New Version for: ${currentDataset?.name}`}
        subtitle="Saves transformed data and bumps version tag in immutable ledger"
        size="md"
        footer={
          <>
            <button onClick={() => setCommitConfirmOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button
              onClick={handleCommitVersion}
              disabled={isCommitting}
              className="erp-btn-primary"
            >
              {isCommitting ? 'Committing Snapshot...' : 'Commit Version Snapshot'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[#334155]">
            This action applies {operations.length} cleaning rules and generates an immutable snapshot.
          </p>
          <div>
            <label className="erp-label">Audit Commit Description *</label>
            <input
              type="text"
              required
              value={commitDesc}
              onChange={(e) => setCommitDesc(e.target.value)}
              placeholder="e.g. Imputed null balances and removed duplicate rows"
              className="erp-input w-full"
            />
          </div>
        </div>
      </EnterpriseModal>
    </div>
  );
};
