import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  Wrench,
  CheckCircle2,
  TrendingDown,
  ArrowRight,
  Database,
  Filter,
  Check,
  Sparkles,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface MissingAttributeProfile {
  column_name: string;
  data_type: string;
  total_count: number;
  null_count: number;
  null_percentage: number;
  impact_level: 'critical' | 'high' | 'medium' | 'low';
  imputation_strategy: string;
}

export const MissingValuesPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<MissingAttributeProfile | null>(null);
  const [imputationMethod, setImputationMethod] = useState('median');
  const [constantValue, setConstantValue] = useState('');
  const [remediatedCols, setRemediatedCols] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const initialMissingData: MissingAttributeProfile[] = [
    {
      column_name: 'middle_initial',
      data_type: 'string',
      total_count: activeDataset?.row_count || 54200,
      null_count: 9980,
      null_percentage: 18.41,
      impact_level: 'medium',
      imputation_strategy: 'Constant fill with empty string ("")',
    },
    {
      column_name: 'secondary_contact_phone',
      data_type: 'string',
      total_count: activeDataset?.row_count || 54200,
      null_count: 6560,
      null_percentage: 12.10,
      impact_level: 'low',
      imputation_strategy: 'Leave null / Flag as unlisted contact',
    },
    {
      column_name: 'credit_limit_usd',
      data_type: 'float64',
      total_count: activeDataset?.row_count || 54200,
      null_count: 280,
      null_percentage: 0.52,
      impact_level: 'high',
      imputation_strategy: 'Impute via cohort median ($75,000.00)',
    },
    {
      column_name: 'settlement_currency_code',
      data_type: 'string (ISO)',
      total_count: activeDataset?.row_count || 54200,
      null_count: 89,
      null_percentage: 0.16,
      impact_level: 'critical',
      imputation_strategy: 'Impute via billing country domicile default ("USD")',
    },
    {
      column_name: 'warehouse_location_id',
      data_type: 'string (FK)',
      total_count: activeDataset?.row_count || 54200,
      null_count: 310,
      null_percentage: 0.57,
      impact_level: 'critical',
      imputation_strategy: 'Reject / Forward to quarantine staging partition',
    },
  ];

  const filtered = initialMissingData.filter((m) =>
    searchTerm ? m.column_name.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  const activeNullCount = initialMissingData
    .filter((m) => !remediatedCols[m.column_name])
    .reduce((s, m) => s + m.null_count, 0);

  const handleApplyImputation = () => {
    if (!selectedProfile) return;
    setRemediatedCols((prev) => ({ ...prev, [selectedProfile.column_name]: true }));
    setToastMessage(
      `Successfully imputed ${selectedProfile.null_count.toLocaleString()} nulls in '${selectedProfile.column_name}'.`
    );
    setSelectedProfile(null);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleExportCSV = () => {
    const headers = ['Attribute Name', 'Data Type', 'Total Rows', 'Missing Count', 'Missing Percentage', 'Business Impact', 'Strategy', 'Status'];
    const rows = filtered.map((m) => [
      `"${m.column_name}"`,
      `"${m.data_type}"`,
      m.total_count,
      remediatedCols[m.column_name] ? 0 : m.null_count,
      remediatedCols[m.column_name] ? '0.00%' : `${m.null_percentage.toFixed(2)}%`,
      `"${m.impact_level.toUpperCase()}"`,
      `"${m.imputation_strategy.replace(/"/g, '""')}"`,
      remediatedCols[m.column_name] ? 'IMPUTED' : 'PENDING',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Missingness_Matrix_${activeDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<MissingAttributeProfile>[] = [
    {
      key: 'column_name',
      header: 'Attribute Name',
      render: (val, row) => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
            {val}
          </span>
          {remediatedCols[row.column_name] && (
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-[#16834A] border border-emerald-200">
              IMPUTED
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'data_type',
      header: 'Data Type',
      render: (val) => <span className="font-mono text-[10px] text-[#475569]">{val}</span>,
    },
    {
      key: 'null_count',
      header: 'Missing Records',
      align: 'right',
      render: (val, row) => (
        <span
          className={`font-mono text-xs font-bold tabular-nums ${
            remediatedCols[row.column_name] ? 'text-[#16834A] line-through' : 'text-[#1E293B]'
          }`}
        >
          {remediatedCols[row.column_name] ? '0' : val.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'null_percentage',
      header: 'Missing %',
      align: 'right',
      render: (val, row) => {
        const currentPct = remediatedCols[row.column_name] ? 0 : val;
        return (
          <div className="flex items-center justify-end gap-2">
            <div className="w-16 h-1.5 bg-[#EDF2F7] rounded overflow-hidden">
              <div
                className={`h-full ${currentPct > 10 ? 'bg-[#DC2626]' : currentPct > 1 ? 'bg-[#D97706]' : 'bg-[#16834A]'}`}
                style={{ width: `${Math.min(100, currentPct * 3)}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold tabular-nums">{currentPct.toFixed(2)}%</span>
          </div>
        );
      },
    },
    {
      key: 'impact_level',
      header: 'Business Impact',
      align: 'center',
      render: (val, row) => (
        <EnterpriseStatusBadge
          status={remediatedCols[row.column_name] ? 'success' : val}
          label={remediatedCols[row.column_name] ? 'RESOLVED' : undefined}
          size="sm"
        />
      ),
    },
    {
      key: 'imputation_strategy',
      header: 'Recommended Remediation Imputation',
      render: (val) => <p className="text-xs text-[#334155]">{val}</p>,
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Missing Values Analysis & Completeness Matrix: ${activeDataset?.name}`}
        description="Attribute Null Counts, Sparsity Density, and Automated Imputation Strategies"
        badgeText={`${activeNullCount.toLocaleString()} MISSING CELLS`}
        badgeVariant={activeNullCount > 0 ? 'warning' : 'teal'}
        primaryAction={{
          label: 'Launch Cleaning & Imputation Studio',
          icon: Wrench,
          onClick: () => navigate(`/datasets/${activeDatasetId}/clean`),
        }}
      />

      {/* Success notification */}
      {toastMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-[3px] bg-emerald-50 border border-emerald-200 text-xs text-[#16834A] animate-fade-in">
          <CheckCircle2 size={15} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* KPI Section */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="MIS-01"
          label="Total Null Values"
          value={activeNullCount.toLocaleString()}
          subValue="Across 5 attributes"
          status={activeNullCount > 0 ? 'warning' : 'success'}
          icon={AlertOctagon}
        />
        <EnterpriseMetricPanel
          code="MIS-02"
          label="Overall Completeness"
          value={activeNullCount === 0 ? '100%' : '96.4%'}
          subValue="Populated cells"
          status="success"
          icon={CheckCircle2}
        />
        <EnterpriseMetricPanel
          code="MIS-03"
          label="Critical Nulls"
          value={remediatedCols['warehouse_location_id'] && remediatedCols['settlement_currency_code'] ? '0' : '399'}
          subValue="Mandatory FKs"
          status={remediatedCols['warehouse_location_id'] ? 'success' : 'danger'}
        />
        <EnterpriseMetricPanel
          code="MIS-04"
          label="Clean Attributes"
          value={`${(activeDataset?.column_count || 24) - initialMissingData.length + Object.keys(remediatedCols).length} of ${activeDataset?.column_count || 24}`}
          subValue="100% Populated"
          status="success"
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter missing attributes..."
        onRefresh={() => setRemediatedCols({})}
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
        keyField="column_name"
        actions={(row) => (
          <div className="flex items-center justify-end">
            {remediatedCols[row.column_name] ? (
              <span className="text-[11px] font-mono text-[#16834A] font-semibold px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                Imputed ✓
              </span>
            ) : (
              <button
                onClick={() => {
                  setSelectedProfile(row);
                  setImputationMethod(row.data_type.includes('float') || row.data_type.includes('int') ? 'median' : 'constant');
                  setConstantValue(row.data_type === 'string' ? '' : '0');
                }}
                className="erp-btn-primary text-[11px] h-6 px-2.5"
                title="Configure Imputation Strategy"
              >
                Impute
              </button>
            )}
          </div>
        )}
      />

      {/* Imputation Strategy Modal */}
      {selectedProfile && (
        <EnterpriseModal
          isOpen={!!selectedProfile}
          onClose={() => setSelectedProfile(null)}
          title={`Configure Imputation: ${selectedProfile.column_name}`}
          subtitle={`Missing Cells: ${selectedProfile.null_count.toLocaleString()} (${selectedProfile.null_percentage.toFixed(2)}%) • Type: ${selectedProfile.data_type}`}
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#F8FAFC] border border-[#DCE3EA] rounded">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Recommended Policy
              </span>
              <p className="text-[#174A7E] font-semibold">{selectedProfile.imputation_strategy}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="erp-label">Select Imputation Method *</label>
                <select
                  value={imputationMethod}
                  onChange={(e) => setImputationMethod(e.target.value)}
                  className="erp-select w-full"
                >
                  <option value="median">Cohort Median (Robust to outliers)</option>
                  <option value="mean">Statistical Population Mean</option>
                  <option value="mode">Domain Mode (Most frequent token)</option>
                  <option value="constant">Custom Constant Value</option>
                  <option value="forward_fill">Forward Fill (Chronological)</option>
                  <option value="quarantine">Quarantine &amp; Drop Missing Rows</option>
                </select>
              </div>

              {imputationMethod === 'constant' && (
                <div>
                  <label className="erp-label">Constant Replacement Value *</label>
                  <input
                    type="text"
                    value={constantValue}
                    onChange={(e) => setConstantValue(e.target.value)}
                    placeholder='e.g. "Unknown" or 0'
                    className="erp-input w-full"
                  />
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EDF2F7]">
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="erp-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyImputation}
                className="erp-btn-primary flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Apply Imputation Patch</span>
              </button>
            </div>
          </div>
        </EnterpriseModal>
      )}
    </div>
  );
};
