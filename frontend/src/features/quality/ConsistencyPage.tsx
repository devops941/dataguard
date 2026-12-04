import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCheck,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  Sparkles,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface ConsistencyCheckItem {
  id: string;
  check_name: string;
  attributes: string;
  consistency_rule: string;
  anomaly_count: number;
  anomaly_rate: number;
  severity: 'critical' | 'warning' | 'info';
  sample_inconsistency: string;
}

export const ConsistencyPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<ConsistencyCheckItem | null>(null);
  const [normalizedChecks, setNormalizedChecks] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const initialConsistency: ConsistencyCheckItem[] = [
    {
      id: 'con-1',
      check_name: 'Zipcode vs State Cross-Validation',
      attributes: 'postal_code, state_province_code',
      consistency_rule: 'Postal zip code prefix must align with United States Postal Service state assignment.',
      anomaly_count: 38,
      anomaly_rate: 0.07,
      severity: 'warning',
      sample_inconsistency: 'Zipcode 90210 matched to state "NY" instead of "CA"',
    },
    {
      id: 'con-2',
      check_name: 'ISO Casing Standardization',
      attributes: 'country_code_iso2',
      consistency_rule: 'All 2-character country codes must be uppercase string tokens ("US", "GB").',
      anomaly_count: 114,
      anomaly_rate: 0.21,
      severity: 'info',
      sample_inconsistency: 'Found lowercase "us", "uk", "de" in historical staging feeds',
    },
    {
      id: 'con-3',
      check_name: 'Credit Balance vs Risk Tier Constraint',
      attributes: 'credit_limit_usd, risk_classification_tier',
      consistency_rule: 'Accounts categorized as "Watchlist" must have credit limits below $10,000.',
      anomaly_count: 12,
      anomaly_rate: 0.02,
      severity: 'critical',
      sample_inconsistency: 'Customer #10892 on Watchlist retains $150,000 credit authorization',
    },
    {
      id: 'con-4',
      check_name: 'Creation Date vs Modification Timestamp',
      attributes: 'created_at, updated_at',
      consistency_rule: 'Updated timestamp must be chronologically greater than or equal to creation date.',
      anomaly_count: 0,
      anomaly_rate: 0.0,
      severity: 'info',
      sample_inconsistency: 'None detected (100% chronologically valid)',
    },
  ];

  const filtered = initialConsistency.filter((c) =>
    searchTerm ? c.check_name.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  const activeAnomalyCount = initialConsistency
    .filter((c) => !normalizedChecks[c.id])
    .reduce((s, c) => s + c.anomaly_count, 0);

  const handleApplyNormalization = () => {
    if (!selectedItem) return;
    setNormalizedChecks((prev) => ({ ...prev, [selectedItem.id]: true }));
    setToastMessage(
      `Normalized ${selectedItem.anomaly_count} inconsistencies for '${selectedItem.check_name}'.`
    );
    setSelectedItem(null);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleExportCSV = () => {
    const headers = ['Rule ID', 'Check Name', 'Attributes', 'Rule Specification', 'Severity', 'Anomaly Count', 'Rate', 'Diagnostic Sample', 'Status'];
    const rows = filtered.map((c) => [
      c.id,
      `"${c.check_name}"`,
      `"${c.attributes}"`,
      `"${c.consistency_rule.replace(/"/g, '""')}"`,
      `"${c.severity.toUpperCase()}"`,
      normalizedChecks[c.id] ? 0 : c.anomaly_count,
      normalizedChecks[c.id] ? '0.00%' : `${c.anomaly_rate.toFixed(2)}%`,
      `"${c.sample_inconsistency.replace(/"/g, '""')}"`,
      normalizedChecks[c.id] ? 'NORMALIZED' : 'PENDING',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Consistency_Audit_${activeDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<ConsistencyCheckItem>[] = [
    {
      key: 'check_name',
      header: 'Cross-Attribute Consistency Check',
      render: (_, row) => (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs text-[#174A7E] leading-tight">{row.check_name}</span>
            {normalizedChecks[row.id] && (
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-[#16834A] border border-emerald-200">
                NORMALIZED
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] text-[#64748B]">Cols: {row.attributes}</span>
        </div>
      ),
    },
    {
      key: 'consistency_rule',
      header: 'Integrity Contract Specification',
      render: (val) => <p className="text-xs text-[#334155] max-w-sm">{val}</p>,
    },
    {
      key: 'severity',
      header: 'Severity',
      align: 'center',
      render: (val, row) => (
        <EnterpriseStatusBadge
          status={normalizedChecks[row.id] ? 'success' : val}
          label={normalizedChecks[row.id] ? 'COMPLIANT' : undefined}
          size="sm"
        />
      ),
    },
    {
      key: 'anomaly_count',
      header: 'Inconsistent Records',
      align: 'right',
      render: (val, row) => {
        const count = normalizedChecks[row.id] ? 0 : val;
        return (
          <span
            className={
              count > 0
                ? 'font-mono text-xs font-bold text-[#DC2626] tabular-nums'
                : 'font-mono text-xs text-[#16834A] tabular-nums'
            }
          >
            {count.toLocaleString()} ({normalizedChecks[row.id] ? '0.00%' : `${row.anomaly_rate.toFixed(2)}%`})
          </span>
        );
      },
    },
    {
      key: 'sample_inconsistency',
      header: 'Violation Diagnostic Trace',
      render: (val, row) => (
        <p className={`text-xs max-w-xs truncate font-mono text-[11px] ${normalizedChecks[row.id] ? 'text-[#16834A]' : 'text-[#475569]'}`}>
          {normalizedChecks[row.id] ? 'Re-validated: 100% compliant' : val}
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Consistency & Referential Integrity Audit: ${activeDataset?.name}`}
        description="Cross-Attribute Validation Rules, Casing Harmonization, and Logical Constraint Analysis"
        badgeText={activeAnomalyCount === 0 ? '100% CONSISTENT' : '90% CONSISTENCY INDEX'}
        badgeVariant={activeAnomalyCount === 0 ? 'teal' : 'warning'}
        primaryAction={{
          label: 'Normalize in Cleaning Studio',
          icon: Wrench,
          onClick: () => navigate(`/datasets/${activeDatasetId}/clean`),
        }}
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
          code="CNS-01"
          label="Consistency Score"
          value={activeAnomalyCount === 0 ? '100%' : '90.2%'}
          subValue={activeAnomalyCount === 0 ? 'Grade A+' : 'Grade A-'}
          status="success"
          icon={CheckCheck}
        />
        <EnterpriseMetricPanel
          code="CNS-02"
          label="Logical Anomalies"
          value={activeAnomalyCount}
          subValue={activeAnomalyCount === 0 ? 'Zero Violations' : 'Breached rows'}
          status={activeAnomalyCount === 0 ? 'success' : 'danger'}
        />
        <EnterpriseMetricPanel
          code="CNS-03"
          label="Critical Conflicts"
          value={normalizedChecks['con-3'] ? '0' : '12'}
          subValue={normalizedChecks['con-3'] ? 'All Compliant' : 'Credit policy breaches'}
          status={normalizedChecks['con-3'] ? 'success' : 'danger'}
        />
        <EnterpriseMetricPanel
          code="CNS-04"
          label="Casing Inconsistencies"
          value={normalizedChecks['con-2'] ? '0' : '114'}
          subValue="Auto-fixable"
          status="normal"
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter integrity checks..."
        onRefresh={() => setNormalizedChecks({})}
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
        data={filtered}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end">
            {normalizedChecks[row.id] || row.anomaly_count === 0 ? (
              <span className="text-[11px] font-mono text-[#16834A] font-semibold px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                Valid ✓
              </span>
            ) : (
              <button
                onClick={() => setSelectedItem(row)}
                className="erp-btn-primary text-[11px] h-6 px-2.5"
                title="Normalize Inconsistencies"
              >
                Normalize
              </button>
            )}
          </div>
        )}
      />

      {/* Normalization Modal */}
      {selectedItem && (
        <EnterpriseModal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title={`Normalize: ${selectedItem.check_name}`}
          subtitle={`Affected Attributes: ${selectedItem.attributes} • Violations: ${selectedItem.anomaly_count} rows`}
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#F8FAFC] border border-[#DCE3EA] rounded">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Violation Diagnostic
              </span>
              <p className="font-mono text-[#1E293B] font-semibold">{selectedItem.sample_inconsistency}</p>
              <div className="mt-2 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">Integrity Specification:</span>
                <span className="text-[#334155]">{selectedItem.consistency_rule}</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-800">
              <span className="font-bold block mb-1">Automated Normalization Protocol:</span>
              <p className="text-[11px]">
                Applies deterministic mapping to harmonize casing, correct postal/state assignment, and clamp Watchlist credit lines.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EDF2F7]">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="erp-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyNormalization}
                className="erp-btn-primary flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Execute Normalization</span>
              </button>
            </div>
          </div>
        </EnterpriseModal>
      )}
    </div>
  );
};
