import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  TrendingUp,
  Sliders,
  Database,
  ArrowRight,
  Download,
  Info,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface StatMoment {
  attribute: string;
  count: number;
  mean: number;
  std_dev: number;
  variance: number;
  median: number;
  iqr: number;
  skewness: number;
  kurtosis: number;
  min: number;
  max: number;
}

export const StatisticalAnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [searchTerm, setSearchTerm] = useState('');

  const mockStats: StatMoment[] = [
    {
      attribute: 'credit_limit_usd',
      count: 53920,
      mean: 145020.8,
      std_dev: 184500.2,
      variance: 3.4e10,
      median: 75000,
      iqr: 175000,
      skewness: 2.45,
      kurtosis: 7.82,
      min: 1000,
      max: 2500000,
    },
    {
      attribute: 'customer_account_id',
      count: 54200,
      mean: 127100.5,
      std_dev: 15646.2,
      variance: 2.4e8,
      median: 127100,
      iqr: 27100,
      skewness: 0.01,
      kurtosis: -1.2,
      min: 100001,
      max: 154200,
    },
    {
      attribute: 'annual_revenue_usd',
      count: 52100,
      mean: 4850000,
      std_dev: 9280000,
      variance: 8.4e13,
      median: 2200000,
      iqr: 4500000,
      skewness: 3.12,
      kurtosis: 11.4,
      min: 50000,
      max: 85000000,
    },
    {
      attribute: 'tenure_months',
      count: 54200,
      mean: 42.6,
      std_dev: 28.4,
      variance: 806.5,
      median: 36,
      iqr: 38,
      skewness: 0.72,
      kurtosis: -0.15,
      min: 1,
      max: 144,
    },
  ];

  const filtered = mockStats.filter((s) =>
    searchTerm ? s.attribute.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  // Correlation Matrix data
  const corrAttributes = ['credit_limit_usd', 'annual_revenue_usd', 'tenure_months'];
  const correlationMatrix: Record<string, Record<string, number>> = {
    credit_limit_usd: { credit_limit_usd: 1.0, annual_revenue_usd: 0.78, tenure_months: 0.42 },
    annual_revenue_usd: { credit_limit_usd: 0.78, annual_revenue_usd: 1.0, tenure_months: 0.35 },
    tenure_months: { credit_limit_usd: 0.42, annual_revenue_usd: 0.35, tenure_months: 1.0 },
  };

  const handleExportCSV = () => {
    const headers = ['Attribute', 'Sample Size (N)', 'Mean', 'Median', 'Std Dev', 'IQR', 'Skewness', 'Kurtosis', 'Min', 'Max'];
    const rows = filtered.map((s) => [
      `"${s.attribute}"`,
      s.count,
      s.mean,
      s.median,
      s.std_dev,
      s.iqr,
      s.skewness,
      s.kurtosis,
      s.min,
      s.max,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Statistical_Moments_${activeDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<StatMoment>[] = [
    {
      key: 'attribute',
      header: 'Numerical Attribute',
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val}
        </span>
      ),
    },
    {
      key: 'count',
      header: 'Sample Size (N)',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#1E293B]">{val.toLocaleString()}</span>,
    },
    {
      key: 'mean',
      header: 'Mean (Average)',
      align: 'right',
      render: (val) => <span className="font-mono text-xs font-bold text-[#1E293B] tabular-nums">{val.toLocaleString()}</span>,
    },
    {
      key: 'median',
      header: 'Median (50th)',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#334155]">{val.toLocaleString()}</span>,
    },
    {
      key: 'std_dev',
      header: 'Std Dev (σ)',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#64748B]">{val.toLocaleString()}</span>,
    },
    {
      key: 'iqr',
      header: 'IQR (Q3-Q1)',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#64748B]">{val.toLocaleString()}</span>,
    },
    {
      key: 'skewness',
      header: 'Skewness',
      align: 'right',
      render: (val) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            Math.abs(val) > 1 ? 'text-[#D97706]' : 'text-[#16834A]'
          }`}
        >
          {val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'kurtosis',
      header: 'Kurtosis (Tails)',
      align: 'right',
      render: (val) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            val > 3 ? 'text-[#DC2626]' : 'text-[#64748B]'
          }`}
        >
          {val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'min',
      header: 'Min Bound',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#64748B]">{val.toLocaleString()}</span>,
    },
    {
      key: 'max',
      header: 'Max Bound',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#64748B]">{val.toLocaleString()}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Parametric Statistical Moments & Correlation Matrix: ${activeDataset?.name}`}
        description="Comprehensive Descriptive Statistics, Gaussian Normality Indicators, and Pearson Correlation Analysis"
        badgeText="DESCRIPTIVE STATS"
        badgeVariant="teal"
        primaryAction={{
          label: 'Open Visualization Studio',
          icon: BarChart2,
          onClick: () => navigate('/processing/visualization'),
        }}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="STA-01"
          label="Inspected Numeric Moments"
          value="4"
          subValue="Continuous variables"
          status="normal"
        />
        <EnterpriseMetricPanel
          code="STA-02"
          label="Max Positive Correlation"
          value="r = +0.78"
          subValue="Credit vs Revenue"
          status="success"
          icon={TrendingUp}
        />
        <EnterpriseMetricPanel
          code="STA-03"
          label="Heavy Tailed Features"
          value="2"
          subValue="Kurtosis > 3.0"
          status="warning"
        />
        <EnterpriseMetricPanel
          code="STA-04"
          label="Right-Skewed Distributions"
          value="2"
          subValue="Requires log-transform"
          status="info"
        />
      </div>

      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter numerical attributes..."
        onRefresh={() => setSearchTerm('')}
        onExport={handleExportCSV}
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Dataset:</span>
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

      {/* Main Stats Table */}
      <EnterpriseDataTable
        columns={columns}
        data={filtered}
        keyField="attribute"
      />

      {/* Pearson Correlation Matrix */}
      <div className="erp-card p-4 space-y-3 bg-white">
        <div className="flex items-center justify-between border-b border-[#EDF2F7] pb-2">
          <div>
            <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              Pearson Bivariate Correlation Matrix (r &isin; [-1, +1])
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Values near &plusmn;1 indicate high co-variance; near 0 indicate statistical independence.
            </p>
          </div>
          <span className="text-[10px] font-mono text-[#174A7E] font-bold bg-[#F1F4F8] px-2 py-0.5 rounded border border-[#DCE3EA]">
            PEARSON R
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="erp-table erp-table-dense">
            <thead>
              <tr>
                <th className="w-48">Attribute</th>
                {corrAttributes.map((attr) => (
                  <th key={attr} className="text-center font-mono text-[11px] font-bold">
                    {attr}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {corrAttributes.map((rowAttr) => (
                <tr key={rowAttr}>
                  <td className="font-mono text-xs font-semibold text-[#174A7E] bg-[#FAFCFE]">
                    {rowAttr}
                  </td>
                  {corrAttributes.map((colAttr) => {
                    const r = correlationMatrix[rowAttr]?.[colAttr] ?? 0;
                    const isDiag = rowAttr === colAttr;
                    const isHigh = Math.abs(r) >= 0.7;

                    let bgClass = 'bg-white';
                    let textClass = 'text-[#64748B]';

                    if (isDiag) {
                      bgClass = 'bg-[#F8FAFC]';
                      textClass = 'text-[#1E293B] font-bold';
                    } else if (isHigh) {
                      bgClass = r > 0 ? 'bg-[#F0FDF4]' : 'bg-[#FEF2F2]';
                      textClass = r > 0 ? 'text-[#16834A] font-bold' : 'text-[#DC2626] font-bold';
                    }

                    return (
                      <td
                        key={colAttr}
                        className={`text-center font-mono text-xs tabular-nums ${bgClass} ${textClass}`}
                      >
                        {r > 0 ? `+${r.toFixed(2)}` : r.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
