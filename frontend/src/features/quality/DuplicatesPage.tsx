import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Copy,
  Wrench,
  CheckCircle2,
  Trash2,
  Layers,
  ArrowRight,
  Database,
  Sparkles,
  Merge,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface DuplicateCluster {
  id: string;
  match_key: string;
  cluster_type: 'Exact Row Duplicate' | 'Fuzzy Composite Key Match';
  instance_count: number;
  similarity_score: number;
  sample_entity: string;
  recommended_action: string;
}

export const DuplicatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCluster, setSelectedCluster] = useState<DuplicateCluster | null>(null);
  const [resolvedClusters, setResolvedClusters] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);

  const initialClusters: DuplicateCluster[] = [
    {
      id: 'dup-1',
      match_key: 'corporate_tax_tin + legal_name',
      cluster_type: 'Exact Row Duplicate',
      instance_count: 14,
      similarity_score: 1.0,
      sample_entity: 'Acme Global Logistics Inc [TIN: 12-3456789]',
      recommended_action: 'Purge duplicate row instances keeping earliest ingestion timestamp',
    },
    {
      id: 'dup-2',
      match_key: 'corporate_legal_name (Levenshtein)',
      cluster_type: 'Fuzzy Composite Key Match',
      instance_count: 8,
      similarity_score: 0.94,
      sample_entity: 'Beacon Pharmaceuticals LLC vs Beacon Pharma Limited',
      recommended_action: 'Merge customer accounts under parent Entity ID 100412',
    },
    {
      id: 'dup-3',
      match_key: 'primary_email_address',
      cluster_type: 'Fuzzy Composite Key Match',
      instance_count: 24,
      similarity_score: 0.98,
      sample_entity: 'finance@deltasupplies.com shared by 3 subsidiary accounts',
      recommended_action: 'Consolidate authorized billing contact into Group Profile',
    },
  ];

  const filtered = initialClusters.filter((c) =>
    searchTerm ? c.sample_entity.toLowerCase().includes(searchTerm.toLowerCase()) || c.match_key.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

  const activeCollisionCount = initialClusters
    .filter((c) => !resolvedClusters[c.id])
    .reduce((s, c) => s + c.instance_count, 0);

  const handleResolveCluster = (resolutionType: string) => {
    if (!selectedCluster) return;
    setResolvedClusters((prev) => ({ ...prev, [selectedCluster.id]: true }));
    setToastMessage(
      `Resolved ${selectedCluster.instance_count} collision rows using [${resolutionType}] on '${selectedCluster.match_key}'.`
    );
    setSelectedCluster(null);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleRunPipeline = () => {
    setIsRunningPipeline(true);
    setTimeout(() => {
      setIsRunningPipeline(false);
      setResolvedClusters({ 'dup-1': true, 'dup-2': true, 'dup-3': true });
      setToastMessage('All 46 duplicate collisions resolved via Automated Entity Resolution Pipeline.');
      setTimeout(() => setToastMessage(null), 4000);
    }, 1500);
  };

  const handleExportCSV = () => {
    const headers = ['Cluster ID', 'Match Key', 'Classification', 'Duplicate Count', 'Confidence Score', 'Sample Entity', 'Recommended Action', 'Status'];
    const rows = filtered.map((c) => [
      c.id,
      `"${c.match_key}"`,
      `"${c.cluster_type}"`,
      c.instance_count,
      `${(c.similarity_score * 100).toFixed(0)}%`,
      `"${c.sample_entity.replace(/"/g, '""')}"`,
      `"${c.recommended_action.replace(/"/g, '""')}"`,
      resolvedClusters[c.id] ? 'RESOLVED' : 'PENDING',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DataGuard_Duplicate_Ledger_${activeDataset?.name || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<DuplicateCluster>[] = [
    {
      key: 'match_key',
      header: 'Composite Deduplication Key',
      render: (val, row) => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-semibold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
            {val}
          </span>
          {resolvedClusters[row.id] && (
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-[#16834A] border border-emerald-200">
              MERGED
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'cluster_type',
      header: 'Collision Classification',
      render: (val) => (
        <span className="font-medium text-xs text-[#1E293B]">{val}</span>
      ),
    },
    {
      key: 'instance_count',
      header: 'Duplicates',
      align: 'right',
      render: (val, row) => (
        <span
          className={`font-mono text-xs font-bold tabular-nums ${
            resolvedClusters[row.id] ? 'text-[#16834A] line-through' : 'text-[#DC2626]'
          }`}
        >
          {resolvedClusters[row.id] ? '0' : val} rows
        </span>
      ),
    },
    {
      key: 'similarity_score',
      header: 'Confidence Score',
      align: 'right',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-[#16834A] tabular-nums">
          {(val * 100).toFixed(0)}% Match
        </span>
      ),
    },
    {
      key: 'sample_entity',
      header: 'Entity Sample',
      render: (val) => <p className="text-xs text-[#334155] max-w-sm font-medium">{val}</p>,
    },
    {
      key: 'recommended_action',
      header: 'Recommended Master Resolution',
      render: (val) => <p className="text-xs text-[#64748B] max-w-xs truncate">{val}</p>,
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title={`Duplicate Detection & Entity Resolution Ledger: ${activeDataset?.name}`}
        description="Exact Row Deduplication, Composite Key Collision Analysis, and Identity Resolution"
        badgeText={`${activeCollisionCount} COLLISION ROWS`}
        badgeVariant={activeCollisionCount > 0 ? 'warning' : 'teal'}
        primaryAction={{
          label: isRunningPipeline ? 'Running Deduplication...' : 'Run Deduplication Pipeline',
          icon: Wrench,
          disabled: isRunningPipeline,
          onClick: handleRunPipeline,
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
          code="DUP-01"
          label="Exact Duplicate Rows"
          value={resolvedClusters['dup-1'] ? '0' : '14'}
          subValue="Identical records"
          status={resolvedClusters['dup-1'] ? 'success' : 'danger'}
          icon={Copy}
        />
        <EnterpriseMetricPanel
          code="DUP-02"
          label="Fuzzy Collisions"
          value={activeCollisionCount > 14 ? '32' : '0'}
          subValue="Composite key overlap"
          status={activeCollisionCount === 0 ? 'success' : 'warning'}
        />
        <EnterpriseMetricPanel
          code="DUP-03"
          label="Uniqueness Index"
          value={activeCollisionCount === 0 ? '100%' : '98.8%'}
          subValue="SLA Pass"
          status="success"
          icon={CheckCircle2}
        />
        <EnterpriseMetricPanel
          code="DUP-04"
          label="Purgeable Storage"
          value={activeCollisionCount === 0 ? '0.0 MB' : '0.4 MB'}
          subValue="Post-dedup reduction"
          status="normal"
        />
      </div>

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter duplicate entity clusters..."
        onRefresh={() => setResolvedClusters({})}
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
            {resolvedClusters[row.id] ? (
              <span className="text-[11px] font-mono text-[#16834A] font-semibold px-2 py-0.5 bg-emerald-50 rounded border border-emerald-200">
                Resolved ✓
              </span>
            ) : (
              <button
                onClick={() => setSelectedCluster(row)}
                className="erp-btn-primary text-[11px] h-6 px-2.5"
                title="Execute Entity Resolution"
              >
                Resolve
              </button>
            )}
          </div>
        )}
      />

      {/* Entity Resolution Modal */}
      {selectedCluster && (
        <EnterpriseModal
          isOpen={!!selectedCluster}
          onClose={() => setSelectedCluster(null)}
          title={`Entity Resolution: ${selectedCluster.match_key}`}
          subtitle={`Type: ${selectedCluster.cluster_type} • Collisions: ${selectedCluster.instance_count} rows (${(selectedCluster.similarity_score * 100).toFixed(0)}% Confidence)`}
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#F8FAFC] border border-[#DCE3EA] rounded">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                Sample Entity Cluster Collision
              </span>
              <p className="font-mono text-[#1E293B] font-medium">{selectedCluster.sample_entity}</p>
              <div className="mt-2 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[10px] text-[#64748B] block">Recommended Directive:</span>
                <span className="text-[#174A7E] font-semibold">{selectedCluster.recommended_action}</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#1E293B]">Select Resolution Action:</span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleResolveCluster('Purge Redundant Copies')}
                  className="w-full p-2.5 rounded border border-[#DCE3EA] hover:border-[#174A7E] hover:bg-blue-50/40 text-left transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-[#1E293B] block">Purge Duplicate Instances</span>
                    <span className="text-[11px] text-[#64748B]">Keep earliest recorded master record and drop secondary copies.</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#174A7E] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    Purge
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleResolveCluster('Fuzzy Merge Entities')}
                  className="w-full p-2.5 rounded border border-[#DCE3EA] hover:border-[#0F766E] hover:bg-teal-50/40 text-left transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="font-semibold text-[#1E293B] block">Merge into Master Account Entity</span>
                    <span className="text-[11px] text-[#64748B]">Consolidate transactional history under normalized canonical ID.</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#0F766E] bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    Merge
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
