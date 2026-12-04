import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  GitCompare,
  ArrowRight,
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Minus,
  Plus,
  Download,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { Dataset } from '../../types';

interface SchemaDiffItem {
  column: string;
  type_a: string;
  type_b: string;
  status: 'Identical' | 'Added' | 'Removed' | 'Type Mismatch';
}

export const ComparisonPage: React.FC = () => {
  const { datasets } = useActiveDataset();

  const [datasetAId, setDatasetAId] = useState<string>(datasets[0]?.id || 'ds-erp-101');
  const [datasetBId, setDatasetBId] = useState<string>(datasets[1]?.id || datasets[0]?.id || 'ds-erp-102');
  const [searchTerm, setSearchTerm] = useState('');

  const datasetA = datasets.find((d) => d.id === datasetAId) || datasets[0];
  const datasetB = datasets.find((d) => d.id === datasetBId) || datasets[1] || datasets[0];

  const colCountA = datasetA?.column_count ?? 24;
  const colCountB = datasetB?.column_count ?? 36;
  const rowCountA = datasetA?.row_count ?? 54200;
  const rowCountB = datasetB?.row_count ?? 184500;
  const scoreA = datasetA?.quality_score ?? 92;
  const scoreB = datasetB?.quality_score ?? 87;

  const scoreDelta = scoreB - scoreA;
  const rowDelta = rowCountB - rowCountA;
  const colDelta = colCountB - colCountA;

  const mockSchemaDiff: SchemaDiffItem[] = [
    { column: 'customer_account_id', type_a: 'int64', type_b: 'int64', status: 'Identical' },
    { column: 'corporate_legal_name', type_a: 'string', type_b: 'string', status: 'Identical' },
    { column: 'credit_limit_usd', type_a: 'float64', type_b: 'float64', status: 'Identical' },
    { column: 'settlement_currency_code', type_a: 'string', type_b: 'string', status: 'Identical' },
    { column: 'tax_identifier_tin', type_a: 'string', type_b: 'string', status: 'Identical' },
    { column: 'telemetry_tracking_uuid', type_a: '—', type_b: 'string (UUID)', status: 'Added' },
    { column: 'legacy_fax_contact', type_a: 'string', type_b: '—', status: 'Removed' },
  ];

  const filtered = mockSchemaDiff.filter((d) =>
    searchTerm ? d.column.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  const handleExportCSV = () => {
    const headers = ['Attribute Name', `Baseline (${datasetA?.name}) Type`, `Target (${datasetB?.name}) Type`, 'Schema Evolution Status'];
    const rows = filtered.map((d) => [
      `"${d.column}"`,
      `"${d.type_a}"`,
      `"${d.type_b}"`,
      d.status.toUpperCase(),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.href = encodedUri;
    link.download = `DataGuard_Schema_Comparison_${datasetA?.name || 'A'}_vs_${datasetB?.name || 'B'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<SchemaDiffItem>[] = [
    {
      key: 'column',
      header: 'Attribute Name',
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val}
        </span>
      ),
    },
    {
      key: 'type_a',
      header: 'Baseline (Dataset A) Data Type',
      render: (val) => <span className="font-mono text-xs text-[#334155]">{val}</span>,
    },
    {
      key: 'type_b',
      header: 'Target (Dataset B) Data Type',
      render: (val) => <span className="font-mono text-xs text-[#334155]">{val}</span>,
    },
    {
      key: 'status',
      header: 'Schema Evolution Status',
      align: 'center',
      render: (val) => {
        const variant =
          val === 'Identical' ? 'success' : val === 'Added' ? 'info' : val === 'Removed' ? 'danger' : 'warning';
        return <EnterpriseStatusBadge status={val} variant={variant} size="sm" />;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Dataset & Version Comparative Analysis"
        description="Side-by-Side Schema Drift Analysis, Differential Row Variance, and Quality Score Deltas"
        badgeText="COMPARATIVE COCKPIT"
        badgeVariant="teal"
      />

      {/* Selectors for Dataset A and Dataset B */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Baseline Dataset A */}
        <div className="erp-card p-3.5 border-l-4 border-l-[#174A7E]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EDF2F7]">
            <span className="text-xs font-bold text-[#174A7E] uppercase tracking-wider">
              Baseline Target (Dataset A)
            </span>
            <span className="text-[10px] font-mono font-bold bg-[#E1EDF8] text-[#174A7E] px-1.5 py-0.2 rounded">
              BASELINE
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <label className="erp-label">Select Repository Baseline</label>
              <select
                value={datasetAId}
                onChange={(e) => setDatasetAId(e.target.value)}
                className="erp-select w-full"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.quality_score || 90}% Q)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Rows</span>
                <span className="font-mono font-bold text-[#1E293B]">{rowCountA.toLocaleString()}</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Columns</span>
                <span className="font-mono font-bold text-[#1E293B]">{colCountA}</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Quality</span>
                <span className="font-mono font-bold text-[#16834A]">{scoreA}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Comparison Target Dataset B */}
        <div className="erp-card p-3.5 border-l-4 border-l-[#0F766E]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EDF2F7]">
            <span className="text-xs font-bold text-[#0F766E] uppercase tracking-wider">
              Comparison Target (Dataset B)
            </span>
            <span className="text-[10px] font-mono font-bold bg-[#CCFBF1] text-[#0F766E] px-1.5 py-0.2 rounded">
              COMPARISON
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <label className="erp-label">Select Repository Target</label>
              <select
                value={datasetBId}
                onChange={(e) => setDatasetBId(e.target.value)}
                className="erp-select w-full"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.quality_score || 85}% Q)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Rows</span>
                <span className="font-mono font-bold text-[#1E293B]">{rowCountB.toLocaleString()}</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Columns</span>
                <span className="font-mono font-bold text-[#1E293B]">{colCountB}</span>
              </div>
              <div className="bg-[#F8FAFC] border border-[#DCE3EA] rounded p-2">
                <span className="text-[10px] text-[#64748B] block">Quality</span>
                <span className="font-mono font-bold text-[#16834A]">{scoreB}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delta KPI Panels */}
      <div className="erp-card p-3.5 bg-[#FAFCFE] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-[10px] text-[#64748B] block uppercase tracking-wider">
              Quality Score Delta (&Delta;Q)
            </span>
            <span
              className={`text-base font-bold font-mono ${
                scoreDelta < 0 ? 'text-[#DC2626]' : 'text-[#16834A]'
              }`}
            >
              {scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
            </span>
          </div>

          <div className="h-8 w-px bg-[#DCE3EA]" />

          <div>
            <span className="text-[10px] text-[#64748B] block uppercase tracking-wider">
              Row Population Variance
            </span>
            <span className="text-base font-bold font-mono text-[#1E293B]">
              {rowDelta > 0 ? `+${rowDelta.toLocaleString()}` : rowDelta.toLocaleString()} rows
            </span>
          </div>

          <div className="h-8 w-px bg-[#DCE3EA]" />

          <div>
            <span className="text-[10px] text-[#64748B] block uppercase tracking-wider">
              Schema Attribute Delta
            </span>
            <span className="text-base font-bold font-mono text-[#1E293B]">
              {colDelta > 0 ? `+${colDelta} cols` : `${colDelta} cols`}
            </span>
          </div>
        </div>

        {scoreDelta < 0 && (
          <span className="text-[11px] font-bold text-[#D97706] bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
            • QUALITY DEGRADATION WARN
          </span>
        )}
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter comparative schema attributes..."
        onRefresh={() => setSearchTerm('')}
        onExport={handleExportCSV}
      />

      {/* Main Comparative Ledger Table */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
          Attribute Schema Comparison Ledger
        </h3>
        <EnterpriseDataTable
          columns={columns}
          data={filtered}
          keyField="column"
        />
      </div>
    </div>
  );
};
