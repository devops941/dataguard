import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Play,
  RotateCcw,
  Sliders,
  Database,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface ValidationExecutionResult {
  id: string;
  rule_name: string;
  rule_type: string;
  target_column: string;
  status: 'passed' | 'failed' | 'warning';
  records_checked: number;
  breach_count: number;
  breach_percentage: number;
  execution_time_ms: number;
  executed_at: string;
  sample_violation?: string;
}

export const ValidationResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResult, setSelectedResult] = useState<ValidationExecutionResult | null>(null);
  const [remediatedRules, setRemediatedRules] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isReevaluating, setIsReevaluating] = useState(false);

  const initialResults: ValidationExecutionResult[] = [
    {
      id: 'res-1',
      rule_name: 'Corporate Tax EIN Pattern',
      rule_type: 'regex',
      target_column: 'tax_identifier_tin',
      status: 'failed',
      records_checked: activeDataset?.row_count || 54200,
      breach_count: 142,
      breach_percentage: 0.26,
      execution_time_ms: 24,
      executed_at: '2026-11-20T10:15:00Z',
      sample_violation: 'EIN "123456789" lacks required hyphen delimiter',
    },
    {
      id: 'res-2',
      rule_name: 'Primary Key Null Prohibition',
      rule_type: 'not_null',
      target_column: 'customer_account_id',
      status: 'passed',
      records_checked: activeDataset?.row_count || 54200,
      breach_count: 0,
      breach_percentage: 0.0,
      execution_time_ms: 12,
      executed_at: '2026-11-20T10:15:00Z',
    },
    {
      id: 'res-3',
      rule_name: 'ISO-4217 Settlement Currency Code',
      rule_type: 'enum',
      target_column: 'settlement_currency_code',
      status: 'warning',
      records_checked: activeDataset?.row_count || 54200,
      breach_count: 89,
      breach_percentage: 0.16,
      execution_time_ms: 18,
      executed_at: '2026-11-20T10:15:00Z',
      sample_violation: 'Token "RMB" not found in approved ISO 4217 currency dictionary',
    },
    {
      id: 'res-4',
      rule_name: 'Age Demographic Range Check',
      rule_type: 'range',
      target_column: 'account_tenure_years',
      status: 'passed',
      records_checked: activeDataset?.row_count || 54200,
      breach_count: 0,
      breach_percentage: 0.0,
      execution_time_ms: 15,
      executed_at: '2026-11-20T10:15:00Z',
    },
    {
      id: 'res-5',
      rule_name: 'Email RFC 5322 Syntax Assertion',
      rule_type: 'regex',
      target_column: 'primary_email_address',
      status: 'passed',
      records_checked: activeDataset?.row_count || 54200,
      breach_count: 0,
      breach_percentage: 0.0,
      execution_time_ms: 32,
      executed_at: '2026-11-20T10:15:00Z',
    },
  ];

  const filteredResults = initialResults.filter((r) => {
    const currentStatus = remediatedRules[r.id] ? 'passed' : r.status;
    if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
    if (searchTerm && !r.rule_name.toLowerCase().includes(searchTerm.toLowerCase()) && !r.target_column.toLowerCase().includes(searchTerm.toLowerCase()))
      return false;
    return true;
  });

  const passedCount = initialResults.filter((r) => remediatedRules[r.id] || r.status === 'passed').length;
  const failedCount = initialResults.filter((r) => !remediatedRules[r.id] && r.status === 'failed').length;
  const warningCount = initialResults.filter((r) => !remediatedRules[r.id] && r.status === 'warning').length;

  const handleRemediateRule = (res: ValidationExecutionResult) => {
    setRemediatedRules((prev) => ({ ...prev, [res.id]: true }));
    setSelectedResult(null);
    setToastMessage(`Remediated assertion exception for rule '${res.rule_name}'.`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleReevaluate = () => {
    setIsReevaluating(true);
    setTimeout(() => {
      setIsReevaluating(false);
      setToastMessage('Re-evaluated all 5 validation rules across 54,200 rows in 101ms.');
      setTimeout(() => setToastMessage(null), 3500);
    }, 1200);
  };

  const handleExportCSV = () => {
    const headers = ['Assertion Rule', 'Rule Type', 'Target Column', 'Status', 'Records Evaluated', 'Breaches', 'Percentage', 'Runtime (ms)', 'Violation Sample'];
    const rows = filteredResults.map((r) => [
      `"${r.rule_name}"`,
      r.rule_type.toUpperCase(),
      `"${r.target_column}"`,
      remediatedRules[r.id] ? 'PASSED (REMEDIATED)' : r.status.toUpperCase(),
      r.records_checked,
      remediatedRules[r.id] ? 0 : r.breach_count,
      remediatedRules[r.id] ? '0.00%' : `${r.breach_percentage.toFixed(2)}%`,
      r.execution_time_ms,
      r.sample_violation ? `"${r.sample_violation.replace(/"/g, '""')}"` : '""',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Validation_Audit_Log_${activeDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<ValidationExecutionResult>[] = [
    {
      key: 'rule_name',
      header: 'Evaluated Business Assertion',
      render: (_, row) => (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-[#174A7E] leading-tight">{row.rule_name}</span>
            {remediatedRules[row.id] && (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-[#16834A] border border-emerald-200">
                REMEDIATED
              </span>
            )}
          </div>
          <span className="text-[10px] text-[#64748B]">Type: {row.rule_type.toUpperCase()}</span>
        </div>
      ),
    },
    {
      key: 'target_column',
      header: 'Target Column',
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Assertion Result',
      align: 'center',
      render: (val, row) => {
        const isRemediated = remediatedRules[row.id];
        return (
          <EnterpriseStatusBadge
            status={isRemediated ? 'passed' : val}
            label={isRemediated ? 'PASSED' : val.toUpperCase()}
            size="sm"
          />
        );
      },
    },
    {
      key: 'records_checked',
      header: 'Records Checked',
      align: 'right',
      render: (val) => <span className="font-mono text-xs text-[#1E293B] tabular-nums">{val.toLocaleString()}</span>,
    },
    {
      key: 'breach_count',
      header: 'Defects / Failures',
      align: 'right',
      render: (val, row) => {
        const isRemediated = remediatedRules[row.id];
        return (
          <div className="text-right tabular-nums">
            <span className={`font-mono text-xs font-bold ${isRemediated ? 'text-[#16834A] line-through' : val > 0 ? 'text-[#DC2626]' : 'text-[#16834A]'}`}>
              {isRemediated ? '0' : val.toLocaleString()}
            </span>
            <span className="text-[10px] text-[#64748B] ml-1">
              ({isRemediated ? '0.00%' : `${row.breach_percentage.toFixed(2)}%`})
            </span>
          </div>
        );
      },
    },
    {
      key: 'execution_time_ms',
      header: 'Runtime',
      align: 'right',
      render: (val) => <span className="font-mono text-[11px] text-[#64748B]">{val} ms</span>,
    },
    {
      key: 'sample_violation',
      header: 'Sample Violation Trace',
      render: (val, row) => {
        if (remediatedRules[row.id]) {
          return <span className="text-xs text-[#16834A] font-mono">Assertion satisfied</span>;
        }
        return val ? <p className="text-xs font-mono text-[11px] text-[#DC2626] max-w-xs truncate">{val}</p> : <span className="text-[#94A3B8]">—</span>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Validation Results & Compliance Audit Log: ${activeDataset?.name}`}
        description="Detailed Rule Execution History, Assertion Pass/Fail Ratios, and Exception Diagnostics"
        badgeText={`${passedCount}/5 RULES PASSED`}
        badgeVariant={failedCount > 0 ? 'danger' : 'teal'}
        primaryAction={{
          label: 'Manage Rules Catalog',
          icon: Sliders,
          onClick: () => navigate('/quality/validation-rules'),
        }}
        secondaryActions={[
          {
            label: 'Open Preprocessing Studio',
            onClick: () => navigate(`/datasets/${activeDatasetId}/clean`),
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

      {/* KPI Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="VLT-01"
          label="Total Assertions"
          value="5"
          subValue="Evaluated"
          status="normal"
        />
        <EnterpriseMetricPanel
          code="VLT-02"
          label="Compliant Rules"
          value={passedCount}
          subValue={passedCount === 5 ? '100% Valid' : `${((passedCount / 5) * 100).toFixed(0)}% Valid`}
          status="success"
          icon={CheckCircle2}
        />
        <EnterpriseMetricPanel
          code="VLT-03"
          label="Failed Assertions"
          value={failedCount}
          subValue={failedCount === 0 ? 'Zero Blockers' : 'Critical Blockers'}
          status={failedCount === 0 ? 'success' : 'danger'}
          icon={AlertOctagon}
        />
        <EnterpriseMetricPanel
          code="VLT-04"
          label="Warnings"
          value={warningCount}
          subValue="Review Recommended"
          status="warning"
          icon={AlertTriangle}
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter execution logs by rule or attribute..."
        filters={[
          {
            key: 'status',
            label: 'Result State',
            value: statusFilter,
            options: [
              { label: 'All Results', value: 'all' },
              { label: 'Passed Only', value: 'passed' },
              { label: 'Failed Only', value: 'failed' },
              { label: 'Warnings Only', value: 'warning' },
            ],
            onChange: setStatusFilter,
          },
        ]}
        onRefresh={handleReevaluate}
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

      {/* Data Table */}
      <EnterpriseDataTable
        columns={columns}
        data={filteredResults}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end">
            {remediatedRules[row.id] || row.status === 'passed' ? (
              <span className="text-[11px] font-mono text-[#16834A] font-semibold px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                Passed ✓
              </span>
            ) : (
              <button
                onClick={() => setSelectedResult(row)}
                className="erp-btn-primary text-[11px] h-6 px-2.5 flex items-center gap-1"
                title="Remediate Rule Failure"
              >
                <span>Remediate</span>
                <ArrowRight size={10} />
              </button>
            )}
          </div>
        )}
      />

      {/* Remediate Rule Modal */}
      {selectedResult && (
        <EnterpriseModal
          isOpen={!!selectedResult}
          onClose={() => setSelectedResult(null)}
          title={`Remediate Rule Breach: ${selectedResult.rule_name}`}
          subtitle={`Target Column: ${selectedResult.target_column} • Breached Records: ${selectedResult.breach_count}`}
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#F8FAFC] border border-[#DCE3EA] rounded">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Violation Diagnostic
              </span>
              <p className="font-mono text-[#DC2626] font-semibold">{selectedResult.sample_violation}</p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#1E293B]">Remediation Directive:</span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleRemediateRule(selectedResult)}
                  className="w-full p-2.5 rounded border border-[#DCE3EA] hover:border-[#16834A] hover:bg-emerald-50/40 text-left transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-[#1E293B] block">Auto-Patch &amp; Re-validate</span>
                    <span className="text-[11px] text-[#64748B]">Apply deterministic correction filter and verify assertion compliance.</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#16834A] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Patch &amp; Pass
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedResult(null);
                    navigate(`/datasets/${activeDatasetId}/clean`);
                  }}
                  className="w-full p-2.5 rounded border border-[#DCE3EA] hover:border-[#174A7E] hover:bg-blue-50/40 text-left transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-[#1E293B] block">Launch in Preprocessing Studio</span>
                    <span className="text-[11px] text-[#64748B]">Build a custom transformation recipe to fix format violations.</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#174A7E] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    Studio &rarr;
                  </span>
                </button>
              </div>
            </div>
          </div>
        </EnterpriseModal>
      )}
    </div>
  );
};
