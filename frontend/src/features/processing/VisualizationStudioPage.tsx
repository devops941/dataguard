import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PieChart,
  BarChart,
  LineChart as LineChartIcon,
  TrendingUp,
  Sliders,
  Download,
  Database,
  ArrowRight,
  Maximize2,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart as RechartsBarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

export const VisualizationStudioPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [chartType, setChartType] = useState<'bar' | 'line' | 'area'>('bar');
  const [selectedX, setSelectedX] = useState('fiscal_period');
  const [selectedY, setSelectedY] = useState('credit_balance');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const datasetMetrics: Record<string, { x: string; y: number }[]> = {
    'fiscal_period_credit_balance': [
      { x: '2026-Q1', y: 1420000 },
      { x: '2026-Q2', y: 1890000 },
      { x: '2026-Q3', y: 2310000 },
      { x: '2026-Q4 (Est)', y: 2840000 },
    ],
    'fiscal_period_transaction_volume': [
      { x: '2026-Q1', y: 34000 },
      { x: '2026-Q2', y: 42000 },
      { x: '2026-Q3', y: 58000 },
      { x: '2026-Q4 (Est)', y: 69000 },
    ],
    'fiscal_period_anomaly_rate': [
      { x: '2026-Q1', y: 1.4 },
      { x: '2026-Q2', y: 0.9 },
      { x: '2026-Q3', y: 0.6 },
      { x: '2026-Q4 (Est)', y: 0.3 },
    ],
    'risk_tier_credit_balance': [
      { x: 'Tier-1 (Prime)', y: 3820000 },
      { x: 'Tier-2 (Moderate)', y: 2150000 },
      { x: 'Tier-3 (High)', y: 840000 },
      { x: 'Watchlist', y: 120000 },
    ],
    'risk_tier_transaction_volume': [
      { x: 'Tier-1 (Prime)', y: 89000 },
      { x: 'Tier-2 (Moderate)', y: 45000 },
      { x: 'Tier-3 (High)', y: 12000 },
      { x: 'Watchlist', y: 2400 },
    ],
    'risk_tier_anomaly_rate': [
      { x: 'Tier-1 (Prime)', y: 0.1 },
      { x: 'Tier-2 (Moderate)', y: 0.4 },
      { x: 'Tier-3 (High)', y: 2.8 },
      { x: 'Watchlist', y: 8.5 },
    ],
  };

  const chartKey = `${selectedX}_${selectedY}`;
  const chartData = datasetMetrics[chartKey] || datasetMetrics['fiscal_period_credit_balance'];

  const handleDownloadChart = () => {
    // Generate SVG string export
    const svgElement = document.querySelector('.recharts-wrapper svg');
    if (svgElement) {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgElement);
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `DataGuard_BI_Chart_${selectedX}_vs_${selectedY}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
    setToastMessage('Exported vector SVG chart artifact.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const yLabel =
    selectedY === 'credit_balance'
      ? 'Credit Balance Sum ($)'
      : selectedY === 'transaction_volume'
      ? 'Transaction Volume'
      : 'Anomaly Defect Rate (%)';

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Enterprise Visualization Studio: ${activeDataset?.name}`}
        description="Interactive Multi-Dimensional Data Exploration, Aggregation Histograms, and Trend Curves"
        badgeText="BI WORKSPACE"
        badgeVariant="teal"
        primaryAction={{
          label: 'Export Graphic Artifact',
          icon: Download,
          onClick: handleDownloadChart,
        }}
      />

      {/* Toast */}
      {toastMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-[3px] bg-emerald-50 border border-emerald-200 text-xs text-[#16834A] animate-fade-in">
          <CheckCircle2 size={15} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Control Configuration Bar */}
      <div className="erp-card p-3 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[#64748B] uppercase tracking-wider text-[11px]">Chart Type:</span>
              <div className="flex border border-[#CBD5E1] rounded-[3px] overflow-hidden">
                <button
                  onClick={() => setChartType('bar')}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                    chartType === 'bar' ? 'bg-[#174A7E] text-white' : 'bg-white text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Bar Chart
                </button>
                <button
                  onClick={() => setChartType('line')}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors border-l border-[#CBD5E1] ${
                    chartType === 'line' ? 'bg-[#174A7E] text-white' : 'bg-white text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Line Chart
                </button>
                <button
                  onClick={() => setChartType('area')}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors border-l border-[#CBD5E1] ${
                    chartType === 'area' ? 'bg-[#174A7E] text-white' : 'bg-white text-[#475569] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Area Trend
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[#64748B] uppercase tracking-wider text-[11px]">Dimension (X):</span>
              <select
                value={selectedX}
                onChange={(e) => setSelectedX(e.target.value)}
                className="erp-select text-xs py-1"
              >
                <option value="fiscal_period">Fiscal Period (Quarter)</option>
                <option value="risk_tier">Risk Classification Tier</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[#64748B] uppercase tracking-wider text-[11px]">Measure (Y):</span>
              <select
                value={selectedY}
                onChange={(e) => setSelectedY(e.target.value)}
                className="erp-select text-xs py-1"
              >
                <option value="credit_balance">Credit Balance Sum ($)</option>
                <option value="transaction_volume">Transaction Volume</option>
                <option value="anomaly_rate">Anomaly Defect Rate (%)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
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
        </div>
      </div>

      {/* Main Chart Panel */}
      <EnterpriseChartPanel
        code="VIZ-01"
        title={`Aggregated Visual Analysis: [${yLabel}] by [${selectedX.replace('_', ' ').toUpperCase()}]`}
        subtitle="Dynamic SVG render powered by Enterprise Analytics Pipeline"
        onExport={handleDownloadChart}
      >
        <div style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <RechartsBarChart data={chartData} margin={{ top: 15, right: 30, left: 20, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF2F7" vertical={false} />
                <XAxis dataKey="x" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={{ stroke: '#CBD5E1' }} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickFormatter={(val) =>
                    selectedY === 'credit_balance'
                      ? `$${(val / 1000000).toFixed(1)}M`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : val.toLocaleString()
                  }
                />
                <Tooltip
                  formatter={(val: any) => [
                    selectedY === 'credit_balance'
                      ? `$${Number(val).toLocaleString()}`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : Number(val).toLocaleString(),
                    yLabel,
                  ]}
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', color: '#fff', fontSize: '11px', borderRadius: '4px' }}
                />
                <Legend />
                <Bar name="Aggregated Metric" dataKey="y" fill="#174A7E" radius={[3, 3, 0, 0]} />
              </RechartsBarChart>
            ) : chartType === 'line' ? (
              <RechartsLineChart data={chartData} margin={{ top: 15, right: 30, left: 20, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF2F7" vertical={false} />
                <XAxis dataKey="x" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={{ stroke: '#CBD5E1' }} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickFormatter={(val) =>
                    selectedY === 'credit_balance'
                      ? `$${(val / 1000000).toFixed(1)}M`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : val.toLocaleString()
                  }
                />
                <Tooltip
                  formatter={(val: any) => [
                    selectedY === 'credit_balance'
                      ? `$${Number(val).toLocaleString()}`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : Number(val).toLocaleString(),
                    yLabel,
                  ]}
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', color: '#fff', fontSize: '11px', borderRadius: '4px' }}
                />
                <Legend />
                <Line
                  name="Trend Metric"
                  type="monotone"
                  dataKey="y"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ fill: '#0F766E', r: 4 }}
                />
              </RechartsLineChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 15, right: 30, left: 20, bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDF2F7" vertical={false} />
                <XAxis dataKey="x" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={{ stroke: '#CBD5E1' }} />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickFormatter={(val) =>
                    selectedY === 'credit_balance'
                      ? `$${(val / 1000000).toFixed(1)}M`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : val.toLocaleString()
                  }
                />
                <Tooltip
                  formatter={(val: any) => [
                    selectedY === 'credit_balance'
                      ? `$${Number(val).toLocaleString()}`
                      : selectedY === 'anomaly_rate'
                      ? `${val}%`
                      : Number(val).toLocaleString(),
                    yLabel,
                  ]}
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', color: '#fff', fontSize: '11px', borderRadius: '4px' }}
                />
                <Legend />
                <Area
                  name="Distribution Volume"
                  type="monotone"
                  dataKey="y"
                  stroke="#174A7E"
                  fill="#E1EDF8"
                  strokeWidth={2}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </EnterpriseChartPanel>
    </div>
  );
};
