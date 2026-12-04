import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Database,
  Upload,
  Layers,
  HardDrive,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  FileSpreadsheet,
  Trash2,
  Eye,
  RefreshCw,
  Plus,
  Sliders,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { MiniScoreBadge } from '../../components/ui/QualityScoreGauge';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { Dataset } from '../../types';

export const DatasetManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { datasets, activeDatasetId, setActiveDatasetId, refreshDatasets } = useActiveDataset();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const totalBytes = datasets.reduce((sum, d) => sum + (d.file_size || 0), 0);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(1);
  const totalRows = datasets.reduce((sum, d) => sum + (d.row_count || 0), 0);

  const columns: ColumnDef<Dataset>[] = [
    {
      key: 'name',
      header: 'Master Repository Object',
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
      header: 'Format',
      render: (val, row) => (
        <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 bg-[#F1F4F8] text-[#334155] rounded border border-[#CBD5E1]">
          {val || (row.file_name?.split('.').pop()?.toUpperCase() || 'CSV')}
        </span>
      ),
    },
    {
      key: 'row_count',
      header: 'Total Records',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val ? val.toLocaleString() : '—'}</span>,
    },
    {
      key: 'column_count',
      header: 'Attributes',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val || '—'}</span>,
    },
    {
      key: 'file_size',
      header: 'Storage',
      align: 'right',
      render: (val) => (
        <span className="text-xs text-[#64748B] tabular-nums">
          {val ? `${(val / (1024 * 1024)).toFixed(1)} MB` : '—'}
        </span>
      ),
    },
    {
      key: 'quality_score',
      header: 'Quality Index',
      align: 'center',
      render: (val) => (val != null ? <MiniScoreBadge score={val} /> : <span className="text-[#94A3B8]">—</span>),
    },
    {
      key: 'status',
      header: 'Governance State',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'created_at',
      header: 'Ingestion Date',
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
        title="Dataset Management & Master Repository"
        description="Comprehensive Catalog, Storage Allocations, and Data Governance Matrix"
        badgeText="CATALOG SYNCED"
        badgeVariant="teal"
        primaryAction={{
          label: 'Ingest New Dataset',
          icon: Upload,
          onClick: () => navigate('/upload'),
        }}
        secondaryActions={[
          {
            label: 'View Repository Table',
            icon: Database,
            onClick: () => navigate('/datasets'),
          },
        ]}
      />

      {/* KPI Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="CAT-01"
          label="Managed Repositories"
          value={datasets.length}
          subValue="Active Master Files"
          change={12.0}
          status="normal"
          icon={Database}
        />
        <EnterpriseMetricPanel
          code="CAT-02"
          label="Total Records Stored"
          value={totalRows.toLocaleString()}
          subValue="Governed Rows"
          change={14.8}
          status="info"
          icon={Layers}
        />
        <EnterpriseMetricPanel
          code="CAT-03"
          label="Storage Allocated"
          value={`${totalMB} MB`}
          subValue="Tier-1 SSD Quota"
          change={4.2}
          status="warning"
          icon={HardDrive}
        />
        <EnterpriseMetricPanel
          code="CAT-04"
          label="Certified Compliant"
          value={`${datasets.filter((d) => (d.quality_score || 0) >= 80).length} of ${datasets.length}`}
          subValue="SLA Met"
          change={8.0}
          status="success"
          icon={ShieldCheck}
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search catalog by dataset name or source..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: [
              { label: 'All Lifecycle States', value: 'all' },
              { label: 'Analyzed & Verified', value: 'analyzed' },
              { label: 'Profiled', value: 'profiled' },
              { label: 'Pending Processing', value: 'uploaded' },
            ],
            onChange: setStatusFilter,
          },
        ]}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onExport={() => alert('Exporting Catalog Metadata')}
      />

      {/* Repository Table */}
      <EnterpriseDataTable
        columns={columns}
        data={filteredDatasets}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/quality`);
              }}
              className="erp-btn-icon w-6 h-6"
              title="Inspect Quality"
            >
              <ShieldCheck size={12} className="text-[#174A7E]" />
            </button>
            <button
              onClick={() => {
                setActiveDatasetId(row.id);
                navigate(`/datasets/${row.id}/versions`);
              }}
              className="erp-btn-icon w-6 h-6"
              title="Version Ledger"
            >
              <Layers size={12} className="text-[#0F766E]" />
            </button>
          </div>
        )}
      />
    </div>
  );
};
