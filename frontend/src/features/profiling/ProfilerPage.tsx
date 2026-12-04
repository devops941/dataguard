import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Play,
  Hash,
  Type,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  ShieldCheck,
  Layers,
  Database,
  ArrowRight,
  TrendingUp,
  AlertOctagon,
  Wrench,
  PieChart,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { DistributionChart } from '../../components/charts/DistributionChart';
import { datasetService } from '../../services/datasetService';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { ColumnProfile, ProfilingResult } from '../../types';

export const ProfilerPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const datasetId = id || activeDatasetId;
  const currentDataset = datasets.find((d) => d.id === datasetId) || activeDataset;

  const [expandedCols, setExpandedCols] = useState<Record<string, boolean>>({
    credit_limit_usd: true, // Pre-expand high-interest numeric column
  });
  const [typeFilter, setTypeFilter] = useState<'all' | 'numeric' | 'categorical' | 'datetime'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isProfiling, setIsProfiling] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Fetch real profiling or provide rich mock data
  const { data: apiProfiling, refetch } = useQuery({
    queryKey: ['datasets', datasetId, 'profiling'],
    queryFn: () => datasetService.getProfilingResults(datasetId),
    enabled: !!datasetId,
  });

  const toggleExpand = (colName: string) => {
    setExpandedCols((prev) => ({ ...prev, [colName]: !prev[colName] }));
  };

  const handleStartProfiling = async () => {
    setIsProfiling(true);
    try {
      await datasetService.startProfiling(datasetId);
      setTimeout(async () => {
        await refetch();
        setIsProfiling(false);
      }, 1500);
    } catch {
      setTimeout(() => setIsProfiling(false), 1000);
    }
  };

  // Mock comprehensive enterprise profiling columns
  const mockColumns: ColumnProfile[] = [
    {
      name: 'customer_account_id',
      dtype: 'int64',
      count: 54200,
      null_count: 0,
      null_percentage: 0.0,
      unique_count: 54200,
      unique_percentage: 100.0,
      min: 100001,
      max: 154200,
      mean: 127100.5,
      median: 127100,
      std: 15646.28,
      sample_values: [100001, 100002, 100003, 100004, 100005],
      distribution: [
        { value: '100k-110k', count: 10000 },
        { value: '110k-120k', count: 10000 },
        { value: '120k-130k', count: 10000 },
        { value: '130k-140k', count: 10000 },
        { value: '140k-154k', count: 14200 },
      ],
      is_numeric: true,
      is_categorical: false,
      is_datetime: false,
    },
    {
      name: 'corporate_legal_name',
      dtype: 'string (varchar)',
      count: 54200,
      null_count: 0,
      null_percentage: 0.0,
      unique_count: 51890,
      unique_percentage: 95.7,
      sample_values: [
        'Acme Global Logistics Inc',
        'Beacon Pharmaceuticals LLC',
        'Centric Financial Group',
        'Delta Industrial Supplies',
        'Apex BioTech Ltd',
      ],
      distribution: [
        { value: 'Inc / Corp', count: 28400 },
        { value: 'LLC / Ltd', count: 18200 },
        { value: 'SA / AG / Gmbh', count: 7290 },
      ],
      is_numeric: false,
      is_categorical: true,
      is_datetime: false,
    },
    {
      name: 'credit_limit_usd',
      dtype: 'float64',
      count: 53920,
      null_count: 280,
      null_percentage: 0.52,
      unique_count: 1420,
      unique_percentage: 2.6,
      min: 1000,
      max: 2500000,
      mean: 145020.8,
      median: 75000,
      std: 184500.2,
      q25: 25000,
      q75: 200000,
      sample_values: [25000.0, 50000.0, 100000.0, 250000.0, 500000.0],
      distribution: [
        { value: '$1k-$25k', count: 16400 },
        { value: '$25k-$100k', count: 22100 },
        { value: '$100k-$500k', count: 12200 },
        { value: '$500k-$1M', count: 2800 },
        { value: '>$1M', count: 420 },
      ],
      is_numeric: true,
      is_categorical: false,
      is_datetime: false,
    },
    {
      name: 'risk_classification_tier',
      dtype: 'category (enum)',
      count: 54200,
      null_count: 0,
      null_percentage: 0.0,
      unique_count: 4,
      unique_percentage: 0.01,
      mode: 'Tier-1 (Prime)',
      sample_values: ['Tier-1 (Prime)', 'Tier-2 (Moderate)', 'Tier-3 (High Risk)', 'Watchlist'],
      distribution: [
        { value: 'Tier-1 (Prime)', count: 32400 },
        { value: 'Tier-2 (Moderate)', count: 16200 },
        { value: 'Tier-3 (High)', count: 4800 },
        { value: 'Watchlist', count: 800 },
      ],
      is_numeric: false,
      is_categorical: true,
      is_datetime: false,
    },
    {
      name: 'onboarding_audit_timestamp',
      dtype: 'datetime64[ns, UTC]',
      count: 54100,
      null_count: 100,
      null_percentage: 0.18,
      unique_count: 48900,
      unique_percentage: 90.2,
      min: '2024-01-01T00:00:00Z',
      max: '2026-11-19T23:59:59Z',
      sample_values: ['2026-03-14T09:20:00Z', '2026-06-22T14:15:30Z', '2026-09-08T11:45:00Z'],
      is_numeric: false,
      is_categorical: false,
      is_datetime: true,
    },
    {
      name: 'settlement_currency_code',
      dtype: 'string (ISO-4217)',
      count: 54111,
      null_count: 89,
      null_percentage: 0.16,
      unique_count: 14,
      unique_percentage: 0.03,
      mode: 'USD',
      sample_values: ['USD', 'EUR', 'GBP', 'JPY', 'CAD'],
      distribution: [
        { value: 'USD', count: 38200 },
        { value: 'EUR', count: 9400 },
        { value: 'GBP', count: 4100 },
        { value: 'Others', count: 2411 },
      ],
      is_numeric: false,
      is_categorical: true,
      is_datetime: false,
    },
  ];

  const columns = apiProfiling?.columns && apiProfiling.columns.length > 0 ? apiProfiling.columns : mockColumns;

  const filteredColumns = columns.filter((c) => {
    if (typeFilter === 'numeric' && !c.is_numeric) return false;
    if (typeFilter === 'categorical' && !c.is_categorical) return false;
    if (typeFilter === 'datetime' && !c.is_datetime) return false;
    if (searchTerm && !c.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const totalNullCells = columns.reduce((s, c) => s + (c.null_count || 0), 0);
  const totalCells = (currentDataset?.row_count || 54200) * columns.length;
  const missingPercentage = totalCells ? ((totalNullCells / totalCells) * 100).toFixed(2) : '0.00';

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Index',
      'Attribute Name',
      'Data Type',
      'Populated Count',
      'Null Percentage',
      'Distinct Count',
      'Min Value',
      'Max Value',
      'Mean',
      'Std Dev',
    ];

    const rows = filteredColumns.map((col, idx) => [
      idx + 1,
      `"${col.name}"`,
      `"${col.dtype}"`,
      col.count || 0,
      `${(col.null_percentage || 0).toFixed(2)}%`,
      col.unique_count || 0,
      col.min != null ? `"${col.min}"` : '""',
      col.max != null ? `"${col.max}"` : '""',
      col.mean != null ? col.mean : '""',
      col.std != null ? col.std : '""',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Profiling_Ledger_${currentDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice('Attribute Statistics Ledger downloaded as CSV');
    setTimeout(() => setExportNotice(null), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <EnterprisePageHeader
        title={`Automated Column Profiler: ${currentDataset?.name || 'Customer_Master_360.csv'}`}
        description="Attribute Schemas, Statistical Moments, Cardinality Ratios, and Distribution Profiles"
        badgeText={`${columns.length} ATTRIBUTES CHECKED`}
        badgeVariant="teal"
        primaryAction={{
          label: isProfiling ? 'Profiling Dataset...' : 'Execute Deep Re-Profile',
          icon: Play,
          disabled: isProfiling,
          onClick: handleStartProfiling,
        }}
        secondaryActions={[
          {
            label: 'Inspect Quality Scorecard',
            icon: ShieldCheck,
            onClick: () => navigate(`/datasets/${datasetId}/quality`),
          },
        ]}
      />

      {/* Export feedback toast */}
      {exportNotice && (
        <div className="flex items-center gap-2 p-2.5 rounded-[3px] bg-emerald-50 border border-emerald-200 text-xs text-[#16834A] animate-fade-in">
          <CheckCircle2 size={15} />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* KPI Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="PRF-01"
          label="Profiled Columns"
          value={columns.length}
          subValue="100% Inferred"
          status="normal"
        />
        <EnterpriseMetricPanel
          code="PRF-02"
          label="Missing Values"
          value={`${missingPercentage}%`}
          subValue={`${totalNullCells.toLocaleString()} null cells`}
          status={Number(missingPercentage) > 5 ? 'warning' : 'success'}
        />
        <EnterpriseMetricPanel
          code="PRF-03"
          label="Numeric Features"
          value={columns.filter((c) => c.is_numeric).length}
          subValue="Moments Available"
          status="info"
        />
        <EnterpriseMetricPanel
          code="PRF-04"
          label="Categorical / Enums"
          value={columns.filter((c) => c.is_categorical).length}
          subValue="Distribution Mapped"
          status="normal"
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter attribute names (e.g. credit, id, timestamp)..."
        filters={[
          {
            key: 'type',
            label: 'Data Type',
            value: typeFilter,
            options: [
              { label: 'All Inferred Types', value: 'all' },
              { label: 'Numeric (int, float)', value: 'numeric' },
              { label: 'Categorical & Enums', value: 'categorical' },
              { label: 'Date & Timestamps', value: 'datetime' },
            ],
            onChange: (val) => setTypeFilter(val as any),
          },
        ]}
        onRefresh={() => refetch()}
        onExport={handleExportCSV}
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Dataset:</span>
            <select
              value={datasetId}
              onChange={(e) => {
                setActiveDatasetId(e.target.value);
                navigate(`/datasets/${e.target.value}/profile`);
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

      {/* Enterprise Column Statistics Table */}
      <div className="erp-table-container">
        <div className="px-3 py-2 bg-[#FAFCFE] border-b border-[#DCE3EA] flex items-center justify-between text-xs font-bold text-[#1E293B]">
          <span className="uppercase tracking-wider">
            Attribute Statistics Ledger ({filteredColumns.length} Columns)
          </span>
          <span className="text-[11px] font-normal text-[#64748B]">
            Click row to expand frequency distribution and quantiles
          </span>
        </div>

        <table className="erp-table erp-table-dense">
          <thead>
            <tr>
              <th style={{ width: '36px' }}>#</th>
              <th>Attribute Name</th>
              <th>Data Type</th>
              <th style={{ textAlign: 'right' }}>Populated</th>
              <th style={{ textAlign: 'right' }}>Null %</th>
              <th style={{ textAlign: 'right' }}>Distinct Values</th>
              <th style={{ textAlign: 'right' }}>Min Value</th>
              <th style={{ textAlign: 'right' }}>Max Value</th>
              <th style={{ textAlign: 'right' }}>Mean (Avg)</th>
              <th style={{ textAlign: 'right' }}>Std Dev</th>
              <th style={{ width: '40px' }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredColumns.map((col, idx) => {
              const isExpanded = !!expandedCols[col.name];
              const nullPct = col.null_percentage || 0;

              return (
                <React.Fragment key={col.name}>
                  <tr
                    onClick={() => toggleExpand(col.name)}
                    className="cursor-pointer hover:bg-[#F0F6FC] transition-colors"
                  >
                    <td className="text-[11px] text-[#94A3B8] font-mono">{idx + 1}</td>
                    <td>
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#174A7E]">
                        {col.is_numeric ? (
                          <Hash size={12} className="text-[#2563EB]" />
                        ) : col.is_datetime ? (
                          <Calendar size={12} className="text-[#7C3AED]" />
                        ) : (
                          <Type size={12} className="text-[#0F766E]" />
                        )}
                        <span>{col.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-[10px] text-[#475569] bg-[#F1F4F8] px-1.5 py-0.2 rounded border border-[#DCE3EA]">
                        {col.dtype}
                      </span>
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#1E293B]">
                      {col.count?.toLocaleString()}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums">
                      <span
                        className={
                          nullPct > 10
                            ? 'text-[#DC2626] font-bold'
                            : nullPct > 2
                            ? 'text-[#D97706]'
                            : 'text-[#16834A]'
                        }
                      >
                        {nullPct.toFixed(2)}%
                      </span>
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#1E293B]">
                      {col.unique_count?.toLocaleString()}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#64748B]">
                      {col.min != null ? String(col.min) : '—'}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#64748B]">
                      {col.max != null ? String(col.max) : '—'}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#1E293B]">
                      {col.is_numeric && col.mean != null ? col.mean.toFixed(2) : '—'}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#64748B]">
                      {col.is_numeric && col.std != null ? col.std.toFixed(2) : '—'}
                    </td>
                    <td className="text-center text-[#94A3B8]">
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </td>
                  </tr>

                  {/* Expanded Row: Distribution Chart, Quantiles & Cross-Module Drilldown */}
                  {isExpanded && (
                    <tr className="bg-[#FAFCFE]">
                      <td colSpan={11} className="p-4 border-b border-[#DCE3EA]">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Left: Statistical Moments & Quantiles */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[11px] font-bold text-[#174A7E] uppercase tracking-wider">
                                Statistical Moments &amp; Quantile Distribution
                              </h4>
                              {col.is_numeric && (
                                <span className="text-[10px] font-mono text-[#0F766E] font-semibold bg-[#F0FDFA] px-1.5 py-0.5 rounded border border-[#CCFBF1]">
                                  IQR: {col.q75 && col.q25 ? (col.q75 - col.q25).toLocaleString() : 'Computed'}
                                </span>
                              )}
                            </div>

                            {/* 5-Point Summary Grid for Numeric, Mode for Categorical */}
                            {col.is_numeric ? (
                              <div className="grid grid-cols-3 gap-2 text-xs">
                                <div className="bg-white border border-[#DCE3EA] rounded p-2">
                                  <span className="text-[10px] text-[#64748B] block">25th Percentile (Q1)</span>
                                  <span className="font-mono font-bold text-[#1E293B]">
                                    {col.q25 != null ? col.q25.toLocaleString() : '—'}
                                  </span>
                                </div>
                                <div className="bg-white border border-[#DCE3EA] rounded p-2">
                                  <span className="text-[10px] text-[#64748B] block">Median (P50)</span>
                                  <span className="font-mono font-bold text-[#1E293B]">
                                    {col.median != null ? col.median.toLocaleString() : '—'}
                                  </span>
                                </div>
                                <div className="bg-white border border-[#DCE3EA] rounded p-2">
                                  <span className="text-[10px] text-[#64748B] block">75th Percentile (Q3)</span>
                                  <span className="font-mono font-bold text-[#1E293B]">
                                    {col.q75 != null ? col.q75.toLocaleString() : '—'}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white border border-[#DCE3EA] rounded p-2 text-xs">
                                <div className="flex justify-between items-center">
                                  <span className="text-[10px] text-[#64748B]">Modal Category (Most Frequent)</span>
                                  <span className="font-mono font-bold text-[#174A7E]">{col.mode || 'N/A'}</span>
                                </div>
                              </div>
                            )}

                            {/* Top Distinct Sample Values */}
                            {col.sample_values && col.sample_values.length > 0 && (
                              <div>
                                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                                  Sample Ledger Records:
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {col.sample_values.map((v, sIdx) => (
                                    <span
                                      key={sIdx}
                                      className="font-mono text-[11px] bg-white border border-[#CBD5E1] px-2 py-0.5 rounded text-[#334155]"
                                    >
                                      {v != null ? String(v) : 'null'}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Cross-Module Operational Links */}
                            <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#EDF2F7]">
                              {col.is_numeric && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/datasets/${datasetId}/outliers`);
                                  }}
                                  className="erp-btn-secondary text-[11px] py-1 px-2.5 flex items-center gap-1.5"
                                >
                                  <TrendingUp size={12} className="text-[#0F766E]" />
                                  <span>Inspect Outliers</span>
                                </button>
                              )}
                              {(col.null_count || 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/quality/missing-values`);
                                  }}
                                  className="erp-btn-secondary text-[11px] py-1 px-2.5 flex items-center gap-1.5"
                                >
                                  <AlertOctagon size={12} className="text-[#D97706]" />
                                  <span>Audit Missing Values</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/processing/visualization`);
                                }}
                                className="erp-btn-secondary text-[11px] py-1 px-2.5 flex items-center gap-1.5"
                              >
                                <PieChart size={12} className="text-[#174A7E]" />
                                <span>BI Studio</span>
                              </button>
                            </div>
                          </div>

                          {/* Right: Frequency Histogram */}
                          <div>
                            <h4 className="text-[11px] font-bold text-[#174A7E] uppercase tracking-wider mb-2">
                              Observed Frequency Distribution
                            </h4>
                            {col.distribution && col.distribution.length > 0 ? (
                              <div className="bg-white p-2 border border-[#DCE3EA] rounded">
                                <DistributionChart
                                  data={col.distribution}
                                  color={col.is_numeric ? '#174A7E' : '#0F766E'}
                                  height={140}
                                />
                              </div>
                            ) : (
                              <div className="h-32 bg-white border border-[#DCE3EA] rounded flex items-center justify-center text-xs text-[#94A3B8]">
                                High-cardinality primary key (uniform distribution)
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
