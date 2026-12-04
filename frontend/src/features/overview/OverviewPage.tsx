import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Database,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Upload,
  ArrowRight,
  TrendingUp,
  FileText,
  AlertOctagon,
  Copy,
  ExternalLink,
  Eye,
  CheckCircle2,
  Clock,
  Layers,
  BarChart2,
  RefreshCw,
  Download,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { QualityTrendChart } from '../../components/charts/QualityTrendChart';
import { IssueSeverityChart } from '../../components/charts/IssueSeverityChart';
import { MiniScoreBadge } from '../../components/ui/QualityScoreGauge';
import { datasetService } from '../../services/datasetService';
import { useActiveDataset, ENTERPRISE_SAMPLE_DATASETS } from '../../context/ActiveDatasetContext';
import { Dataset, QualityIssue } from '../../types';

// Mock trend history for the enterprise quality chart matching executive SLA trajectory
const mockTrendData = [
  { date: '11/01', score: 72.0 },
  { date: '11/04', score: 73.5 },
  { date: '11/07', score: 75.8 },
  { date: '11/10', score: 75.2 },
  { date: '11/13', score: 79.4 },
  { date: '11/16', score: 81.0 },
  { date: '11/18', score: 82.5 },
  { date: '11/20', score: 83.0 },
];

const mockCriticalIssues: QualityIssue[] = [
  {
    id: 'iss-101',
    dataset_id: 'ds-erp-101',
    job_id: 'job-501',
    column: 'tax_identifier_tin',
    issue_type: 'invalid_format',
    severity: 'critical',
    description: 'Federal Tax ID checksum validation failed against IRS EIN pattern standards.',
    affected_count: 142,
    total_count: 54200,
    percentage: 0.26,
    suggested_fix: 'Standardize format via regex transform XX-XXXXXXX or request updated W-9 documentation.',
  },
  {
    id: 'iss-102',
    dataset_id: 'ds-erp-102',
    job_id: 'job-502',
    column: 'settlement_currency_code',
    issue_type: 'constraint_violation',
    severity: 'critical',
    description: 'Foreign exchange settlement currency contains non-ISO 4217 code values ("RMB", "UKP").',
    affected_count: 89,
    total_count: 184500,
    percentage: 0.05,
    suggested_fix: 'Map to standard ISO-4217 currency tokens ("CNY", "GBP") in ERP ingestion pipeline.',
  },
  {
    id: 'iss-103',
    dataset_id: 'ds-erp-103',
    job_id: 'job-503',
    column: 'warehouse_location_id',
    issue_type: 'missing_values',
    severity: 'critical',
    description: 'Critical primary key component is null in replenishment buffer records.',
    affected_count: 310,
    total_count: 31250,
    percentage: 0.99,
    suggested_fix: 'Enforce NOT NULL constraint and forward unassigned inventory to staging partition.',
  },
];

