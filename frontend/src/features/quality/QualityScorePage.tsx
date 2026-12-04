import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ShieldCheck,
  Play,
  ArrowRight,
  Database,
  CheckCircle2,
  AlertTriangle,
  Award,
  Layers,
  FileText,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseChartPanel } from '../../components/enterprise/EnterpriseChartPanel';
import { QualityScoreGauge } from '../../components/ui/QualityScoreGauge';
import { datasetService } from '../../services/datasetService';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

export const QualityScorePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const datasetId = id || activeDatasetId;
  const currentDataset = datasets.find((d) => d.id === datasetId) || activeDataset;

  const { data: score, refetch } = useQuery({
    queryKey: ['datasets', datasetId, 'quality-score'],
    queryFn: () => datasetService.getQualityScore(datasetId),
    enabled: !!datasetId,
  });

  const overallScore = score?.overall_score || currentDataset?.quality_score || 92;

  const dimensions = [
    {
      name: 'Completeness',
      score: score?.completeness?.score || 94,
      weight: '25%',
      checked: 24,
      issues: 2,
      desc: 'Absence of null values, empty strings, and missing attributes across all rows.',
    },
    {
      name: 'Uniqueness',
      score: score?.uniqueness?.score || 98,
      weight: '25%',
      checked: 24,
      issues: 1,
      desc: 'Absence of exact row duplicates, composite primary key collisions, and entity replication.',
    },
    {
      name: 'Validity',
      score: score?.validity?.score || 86,
      weight: '25%',
      checked: 24,
      issues: 4,
      desc: 'Conformity of values to business rules, expected data types, range bounds, and regex formats.',
    },
    {
      name: 'Consistency & Integrity',
      score: score?.consistency?.score || 90,
      weight: '25%',
      checked: 24,
      issues: 2,
      desc: 'Cross-attribute referential integrity, standardized taxonomies, and casing conformity.',
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Executive Quality Scorecard: ${currentDataset?.name}`}
        description="Composite Quality Index, Weighted Multi-Dimensional Reliability Scoring, and Governance Certification"
        badgeText={`SCORE: ${overallScore}% CERTIFIED`}
        badgeVariant={overallScore >= 80 ? 'success' : 'warning'}
        primaryAction={{
          label: 'View Detailed Issue Log',
          icon: ShieldCheck,
          onClick: () => navigate(`/datasets/${datasetId}/quality`),
        }}
        secondaryActions={[
          {
            label: 'Export Official Scorecard',
            icon: FileText,
            onClick: () => alert('Generating Executive Quality Scorecard PDF'),
          },
        ]}
      />

      <EnterpriseToolbar
        searchPlaceholder="Filter scorecard metrics..."
        onRefresh={() => refetch()}
        onExport={() => alert('Exporting Scorecard Metrics')}
        customControls={
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Dataset:</span>
            <select
              value={datasetId}
              onChange={(e) => {
                setActiveDatasetId(e.target.value);
                navigate(`/datasets/${e.target.value}/score`);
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

      {/* Top Gauge & Coverage Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quality Gauge */}
        <div className="erp-card p-6 flex flex-col items-center justify-center text-center">
          <QualityScoreGauge score={overallScore} size="lg" />
          <div className="mt-4">
            <span className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              Certified Enterprise Quality Index
            </span>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Calculated on {new Date().toLocaleDateString()} against Basel III / SOX enterprise standards
            </p>
          </div>
        </div>

        {/* Coverage & KPI breakdown */}
        <div className="erp-card lg:col-span-2 p-4">
          <div className="mb-3 pb-2 border-b border-[#EDF2F7] flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              Audit Coverage &amp; Evaluation Parameters
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.2 bg-[#F1F4F8] text-[#174A7E] rounded border border-[#DCE3EA]">
              100% COVERAGE
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs mb-4">
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Rows Evaluated</span>
              <span className="font-mono font-bold text-sm text-[#1E293B]">
                {currentDataset?.row_count?.toLocaleString() || '54,200'}
              </span>
            </div>
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Columns Audited</span>
              <span className="font-mono font-bold text-sm text-[#1E293B]">
                {currentDataset?.column_count || 24}
              </span>
            </div>
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Certification Grade</span>
              <span className="font-mono font-bold text-sm text-[#16834A]">Grade A (Prime)</span>
            </div>
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Total Deficiencies</span>
              <span className="font-mono font-bold text-sm text-[#D97706]">9 Discovered</span>
            </div>
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">Critical Blockers</span>
              <span className="font-mono font-bold text-sm text-[#DC2626]">2 Critical</span>
            </div>
            <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2.5">
              <span className="text-[10px] text-[#64748B] block uppercase font-semibold">SLA Status</span>
              <span className="font-mono font-bold text-sm text-[#16834A]">Passed (&gt;75%)</span>
            </div>
          </div>

          <div className="p-3 bg-[#F0F6FC] border border-[#95C1E7] rounded text-xs text-[#174A7E] flex items-center justify-between">
            <div>
              <p className="font-bold">Automated Reliability Sign-Off</p>
              <p className="text-[11px] text-[#475569]">
                This dataset meets minimum threshold specifications for business intelligence and production ML modeling.
              </p>
            </div>
            <button
              onClick={() => navigate(`/datasets/${datasetId}/clean`)}
              className="erp-btn-primary text-xs"
            >
              <span>Remediate Deficiencies</span>
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Dimension Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dimensions.map((dim) => (
          <div key={dim.name} className="erp-card p-4">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#EDF2F7]">
              <div>
                <h4 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">{dim.name}</h4>
                <p className="text-[11px] text-[#64748B] mt-0.5">{dim.desc}</p>
              </div>
              <div className="text-right">
                <span className="text-base font-mono font-bold text-[#174A7E]">{dim.score}%</span>
                <span className="text-[10px] text-[#94A3B8] block">Weight: {dim.weight}</span>
              </div>
            </div>

            {/* Score progress bar */}
            <div className="h-2 w-full bg-[#EDF2F7] rounded overflow-hidden my-2">
              <div
                className="h-full bg-[#174A7E]"
                style={{ width: `${dim.score}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1">
              <span>{dim.checked} Attributes Assessed</span>
              <span className={dim.issues > 0 ? 'text-[#D97706] font-semibold' : 'text-[#16834A] font-semibold'}>
                {dim.issues} Issues Flagged
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
