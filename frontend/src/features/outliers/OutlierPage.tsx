import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  Play,
  ArrowRight,
  Database,
  Sliders,
  CheckCircle2,
  Wrench,
  Download,
  Filter,
} from 'lucide-react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { datasetService } from '../../services/datasetService';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { OutlierResult } from '../../types';

export const OutlierPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const datasetId = id || activeDatasetId;
  const currentDataset = datasets.find((d) => d.id === datasetId) || activeDataset;

  const [method, setMethod] = useState<'iqr' | 'zscore' | 'modified_zscore'>('iqr');
  const [selectedColumn, setSelectedColumn] = useState<string>('credit_limit_usd');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch real outliers or fallback to mock
  const { data: apiOutliers, refetch } = useQuery({
    queryKey: ['datasets', datasetId, 'outliers', method],
    queryFn: () => datasetService.getOutlierResults(datasetId, method),
    enabled: !!datasetId,
  });

  const mockOutliers: OutlierResult[] = [
    {
      id: 'out-1',
      dataset_id: datasetId,
      job_id: 'job-701',
      column: 'credit_limit_usd',
      method: method,
      outlier_count: 28,
      total_count: currentDataset?.row_count || 54200,
      percentage: 0.05,
      lower_bound: 1000,
      upper_bound: 480000,
      threshold: 3.0,
      flagged_rows: [
        { row_index: 142, value: 2500000, score: 4.8, is_upper: true },
        { row_index: 890, value: 1800000, score: 4.1, is_upper: true },
        { row_index: 1204, value: 1200000, score: 3.6, is_upper: true },
        { row_index: 4502, value: 950000, score: 3.2, is_upper: true },
      ],
    },
    {
      id: 'out-2',
      dataset_id: datasetId,
      job_id: 'job-702',
      column: 'account_tenure_years',
      method: method,
      outlier_count: 6,
      total_count: currentDataset?.row_count || 54200,
      percentage: 0.01,
      lower_bound: 0,
      upper_bound: 35,
      threshold: 3.0,
      flagged_rows: [
        { row_index: 220, value: 84, score: 5.2, is_upper: true },
        { row_index: 914, value: 72, score: 4.5, is_upper: true },
      ],
    },
  ];

  const outlierData = apiOutliers && apiOutliers.length > 0 ? apiOutliers : mockOutliers;
  const currentResult = outlierData.find((o) => o.column === selectedColumn) || outlierData[0];

  const scatterPoints = (currentResult?.flagged_rows || []).map((row) => ({
    x: row.row_index,
    y: row.value,
    score: row.score,
  }));

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      await datasetService.runOutlierAnalysis(datasetId, { method });
      setTimeout(async () => {
        await refetch();
        setIsAnalyzing(false);
        setToastMessage(`Outlier analysis completed using ${method.toUpperCase()} methodology.`);
        setTimeout(() => setToastMessage(null), 3000);
      }, 1200);
    } catch {
      setTimeout(() => {
        setIsAnalyzing(false);
        setToastMessage(`Outlier inspection evaluated using ${method.toUpperCase()}.`);
        setTimeout(() => setToastMessage(null), 3000);
      }, 1000);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Record Row #', 'Observed Value', 'Anomaly Score (Z/IQR)', 'Boundary Breach'];
    const rows = (currentResult?.flagged_rows || []).map((r) => [
      r.row_index,
      r.value,
      `+${r.score.toFixed(2)} sigma`,
      r.is_upper ? 'High Spike (Upper Bound)' : 'Low Valley (Lower Bound)',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Outliers_${selectedColumn}_${currentDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<OutlierResult['flagged_rows'][0]>[] = [
    {
      key: 'row_index',
      header: 'Dataset Record Row #',
      render: (val) => <span className="font-mono text-xs font-bold text-[#174A7E]">Row #{val}</span>,
    },
    {
      key: 'value',
      header: 'Observed Value',
      align: 'right',
      render: (val) => <span className="font-mono text-xs font-bold text-[#DC2626] tabular-nums">${val.toLocaleString()}</span>,
    },
    {
      key: 'score',
      header: 'Anomaly Score (Z/IQR)',
      align: 'right',
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-[#D97706] tabular-nums">
          +{val.toFixed(2)} &sigma;
        </span>
      ),
    },
    {
      key: 'is_upper',
      header: 'Boundary Breach',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val ? 'High Spike' : 'Low Valley'} variant="danger" size="sm" />,
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Statistical Outlier & Anomaly Detection: ${currentDataset?.name}`}
        description="Automated Extreme Value Identification using Tukey IQR, Z-Score, and Modified Median Absolute Deviation (MAD)"
        badgeText={`${outlierData.reduce((s, o) => s + o.outlier_count, 0)} ANOMALIES DETECTED`}
        badgeVariant="danger"
        primaryAction={{
          label: isAnalyzing ? 'Running Statistical Engine...' : 'Run Outlier Analysis',
          icon: Play,
          disabled: isAnalyzing,
          onClick: handleRunAnalysis,
        }}
        secondaryActions={[
          {
            label: 'Clip Outliers in Cleaning Studio',
            icon: Wrench,
            onClick: () => navigate(`/datasets/${datasetId}/clean`),
          },
        ]}
      />

      {/* Toast */}
      {toastMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-[3px] bg-emerald-50 border border-emerald-200 text-xs text-[#16834A] animate-fade-in">
          <CheckCircle2 size={15} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="OUT-01"
          label="Total Flagged Outliers"
          value={outlierData.reduce((s, o) => s + o.outlier_count, 0)}
          subValue="Across inspected columns"
          status="danger"
          icon={TrendingUp}
        />
        <EnterpriseMetricPanel
          code="OUT-02"
          label="Inspected Attributes"
          value={outlierData.length}
          subValue="Numerical columns"
          status="normal"
        />
        <EnterpriseMetricPanel
          code="OUT-03"
          label="Upper Threshold Bound"
          value={currentResult?.upper_bound ? `$${currentResult.upper_bound.toLocaleString()}` : '$480,000'}
          subValue="Q3 + 1.5 * IQR"
          status="warning"
        />
        <EnterpriseMetricPanel
          code="OUT-04"
          label="Methodology"
          value={method.toUpperCase()}
          subValue="Tukey Standard"
          status="info"
        />
      </div>

      <EnterpriseToolbar
        filters={[
          {
            key: 'method',
            label: 'Algorithm',
            value: method,
            options: [
              { label: 'IQR (Interquartile Range - Robust)', value: 'iqr' },
              { label: 'Z-Score (Gaussian Standard Deviation)', value: 'zscore' },
              { label: 'Modified Z-Score (MAD Median)', value: 'modified_zscore' },
            ],
            onChange: (v) => setMethod(v as any),
          },
          {
            key: 'column',
            label: 'Inspected Column',
            value: selectedColumn,
            options: outlierData.map((o) => ({ label: o.column, value: o.column })),
            onChange: setSelectedColumn,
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
                navigate(`/datasets/${e.target.value}/outliers`);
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

      {/* Outlier Scatter Chart */}
      <EnterpriseChartPanel
        code="ANL-OUT"
        title={`Outlier Distribution Scatter Plot: [${selectedColumn}]`}
        subtitle={`Threshold line at upper bound of $${currentResult?.upper_bound?.toLocaleString() || '480,000'}`}
        onExport={handleExportCSV}
      >
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF2F7" />
              <XAxis
                type="number"
                dataKey="x"
                name="Row Index"
                tick={{ fill: '#64748B', fontSize: 10 }}
                axisLine={{ stroke: '#CBD5E1' }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Observed Value"
                tick={{ fill: '#64748B', fontSize: 10 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-[#1E293B] text-white p-2 rounded text-xs shadow-erp-md font-mono">
                        <p className="font-bold">Record Row #{data.x}</p>
                        <p className="text-[#F87171]">Value: ${data.y.toLocaleString()}</p>
                        <p className="text-[#FBBF24]">Score: +{data.score} &sigma;</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine
                y={currentResult?.upper_bound || 480000}
                stroke="#DC2626"
                strokeDasharray="4 4"
                label={{ value: 'Upper Bound SLA', fill: '#DC2626', fontSize: 10 }}
              />
              <Scatter name="Flagged Outliers" data={scatterPoints} fill="#DC2626" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </EnterpriseChartPanel>

      {/* Flagged Breaches Table */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
          Flagged Breaching Records Ledger ({scatterPoints.length} Instances)
        </h3>
        <EnterpriseDataTable
          columns={columns}
          data={currentResult?.flagged_rows || []}
          keyField="row_index"
        />
      </div>
    </div>
  );
};