const mockRecentActivity = [
  {
    id: 'act-1',
    action: 'Automated Profiling Job',
    dataset: 'Customer_Master_360.csv',
    user: 'ECC Gateway Ingest',
    time: '24 mins ago',
    status: 'completed',
    metrics: '54,200 rows | 24 cols',
  },
  {
    id: 'act-2',
    action: 'Quality Verification Rule Run',
    dataset: 'Financial_Ledger_Transactions_Q3.parquet',
    user: 'Auditor E. Rostova',
    time: '1 hour ago',
    status: 'completed',
    metrics: '3 rules evaluated | 2 criticals',
  },
  {
    id: 'act-3',
    action: 'Outlier Clip Pipeline',
    dataset: 'Clinical_Trial_Patient_Telemetry_v2.csv',
    user: 'Dr. Sarah Lin',
    time: '3 hours ago',
    status: 'completed',
    metrics: 'Version v1.2 committed',
  },
  {
    id: 'act-4',
    action: 'Data Cleaning Deduplication',
    dataset: 'ECommerce_Telemetry_Clickstream.json',
    user: 'Analytics Automation',
    time: '5 hours ago',
    status: 'warning',
    metrics: '1,240 duplicate keys removed',
  },
];

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets, refreshDatasets } = useActiveDataset();

  const [period, setPeriod] = useState('last_30_days');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const { data: apiDatasets, refetch } = useQuery({
    queryKey: ['datasets', 'list', { page_size: 10 }],
    queryFn: () => datasetService.listDatasets({ page_size: 10 }),
    retry: 1,
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refetch(), refreshDatasets()]);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const handleExport = (format: 'csv' | 'xlsx' | 'json') => {
    const jsonStr = JSON.stringify(datasets, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DataGuard_Executive_Overview_${new Date().toISOString().split('T')[0]}.${format}`;
    a.click();
  };

  const allDatasets = (apiDatasets?.items && apiDatasets.items.length > 0) ? apiDatasets.items : datasets;
  const filteredDatasets = allDatasets.filter((d) =>
    searchTerm ? d.name.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  const totalRecords = allDatasets.reduce((sum, d) => sum + (d.row_count || 0), 0);
  const avgScore = allDatasets.length
    ? Math.round(allDatasets.reduce((sum, d) => sum + (d.quality_score || 0), 0) / allDatasets.length)
    : 88;

  // Dataset columns for ERP Data Table
  const datasetColumns: ColumnDef<Dataset>[] = [
    {
      key: 'name',
      header: 'Dataset Master Object',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#F1F4F8] border border-[#DCE3EA] flex items-center justify-center text-[#174A7E] flex-shrink-0">
            <Database size={12} />
          </div>
          <div>
            <Link
              to={`/datasets/${row.id}/quality`}
              className="font-semibold text-[#174A7E] hover:underline block leading-tight text-xs"
            >
              {row.name}
            </Link>
            <span className="text-[10px] text-[#64748B]">{row.file_name}</span>
          </div>
        </div>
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
      header: 'Columns',
      align: 'right',
      render: (val) => <span className="tabular-nums font-mono text-xs">{val || '—'}</span>,
    },
    {
      key: 'quality_score',
      header: 'Quality Index',
      align: 'center',
      render: (val) => (val != null ? <MiniScoreBadge score={val} /> : <span className="text-[#94A3B8]">—</span>),
    },
    {
      key: 'status',
      header: 'Lifecycle State',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'created_at',
      header: 'Last Audit Date',
      align: 'right',
      render: (val) => (
        <span className="text-[11px] text-[#64748B] tabular-nums">
          {val ? new Date(val).toLocaleDateString() : '2026-11-20'}
        </span>
      ),
    },
  ];

  // Critical issues columns
  const issueColumns: ColumnDef<QualityIssue>[] = [
    {
      key: 'column',
      header: 'Target Attribute',
      render: (val) => (
        <span className="font-mono text-[11px] font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val || 'DATASET_WIDE'}
        </span>
      ),
    },
    {
      key: 'issue_type',
      header: 'Defect Category',
      render: (val) => (
        <span className="text-xs font-medium text-[#1E293B] capitalize">
          {String(val).replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'affected_count',
      header: 'Breached Rows',
      align: 'right',
      render: (val, row) => (
        <div className="text-right">
          <span className="font-mono font-bold text-xs text-[#DC2626] tabular-nums">
            {val.toLocaleString()}
          </span>
          <span className="text-[10px] text-[#64748B] ml-1">({(row.percentage || 0.1).toFixed(2)}%)</span>
        </div>
      ),
    },
    {
      key: 'suggested_fix',
      header: 'Recommended Remediation Policy',
      render: (val) => <p className="text-xs text-[#475569] truncate max-w-xs">{val}</p>,
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <EnterprisePageHeader
        title="Automated Dataset Quality Inspection & Reliability Cockpit"
        description="Executive Overview & Real-Time Operational Quality Monitoring"
        badgeText="SYSTEM ACTIVE"
        badgeVariant="success"
        primaryAction={{
          label: 'Upload New Dataset',
          icon: Upload,
          onClick: () => navigate('/upload'),
        }}
        secondaryActions={[
          {
            label: 'Generate Quality Report',
            icon: FileText,
            onClick: () => navigate('/reports'),
          },
        ]}
      />

      {/* 2. Top Controls Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter datasets in overview cockpit..."
        dateRange={period}
        onDateRangeChange={setPeriod}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onExport={handleExport}
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Focus Dataset:</span>
            <select
              value={activeDatasetId}
              onChange={(e) => setActiveDatasetId(e.target.value)}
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

      {/* 3. KPI Section: Compact Rectangular KPI Panels (6 Required) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <EnterpriseMetricPanel
          code="KPI-01"
          label="Total Datasets"
          value={allDatasets.length}
          subValue="Active Repos"
          change={8.5}
          status="normal"
          icon={Database}
          onClick={() => navigate('/datasets')}
        />
        <EnterpriseMetricPanel
          code="KPI-02"
          label="Records Analyzed"
          value="708k"
          subValue="Total Rows"
          change={14.2}
          status="info"
          icon={Activity}
          onClick={() => navigate('/datasets')}
        />
        <EnterpriseMetricPanel
          code="KPI-03"
          label="Avg Quality Score"
          value="83%"
          subValue="Grade A-"
          change={2.1}
          status="success"
          icon={ShieldCheck}
          onClick={() => navigate(`/datasets/${activeDatasetId}/quality`)}
        />
        <EnterpriseMetricPanel
          code="KPI-04"
          label="Total Issues"
          value={21}
          subValue="Identified"
          change={-6.4}
          status="warning"
          icon={AlertTriangle}
          onClick={() => navigate(`/datasets/${activeDatasetId}/quality`)}
        />
        <EnterpriseMetricPanel
          code="KPI-05"
          label="Critical Issues"
          value={3}
          subValue="Action Required"
          change={-12.0}
          status="danger"
          icon={AlertOctagon}
          onClick={() => navigate(`/datasets/${activeDatasetId}/quality`)}
        />
        <EnterpriseMetricPanel
          code="KPI-06"
          label="Completed Analyses"
          value="48"
          subValue="100% Success"
          change={18.0}
          status="info"
          icon={CheckCircle2}
          onClick={() => navigate('/reports/history')}
        />
      </div>

      {/* 4. Analytics Section: 6 Analytical Dimensions (Trend, Distribution, Missing Values, Duplicates, Dimensions, Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quality Trend */}
        <EnterpriseChartPanel
          code="ANL-01"
          title="Dataset Quality Trend (SLA 75%)"
          subtitle="Chronological inspection score trajectory across 30 days"
          className="lg:col-span-2"
          onExport={() => alert('Exporting Quality Trend Graph')}
        >
          <QualityTrendChart data={mockTrendData} height={210} threshold={75} />
        </EnterpriseChartPanel>

        {/* Issue Distribution by Severity */}
        <EnterpriseChartPanel
          code="ANL-02"
          title="Issue Severity Distribution"
          subtitle="Defect count breakdown by risk tier"
          onExport={() => alert('Exporting Severity Chart')}
        >
          <IssueSeverityChart critical={mockCriticalIssues.length} warning={12} info={6} height={210} />
        </EnterpriseChartPanel>
      </div>

      {/* Second Row Analytics: Missing Values & Duplicates & Quality Dimensions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Missing Values Analysis */}
        <div className="erp-card">
          <div className="erp-card-header">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
                ANL-03
              </span>
              <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Missing Values Analysis
              </h3>
            </div>
            <Link
              to="/quality/missing-values"
              className="text-[11px] text-[#174A7E] font-medium hover:underline flex items-center gap-0.5"
            >
              <span>Inspect</span>
              <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between pb-1 border-b border-[#EDF2F7]">
              <span className="text-[#64748B]">Dataset Inspected:</span>
              <span className="font-semibold text-[#1E293B] truncate max-w-[170px]">{activeDataset?.name}</span>
            </div>
            <div className="space-y-1.5">
              <div>
                <div className="flex justify-between text-[11px] text-[#475569] mb-1">
                  <span>middle_initial (Demographic)</span>
                  <span className="font-mono font-bold text-[#D97706]">18.4% Null</span>
                </div>
                <div className="h-2 w-full bg-[#EDF2F7] rounded overflow-hidden">
                  <div className="h-full bg-[#D97706]" style={{ width: '18.4%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-[#475569] mb-1">
                  <span>secondary_phone_contact</span>
                  <span className="font-mono font-bold text-[#D97706]">12.1% Null</span>
                </div>
                <div className="h-2 w-full bg-[#EDF2F7] rounded overflow-hidden">
                  <div className="h-full bg-[#D97706]" style={{ width: '12.1%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-[#475569] mb-1">
                  <span>tax_exempt_certificate_id</span>
                  <span className="font-mono font-bold text-[#16834A]">2.3% Null</span>
                </div>
                <div className="h-2 w-full bg-[#EDF2F7] rounded overflow-hidden">
                  <div className="h-full bg-[#16834A]" style={{ width: '2.3%' }} />
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#EDF2F7] flex items-center justify-between text-[11px] text-[#64748B]">
              <span>Overall Completeness:</span>
              <span className="font-bold text-[#16834A]">96.4% Non-Null</span>
            </div>
          </div>
        </div>

        {/* Duplicate Records Analysis */}
        <div className="erp-card">
          <div className="erp-card-header">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
                ANL-04
              </span>
              <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Duplicate Records Audit
              </h3>
            </div>
            <Link
              to="/quality/duplicates"
              className="text-[11px] text-[#174A7E] font-medium hover:underline flex items-center gap-0.5"
            >
              <span>Audit</span>
              <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-3.5 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Exact Duplicate Rows</span>
                <span className="text-lg font-bold text-[#DC2626] font-mono tabular-nums">14</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block font-semibold uppercase">Fuzzy Key Matches</span>
                <span className="text-lg font-bold text-[#D97706] font-mono tabular-nums">48</span>
              </div>
            </div>
            <div className="space-y-1 text-[11px] text-[#475569]">
              <div className="flex justify-between py-1 border-b border-[#EDF2F7]">
                <span>Primary Key Collisions:</span>
                <span className="font-mono font-semibold text-[#1E293B]">0 (Clean)</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#EDF2F7]">
                <span>Customer Email Duplicates:</span>
                <span className="font-mono font-semibold text-[#D97706]">24 instances</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Uniqueness Index Score:</span>
                <span className="font-mono font-bold text-[#16834A]">98.8% Uniqueness</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quality Dimension Comparison */}
        <div className="erp-card">
          <div className="erp-card-header">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
                ANL-05
              </span>
              <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Quality Dimension Matrix
              </h3>
            </div>
            <Link
              to={`/datasets/${activeDatasetId}/quality`}
              className="text-[11px] text-[#174A7E] font-medium hover:underline flex items-center gap-0.5"
            >
              <span>Dimensions</span>
              <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-3.5 space-y-2 text-xs">
            {[
              { dim: 'Completeness', score: 94, weight: '25%' },
              { dim: 'Uniqueness', score: 96, weight: '25%' },
              { dim: 'Validity (Rules & Regex)', score: 82, weight: '25%' },
              { dim: 'Consistency & Integrity', score: 98, weight: '25%' },
            ].map((d) => (
              <div key={d.dim}>
                <div className="flex justify-between text-[11px] text-[#475569] mb-0.5">
                  <span>{d.dim} <i className="text-[10px] text-[#94A3B8]">({d.weight})</i></span>
                  <span className="font-mono font-bold text-[#174A7E]">{d.score}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#EDF2F7] rounded overflow-hidden">
                  <div
                    className="h-full bg-[#174A7E]"
                    style={{ width: `${d.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Bottom Section: Data Tables */}
      <div className="space-y-4">
        {/* Recent Datasets Table */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                Recent Master Datasets Ledger
              </h2>
              <p className="text-[11px] text-[#64748B]">All registered data repositories under active quality control</p>
            </div>
            <Link
              to="/datasets"
              className="erp-btn-secondary text-xs"
            >
              <Database size={13} />
              <span>Full Repository Catalog</span>
            </Link>
          </div>

          <EnterpriseDataTable
            columns={datasetColumns}
            data={filteredDatasets.slice(0, 5)}
            keyField="id"
            actions={(row) => (
              <div className="flex items-center justify-end gap-1">
                <button
                  onClick={() => navigate(`/datasets/${row.id}/quality`)}
                  className="erp-btn-icon w-6 h-6"
                  title="Inspect Quality"
                >
                  <ShieldCheck size={12} className="text-[#174A7E]" />
                </button>
                <button
                  onClick={() => navigate(`/datasets/${row.id}/profile`)}
                  className="erp-btn-icon w-6 h-6"
                  title="Column Profiler"
                >
                  <Eye size={12} className="text-[#0F766E]" />
                </button>
              </div>
            )}
          />
        </div>

        {/* Critical Issues Table & Recent Activity Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                  Critical Quality Deficiencies Requiring Action
                </h2>
                <p className="text-[11px] text-[#64748B]">High-severity data constraint and validation violations</p>
              </div>
              <EnterpriseStatusBadge
                label={`${mockCriticalIssues.length} CRITICAL DEFECTS`}
                variant="danger"
                size="sm"
              />
            </div>
            <EnterpriseDataTable
              columns={issueColumns}
              data={mockCriticalIssues}
              keyField="id"
              actions={(row) => (
                <button
                  onClick={() => navigate(`/datasets/${row.dataset_id}/clean`)}
                  className="px-2 py-0.5 bg-[#174A7E] text-white text-[11px] rounded hover:bg-[#12385D]"
                >
                  Remediate
                </button>
              )}
            />
          </div>

          {/* Recent Analysis Activity Stream */}
          <div className="erp-card">
            <div className="erp-card-header">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono font-bold px-1 py-0.2 bg-[#F1F4F8] text-[#475569] rounded border border-[#DCE3EA]">
                  ANL-06
                </span>
                <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
                  Audit Activity Stream
                </h3>
              </div>
              <Clock size={13} className="text-[#94A3B8]" />
            </div>
            <div className="divide-y divide-[#EDF2F7] max-h-80 overflow-y-auto">
              {mockRecentActivity.map((act) => (
                <div key={act.id} className="p-3 text-xs hover:bg-[#F8FAFC] transition-colors">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-semibold text-[#1E293B]">{act.action}</span>
                    <span className="text-[10px] text-[#94A3B8]">{act.time}</span>
                  </div>
                  <p className="text-[11px] text-[#174A7E] font-medium truncate">{act.dataset}</p>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-[#64748B]">
                    <span>By: {act.user}</span>
                    <span className="font-mono text-[#475569]">{act.metrics}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-2 border-t border-[#EDF2F7] bg-[#F8FAFC] text-center">
              <Link to="/reports/history" className="text-xs font-medium text-[#174A7E] hover:underline">
                View Complete Inspection Execution Log
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
