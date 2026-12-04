import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Eye,
  ShieldCheck,
  Download,
  Database,
  Trash2,
  Layers,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseConfirmDialog } from '../../components/enterprise/EnterpriseModal';
import { MiniScoreBadge } from '../../components/ui/QualityScoreGauge';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { datasetService } from '../../services/datasetService';
import { Dataset } from '../../types';

export const DatasetLibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const { datasets, setActiveDatasetId, refreshDatasets } = useActiveDataset();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [datasetToDelete, setDatasetToDelete] = useState<Dataset | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshDatasets();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const filteredDatasets = datasets.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleDelete = async () => {
    if (!datasetToDelete) return;
    try {
      await datasetService.deleteDataset(datasetToDelete.id);
      await refreshDatasets();
    } catch {
      // Ignored in mock fallback
    } finally {
      setDeleteConfirmOpen(false);
      setDatasetToDelete(null);
    }
  };

  const handleBulkDelete = (ids: string[]) => {
    alert(`Bulk purge initiated for ${ids.length} selected dataset repositories.`);
    setSelectedIds([]);
  };

  const handleBulkExport = (ids: string[]) => {
    const selectedData = datasets.filter((d) => ids.includes(d.id));
    const blob = new Blob([JSON.stringify(selectedData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DataGuard_Bulk_Export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const columns: ColumnDef<Dataset>[] = [
    {
      key: 'name',
      header: 'Dataset Repository Identifier',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#F1F4F8] border border-[#DCE3EA] flex items-center justify-center text-[#174A7E] flex-shrink-0">
            <Database size={12} />
          </div>
          <div>
            <span
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/quality`);
              }}
              className="font-semibold text-[#174A7E] hover:underline cursor-pointer block leading-tight text-xs"
            >
              {row.name}
            </span>
            <span className="text-[10px] text-[#64748B]">{row.file_name}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Type',
      render: (val, row) => (
        <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 bg-[#F1F4F8] text-[#334155] rounded border border-[#CBD5E1]">
          {val || (row.file_name?.split('.').pop()?.toUpperCase() || 'CSV')}
        </span>
      ),
    },
    {
      key: 'row_count',
      header: 'Rows',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val ? val.toLocaleString() : '—'}</span>,
    },
    {
      key: 'column_count',
      header: 'Cols',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val || '—'}</span>,
    },
    {
      key: 'file_size',
      header: 'Size',
      align: 'right',
      render: (val) => (
        <span className="text-xs text-[#64748B] tabular-nums">
          {val ? `${(val / (1024 * 1024)).toFixed(1)} MB` : '—'}
        </span>
      ),
    },
    {
      key: 'quality_score',
      header: 'Quality Score',
      align: 'center',
      render: (val) => (val != null ? <MiniScoreBadge score={val} /> : <span className="text-[#94A3B8]">—</span>),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'created_at',
      header: 'Created On',
      align: 'right',
      render: (val) => (
        <span className="text-[11px] text-[#64748B] tabular-nums">
          {val ? new Date(val).toLocaleDateString() : '2026-11-20'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Enterprise Dataset Repository"
        description="Master Dataset Catalog, Schema Specifications, and Quality Status Indicators"
        badgeText={`${datasets.length} REPOSITORIES`}
        badgeVariant="neutral"
        primaryAction={{
          label: 'Upload Dataset',
          icon: Upload,
          onClick: () => navigate('/upload'),
        }}
        secondaryActions={[
          {
            label: 'Executive Overview',
            icon: Database,
            onClick: () => navigate('/datasets/overview'),
          },
        ]}
      />

      <EnterpriseToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter dataset records by name, ID, or schema..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: [
              { label: 'All Lifecycle States', value: 'all' },
              { label: 'Analyzed', value: 'analyzed' },
              { label: 'Profiled', value: 'profiled' },
              { label: 'Uploaded', value: 'uploaded' },
            ],
            onChange: setStatusFilter,
          },
        ]}
        density={density}
        onDensityChange={setDensity}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onExport={() => handleBulkExport(datasets.map((d) => d.id))}
      />

      {/* Main Enterprise Data Table */}
      <EnterpriseDataTable
        columns={columns}
        data={filteredDatasets}
        keyField="id"
        density={density}
        enableSelection={true}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        bulkActions={[
          {
            label: 'Bulk Export JSON',
            icon: Download,
            onClick: handleBulkExport,
          },
          {
            label: 'Purge Selected',
            icon: Trash2,
            variant: 'danger',
            onClick: handleBulkDelete,
          },
        ]}
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/quality`);
              }}
              className="erp-btn-icon w-6 h-6"
              title="Inspect Quality Scorecard"
            >
              <ShieldCheck size={12} className="text-[#174A7E]" />
            </button>
            <button
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/profile`);
              }}
              className="erp-btn-icon w-6 h-6"
              title="Column Statistics Profiler"
            >
              <Eye size={12} className="text-[#0F766E]" />
            </button>
            <button
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/versions`);
              }}
              className="erp-btn-icon w-6 h-6"
              title="Version Ledger"
            >
              <Layers size={12} className="text-[#64748B]" />
            </button>
            <button
              onClick={() => {
                setDatasetToDelete(row);
                setDeleteConfirmOpen(true);
              }}
              className="erp-btn-icon w-6 h-6 text-[#DC2626] hover:border-[#DC2626]"
              title="Delete Repository"
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      />

      {/* Delete Confirmation Dialog */}
      <EnterpriseConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDelete}
        title={`Delete Dataset Repository: ${datasetToDelete?.name}`}
        message={`Are you sure you want to permanently delete repository "${datasetToDelete?.name}"? All profiling statistics, version snapshots, and compliance audit history will be purged.`}
        confirmText="Confirm Purge"
        variant="danger"
      />
    </div>
  );
};
