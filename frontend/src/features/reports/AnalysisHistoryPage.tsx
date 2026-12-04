import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Play,
  RotateCcw,
  Database,
  ArrowRight,
  Filter,
  Eye,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { useActiveDataset } from '../../context/ActiveDatasetContext';

interface JobExecutionLog {
  id: string;
  job_type: 'profiling' | 'quality_check' | 'outlier_analysis' | 'cleaning';
  dataset_name: string;
  status: 'completed' | 'running' | 'failed' | 'warning';
  runtime_ms: number;
  triggered_by: string;
  started_at: string;
  items_processed: number;
  error_message?: string;
}

export const AnalysisHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDataset, activeDatasetId, setActiveDatasetId, datasets } = useActiveDataset();

  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobExecutionLog | null>(null);

  const mockJobs: JobExecutionLog[] = [
    {
      id: 'JOB-98201',
      job_type: 'profiling',
      dataset_name: 'Customer_Master_360.csv',
      status: 'completed',
      runtime_ms: 1420,
      triggered_by: 'SAP ECC Ingest Gateway',
      started_at: '2026-11-20T10:15:00Z',
      items_processed: 54200,
    },
    {
      id: 'JOB-98202',
      job_type: 'quality_check',
      dataset_name: 'Customer_Master_360.csv',
      status: 'completed',
      runtime_ms: 2810,
      triggered_by: 'Marcus Vance (Data Steward)',
      started_at: '2026-11-20T10:16:30Z',
      items_processed: 54200,
    },
    {
      id: 'JOB-98188',
      job_type: 'outlier_analysis',
      dataset_name: 'Financial_Ledger_Transactions_Q3.parquet',
      status: 'completed',
      runtime_ms: 4120,
      triggered_by: 'Elena Rostova (Lead Auditor)',
      started_at: '2026-11-19T14:30:00Z',
      items_processed: 184500,
    },
    {
      id: 'JOB-98150',
      job_type: 'cleaning',
      dataset_name: 'Customer_Master_360.csv',
      status: 'completed',
      runtime_ms: 1890,
      triggered_by: 'Transformation Studio',
      started_at: '2026-11-18T16:00:00Z',
      items_processed: 54200,
    },
    {
      id: 'JOB-98124',
      job_type: 'quality_check',
      dataset_name: 'ECommerce_Telemetry_Clickstream.json',
      status: 'warning',
      runtime_ms: 6400,
      triggered_by: 'Cron Orchestrator',
      started_at: '2026-11-18T01:30:00Z',
      items_processed: 348000,
      error_message: 'High latency detected during JSON unmarshalling',
    },
  ];

  const filtered = mockJobs.filter((j) => {
    if (typeFilter !== 'all' && j.job_type !== typeFilter) return false;
    if (searchTerm) {
      const matchId = j.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDs = j.dataset_name.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchId && !matchDs) return false;
    }
    return true;
  });

  const handleExportCSV = () => {
    const headers = ['Job ID', 'Task Type', 'Dataset Name', 'Status', 'Runtime (ms)', 'Trigger Source', 'Execution Timestamp', 'Rows Processed'];
    const rows = filtered.map((j) => [
      j.id,
      j.job_type.toUpperCase(),
      `"${j.dataset_name}"`,
      j.status.toUpperCase(),
      j.runtime_ms,
      `"${j.triggered_by}"`,
      new Date(j.started_at).toLocaleString(),
      j.items_processed,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.href = encodedUri;
    link.download = `DataGuard_Task_Execution_Ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns: ColumnDef<JobExecutionLog>[] = [
    {
      key: 'id',
      header: 'Job Identifier',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-[#174A7E] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val}
        </span>
      ),
    },
    {
      key: 'job_type',
      header: 'Inspection Task Type',
      render: (val) => (
        <span className="text-xs font-medium text-[#1E293B] capitalize">
          {String(val).replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      key: 'dataset_name',
      header: 'Target Dataset',
      render: (val) => <span className="font-semibold text-xs text-[#1E293B]">{val}</span>,
    },
    {
      key: 'status',
      header: 'Execution Status',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'items_processed',
      header: 'Rows Processed',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#1E293B]">{val.toLocaleString()}</span>,
    },
    {
      key: 'runtime_ms',
      header: 'Duration',
      align: 'right',
      render: (val) => <span className="font-mono text-xs text-[#64748B] tabular-nums">{val} ms</span>,
    },
    {
      key: 'triggered_by',
      header: 'Trigger Source',
      render: (val) => <span className="text-xs text-[#334155]">{val}</span>,
    },
    {
      key: 'started_at',
      header: 'Execution Timestamp',
      render: (val) => (
        <span className="font-mono text-[11px] text-[#64748B]">{new Date(val).toLocaleString()}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Analysis History & Task Execution Ledger"
        description="Comprehensive Immutable Log of Profiling Jobs, Quality Checks, and Anomaly Workflows"
        badgeText={`${mockJobs.length} JOBS RECORDED`}
        badgeVariant="teal"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="JOB-01"
          label="Total Executions"
          value="5"
          subValue="Audited cycles"
          status="normal"
          icon={History}
        />
        <EnterpriseMetricPanel
          code="JOB-02"
          label="Successful Runs"
          value="4"
          subValue="100% SLA"
          status="success"
          icon={CheckCircle2}
        />
        <EnterpriseMetricPanel
          code="JOB-03"
          label="Average Latency"
          value="3.7s"
          subValue="Parallel workers"
          status="info"
          icon={Clock}
        />
        <EnterpriseMetricPanel
          code="JOB-04"
          label="Total Records Handled"
          value="687k"
          subValue="Ingested & inspected"
          status="normal"
        />
      </div>

      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter execution history by job ID or dataset..."
        filters={[
          {
            key: 'type',
            label: 'Task Type',
            value: typeFilter,
            options: [
              { label: 'All Task Types', value: 'all' },
              { label: 'Profiling', value: 'profiling' },
              { label: 'Quality Check', value: 'quality_check' },
              { label: 'Outlier Analysis', value: 'outlier_analysis' },
              { label: 'Cleaning', value: 'cleaning' },
            ],
            onChange: setTypeFilter,
          },
        ]}
        onRefresh={() => setSearchTerm('')}
        onExport={handleExportCSV}
      />

      <EnterpriseDataTable
        columns={columns}
        data={filtered}
        keyField="id"
        actions={(row) => (
          <button
            onClick={() => setSelectedJob(row)}
            className="erp-btn-secondary text-[11px] h-6 px-2 flex items-center gap-1"
            title="Inspect Job Execution Log"
          >
            <Eye size={11} />
            <span>Trace</span>
          </button>
        )}
      />

      {/* Job Trace Details Modal */}
      {selectedJob && (
        <EnterpriseModal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          title={`Job Execution Trace: ${selectedJob.id}`}
          subtitle={`Task Type: ${selectedJob.job_type.toUpperCase()} • Target: ${selectedJob.dataset_name}`}
          size="md"
        >
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8FAFC] border border-[#DCE3EA] rounded">
              <div>
                <span className="text-[10px] text-[#64748B] block">Execution Status:</span>
                <span className="font-bold uppercase text-[#16834A]">{selectedJob.status}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">Duration:</span>
                <span className="font-mono font-bold text-[#1E293B]">{selectedJob.runtime_ms} ms</span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">Records Evaluated:</span>
                <span className="font-mono font-bold text-[#1E293B]">{selectedJob.items_processed.toLocaleString()} rows</span>
              </div>
              <div>
                <span className="text-[10px] text-[#64748B] block">Trigger Source:</span>
                <span className="font-semibold text-[#174A7E]">{selectedJob.triggered_by}</span>
              </div>
            </div>

            {selectedJob.error_message && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900">
                <span className="font-bold block mb-1">Warning Diagnostic:</span>
                <p className="font-mono text-[11px]">{selectedJob.error_message}</p>
              </div>
            )}

            <div className="p-3 bg-[#0B1526] text-[#E2E8F0] font-mono text-[11px] rounded space-y-1">
              <p className="text-[#38BDF8]">&gt; worker_thread_init: thread-pool-04</p>
              <p className="text-[#94A3B8]">&gt; dataset_stream_open: {selectedJob.dataset_name}</p>
              <p className="text-[#2DD4BF]">&gt; status: 200 OK • complete_in_{selectedJob.runtime_ms}ms</p>
            </div>
          </div>
        </EnterpriseModal>
      )}
    </div>
  );
};
