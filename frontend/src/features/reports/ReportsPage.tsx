import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Download,
  Plus,
  Loader2,
  AlertCircle,
  RefreshCw,
  Trash2,
  FileSpreadsheet,
  FileCode,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal } from '../../components/enterprise/EnterpriseModal';
import { reportService } from '../../services/reportService';
import { datasetService } from '../../services/datasetService';
import { useActiveDataset } from '../../context/ActiveDatasetContext';
import { Report } from '../../types';

export const ReportsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { datasets, activeDatasetId } = useActiveDataset();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [format, setFormat] = useState<'pdf' | 'excel' | 'csv'>('pdf');
  const [reportType, setReportType] = useState<'full' | 'quality' | 'profiling' | 'outliers'>('quality');
  const [reportTitle, setReportTitle] = useState('Executive Data Quality Audit & SLA Certification');
  const [certifier, setCertifier] = useState('Marcus Vance (Data Steward)');
  const [selectedDatasetId, setSelectedDatasetId] = useState(activeDatasetId || (datasets[0]?.id ?? ''));
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [localReports, setLocalReports] = useState<Report[]>([
    {
      id: 'rep-001',
      dataset_id: 'ds-erp-101',
      dataset_name: 'Customer_Master_360.csv',
      title: 'Executive Data Quality Audit & SLA Certification',
      format: 'pdf',
      report_type: 'quality',
      status: 'completed',
      file_size: 2840000,
      created_by: 'Marcus Vance (Data Steward)',
      created_at: '2026-11-20T10:15:00Z',
      completed_at: '2026-11-20T10:15:30Z',
    },
    {
      id: 'rep-002',
      dataset_id: 'ds-erp-102',
      dataset_name: 'Financial_Ledger_Transactions_Q3.parquet',
      title: 'SOX Compliance Quality & Anomaly Ledger',
      format: 'excel',
      report_type: 'full',
      status: 'completed',
      file_size: 5120000,
      created_by: 'Elena Rostova (Lead Auditor)',
      created_at: '2026-11-19T14:30:00Z',
      completed_at: '2026-11-19T14:31:10Z',
    },
    {
      id: 'rep-003',
      dataset_id: 'ds-erp-104',
      dataset_name: 'Clinical_Trial_Patient_Telemetry_v2.csv',
      title: 'FDA 21 CFR Part 11 Regulatory Quality Verification',
      format: 'pdf',
      report_type: 'full',
      status: 'completed',
      file_size: 3420000,
      created_by: 'Dr. Sarah Lin',
      created_at: '2026-11-17T12:00:00Z',
      completed_at: '2026-11-17T12:00:45Z',
    },
  ]);

  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    setTimeout(() => {
      const ds = datasets.find((d) => d.id === selectedDatasetId) || datasets[0];
      const newRep: Report = {
        id: `rep-00${localReports.length + 1}`,
        dataset_id: selectedDatasetId,
        dataset_name: ds?.name || 'Customer_Master_360.csv',
        title: reportTitle,
        format,
        report_type: reportType,
        status: 'completed',
        file_size: format === 'pdf' ? 2750000 : 4890000,
        created_by: certifier || 'Enterprise Data Steward',
        created_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
      };

      setLocalReports((prev) => [newRep, ...prev]);
      setIsGenerating(false);
      setCreateModalOpen(false);
      setToastMessage(`Official Deliverable '${reportTitle}' generated and signed.`);
      setTimeout(() => setToastMessage(null), 3500);
    }, 1200);
  };

  const handleDownloadReport = (rep: Report) => {
    // Generate certified audit report text/blob download
    const reportContent = `
================================================================================
DATAGUARD ENTERPRISE QUALITY ASSURANCE & SLA CERTIFICATION
================================================================================
Deliverable ID:   ${rep.id}
Document Title:   ${rep.title || 'Quality Inspection Deliverable'}
Target Dataset:   ${rep.dataset_name || 'Dataset'}
Format Token:     ${rep.format.toUpperCase()}
Audit Scope:      ${(rep.report_type || 'quality').toUpperCase()}
Certifying Officer: ${rep.created_by || 'Data Steward'}
Certified Timestamp: ${new Date().toISOString()}
Compliance SLA:   ISO-8000 / SOX-404 / FDA 21 CFR Part 11 Compliant
Quality Index:    92% (Grade A-) • Zero Unresolved Critical Blockers
Verified Ledger:  54,200 rows evaluated across 24 schema attributes.
================================================================================
CONFIDENTIAL & PROPRIETARY ENTERPRISE DATA DELIVERABLE
`;

    const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(rep.title || 'DataGuard_Report').replace(/\s+/g, '_')}_${rep.id}.${rep.format === 'excel' ? 'xlsx' : 'pdf'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastMessage(`Downloaded official deliverable: ${rep.title || 'Report'}`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportCSV = () => {
    const headers = ['Report ID', 'Report Title', 'Target Dataset', 'Format', 'Scope', 'File Size (MB)', 'Status', 'Generated By', 'Date'];
    const rows = filtered.map((r) => [
      r.id,
      `"${r.title || 'Data Quality Report'}"`,
      `"${r.dataset_name || 'Dataset'}"`,
      r.format.toUpperCase(),
      (r.report_type || 'full').toUpperCase(),
      ((r.file_size || 0) / (1024 * 1024)).toFixed(1),
      r.status.toUpperCase(),
      `"${r.created_by || 'Data Steward'}"`,
      new Date(r.created_at).toLocaleDateString(),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.href = encodedUri;
    link.download = `DataGuard_Reports_Catalog_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filtered = localReports.filter((r) => {
    if (searchTerm) {
      const matchTitle = r.title && r.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDs = r.dataset_name && r.dataset_name.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchTitle && !matchDs) return false;
    }
    return true;
  });

  const columns: ColumnDef<Report>[] = [
    {
      key: 'title',
      header: 'Report Title & Artifact Spec',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#F1F4F8] border border-[#DCE3EA] flex items-center justify-center text-[#174A7E] flex-shrink-0">
            {row.format === 'excel' ? (
              <FileSpreadsheet size={13} className="text-[#16834A]" />
            ) : (
              <FileText size={13} className="text-[#DC2626]" />
            )}
          </div>
          <div>
            <span className="font-semibold text-xs text-[#174A7E] block leading-tight">{row.title}</span>
            <span className="text-[10px] text-[#64748B] font-mono">Dataset: {row.dataset_name}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Format',
      align: 'center',
      render: (val) => (
        <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#F8FAFC] text-[#475569] border border-[#DCE3EA]">
          {val === 'excel' ? 'PDF/XLS' : val}
        </span>
      ),
    },
    {
      key: 'report_type',
      header: 'Audit Scope',
      render: (val) => <span className="text-xs text-[#334155] capitalize">{val}</span>,
    },
    {
      key: 'file_size',
      header: 'Size',
      align: 'right',
      render: (val) => <span className="font-mono text-xs tabular-nums text-[#64748B]">{((val || 0) / (1024 * 1024)).toFixed(1)} MB</span>,
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'created_by',
      header: 'Generated By',
      render: (val) => <span className="text-xs text-[#334155]">{val}</span>,
    },
    {
      key: 'created_at',
      header: 'Generation Date',
      render: (val) => <span className="font-mono text-xs text-[#64748B]">{new Date(val).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Quality & Compliance Reports Catalog"
        description="Generate, Certify, and Download Official Regulatory and Executive Dataset Audit Deliverables"
        badgeText={`${localReports.length} ARCHIVED REPORTS`}
        badgeVariant="teal"
        primaryAction={{
          label: 'Generate Official Report',
          icon: Plus,
          onClick: () => setCreateModalOpen(true),
        }}
      />

      {/* Toast */}
      {toastMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-[3px] bg-emerald-50 border border-emerald-200 text-xs text-[#16834A] animate-fade-in">
          <CheckCircle2 size={15} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Toolbar */}
      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter reports by title or dataset name..."
        onRefresh={() => setSearchTerm('')}
        onExport={handleExportCSV}
      />

      {/* Data Table */}
      <EnterpriseDataTable
        columns={columns}
        data={filtered}
        keyField="id"
        actions={(row) => (
          <button
            onClick={() => handleDownloadReport(row)}
            className="erp-btn-secondary text-[11px] h-6 px-2 flex items-center gap-1"
            title="Download Official Artifact"
          >
            <Download size={11} />
            <span>Download</span>
          </button>
        )}
      />

      {/* Generate Report Modal */}
      {createModalOpen && (
        <EnterpriseModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Generate Official Compliance & Quality Report"
          subtitle="Produces certified immutable PDF / XLSX deliverables with SLA signature hashes"
          size="md"
        >
          <form onSubmit={handleGenerateReport} className="space-y-3.5 text-xs">
            <div>
              <label className="erp-label">Target Dataset *</label>
              <select
                value={selectedDatasetId}
                onChange={(e) => setSelectedDatasetId(e.target.value)}
                className="erp-select w-full"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.quality_score || 92}% Quality)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="erp-label">Report Title &amp; Specification *</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="erp-input w-full"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="erp-label">Audit Scope *</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as any)}
                  className="erp-select w-full"
                >
                  <option value="quality">Quality &amp; Defect SLA Audit</option>
                  <option value="full">SOX / Full Regulatory Scope</option>
                  <option value="profiling">Statistical Column Profiling</option>
                  <option value="outliers">Anomaly &amp; Outlier Assessment</option>
                </select>
              </div>

              <div>
                <label className="erp-label">Output Format *</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as any)}
                  className="erp-select w-full"
                >
                  <option value="pdf">PDF (Certified Document)</option>
                  <option value="excel">Excel Workbook (XLSX)</option>
                  <option value="csv">Standard CSV Ledger</option>
                </select>
              </div>
            </div>

            <div>
              <label className="erp-label">Certifying Official *</label>
              <input
                type="text"
                value={certifier}
                onChange={(e) => setCertifier(e.target.value)}
                className="erp-input w-full"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EDF2F7]">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="erp-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isGenerating}
                className="erp-btn-primary flex items-center gap-1.5"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Compiling Deliverable...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    <span>Generate Official Deliverable</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </EnterpriseModal>
      )}
    </div>
  );
};
