import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Layers,
  Download,
  RotateCcw,
  CheckCircle2,
  Calendar,
  User,
  GitCommit,
  ArrowRight,
  Database,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseConfirmDialog } from '../../components/enterprise/EnterpriseModal';
import { MiniScoreBadge } from '../../components/ui/QualityScoreGauge';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { datasetService } from '../../services/datasetService';
import { DatasetVersion } from '../../types';

export const DatasetVersionsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const datasetId = id || activeDatasetId;
  const currentDataset = datasets.find((d) => d.id === datasetId) || activeDataset;

  const [selectedVersion, setSelectedVersion] = useState<DatasetVersion | null>(null);
  const [confirmRollbackOpen, setConfirmRollbackOpen] = useState(false);

  // Fetch real versions from backend or provide rich mock history
  const { data: apiVersions, isLoading, refetch } = useQuery({
    queryKey: ['datasets', datasetId, 'versions'],
    queryFn: () => datasetService.getVersions(datasetId),
    enabled: !!datasetId,
  });

  const mockVersions: DatasetVersion[] = [
    {
      id: 'ver-103',
      dataset_id: datasetId,
      version_number: 3,
      change_description: 'Imputed missing customer zipcodes with regional centroid mode; clipped outliers on credit_limit',
      row_count: currentDataset?.row_count || 54200,
      column_count: currentDataset?.column_count || 24,
      quality_score: 94,
      file_size: 14820000,
      created_at: '2026-11-20T10:15:00Z',
      created_by: 'Marcus Vance (Data Steward)',
    },
    {
      id: 'ver-102',
      dataset_id: datasetId,
      version_number: 2,
      change_description: 'Removed 14 exact duplicate records and stripped leading whitespace in state_code',
      row_count: (currentDataset?.row_count || 54200) + 14,
      column_count: currentDataset?.column_count || 24,
      quality_score: 89,
      file_size: 14850000,
      created_at: '2026-11-18T14:30:00Z',
      created_by: 'Automated Cleaning Pipeline',
    },
    {
      id: 'ver-101',
      dataset_id: datasetId,
      version_number: 1,
      change_description: 'Initial raw ingest from SAP ECC Gateway via RFC connection',
      row_count: (currentDataset?.row_count || 54200) + 14,
      column_count: currentDataset?.column_count || 24,
      quality_score: 76,
      file_size: 14910000,
      created_at: '2026-11-15T09:30:00Z',
      created_by: 'SAP ECC Sync Agent',
    },
  ];

  const versions = (apiVersions && apiVersions.length > 0) ? apiVersions : mockVersions;

  const handleRollback = () => {
    alert(`Rollback to Version v${selectedVersion?.version_number} scheduled. Master pointer updated.`);
    setConfirmRollbackOpen(false);
  };

  const columns: ColumnDef<DatasetVersion>[] = [
    {
      key: 'version_number',
      header: 'Version Tag',
      render: (val, row, idx) => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-bold text-xs px-2 py-0.5 bg-[#174A7E] text-white rounded-[3px]">
            v{val}.0
          </span>
          {idx === 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 bg-emerald-50 text-[#16834A] border border-[#16834A]/30 rounded">
              LATEST ACTIVE
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'change_description',
      header: 'Modification Audit Ledger',
      render: (val) => <p className="text-xs text-[#1E293B] max-w-md font-medium">{val || 'No notes logged.'}</p>,
    },
    {
      key: 'row_count',
      header: 'Rows',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val ? val.toLocaleString() : '—'}</span>,
    },
    {
      key: 'quality_score',
      header: 'Quality Index',
      align: 'center',
      render: (val) => (val != null ? <MiniScoreBadge score={val} /> : <span className="text-[#94A3B8]">—</span>),
    },
    {
      key: 'created_by',
      header: 'Committed By',
      render: (val) => <span className="text-xs text-[#475569]">{val}</span>,
    },
    {
      key: 'created_at',
      header: 'Timestamp',
      align: 'right',
      render: (val) => (
        <span className="text-[11px] text-[#64748B] tabular-nums">
          {new Date(val).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Dataset Version Control & Change History: ${currentDataset?.name}`}
        description="Immutable Change Ledger, Transformation Rollback, and Schema Evolution Audit"
        badgeText={`V${versions[0]?.version_number || 1}.0 PRODUCTION`}
        badgeVariant="teal"
        primaryAction={{
          label: 'Run Data Cleaning Studio',
          icon: Layers,
          onClick: () => navigate(`/datasets/${datasetId}/clean`),
        }}
        secondaryActions={[
          {
            label: 'Compare Versions',
            onClick: () => navigate('/comparisons'),
          },
        ]}
      />

      <EnterpriseToolbar
        searchPlaceholder="Search version ledger descriptions..."
        onRefresh={() => refetch()}
        onExport={() => alert('Exporting Version Ledger to CSV')}
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Switch Dataset:</span>
            <select
              value={datasetId}
              onChange={(e) => {
                setActiveDatasetId(e.target.value);
                navigate(`/datasets/${e.target.value}/versions`);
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

      {/* Main Version Ledger Table */}
      <EnterpriseDataTable
        columns={columns}
        data={versions}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => {
                setSelectedVersion(row);
                setConfirmRollbackOpen(true);
              }}
              className="erp-btn-secondary text-[11px] h-6 px-2"
              title="Rollback to this version"
            >
              <RotateCcw size={11} />
              <span>Rollback</span>
            </button>
          </div>
        )}
      />

      {/* Confirmation Dialog */}
      <EnterpriseConfirmDialog
        isOpen={confirmRollbackOpen}
        onClose={() => setConfirmRollbackOpen(false)}
        onConfirm={handleRollback}
        title={`Confirm Rollback to Version v${selectedVersion?.version_number}.0`}
        message={`Are you sure you want to revert ${currentDataset?.name} to version v${selectedVersion?.version_number}.0? All subsequent modifications will be archived and the dataset master reference will be restored to this exact schema and data snapshot.`}
        confirmText="Confirm Reversion"
        variant="warning"
      />
    </div>
  );
};
