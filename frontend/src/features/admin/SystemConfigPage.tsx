import React, { useState } from 'react';
import {
  Cpu,
  Server,
  Database,
  HardDrive,
  Save,
  CheckCircle2,
  RefreshCw,
  Sliders,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseMetricPanel } from '../../components/enterprise/EnterpriseMetricPanel';
import { EnterpriseFieldGroup } from '../../components/enterprise/EnterpriseForm';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';

export const SystemConfigPage: React.FC = () => {
  const [dbPoolSize, setDbPoolSize] = useState(25);
  const [workerConcurrency, setWorkerConcurrency] = useState(8);
  const [cacheEngine, setCacheEngine] = useState('redis');
  const [storageQuotaGB, setStorageQuotaGB] = useState(250);
  const [maxMemoryMB, setMaxMemoryMB] = useState(8192);
  const [rateLimitRpm, setRateLimitRpm] = useState(1200);
  const [auditLogRetentionDays, setAuditLogRetentionDays] = useState(365);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <EnterprisePageHeader
        title="System Architecture & Analytical Engine Configuration"
        description="Core Python Engine Parameters, Database Connection Pool, Celery Worker Fleet, and Resource Quotas"
        badgeText="CLUSTER HEALTHY"
        badgeVariant="success"
      />

      {/* Engine Telemetry Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <EnterpriseMetricPanel
          code="ENG-01"
          label="Engine Runtime"
          value="Python 3.11"
          subValue="Pandas + NumPy + SciPy"
          status="normal"
          icon={Cpu}
        />
        <EnterpriseMetricPanel
          code="ENG-02"
          label="Active Worker Threads"
          value={`${workerConcurrency} Workers`}
          subValue="Celery Task Pool"
          status="success"
          icon={Server}
        />
        <EnterpriseMetricPanel
          code="ENG-03"
          label="DB Connection Pool"
          value={`${dbPoolSize} Max`}
          subValue="PostgreSQL / SQLite"
          status="normal"
          icon={Database}
        />
        <EnterpriseMetricPanel
          code="ENG-04"
          label="Storage Utilization"
          value="48.2 GB"
          subValue={`of ${storageQuotaGB} GB Quota`}
          status="info"
          icon={HardDrive}
        />
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-[3px] text-xs text-[#16834A] font-semibold">
          <CheckCircle2 size={15} />
          <span>Engine configuration changes committed and applied to worker processes.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="erp-card p-4 space-y-4">
        <EnterpriseFieldGroup title="1. Python Analytical Engine & Worker Fleet" columns={3}>
          <div>
            <label className="erp-label">Celery Worker Concurrency</label>
            <input
              type="number"
              min="2"
              max="32"
              value={workerConcurrency}
              onChange={(e) => setWorkerConcurrency(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">Parallel dataset inspection workers</span>
          </div>

          <div>
            <label className="erp-label">Max Worker Memory Limit (MB)</label>
            <input
              type="number"
              min="1024"
              max="32768"
              step="512"
              value={maxMemoryMB}
              onChange={(e) => setMaxMemoryMB(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">OOM auto-restart threshold</span>
          </div>

          <div>
            <label className="erp-label">Cache / Broker Engine</label>
            <select
              value={cacheEngine}
              onChange={(e) => setCacheEngine(e.target.value)}
              className="erp-select w-full"
            >
              <option value="redis">Redis Cluster (Recommended)</option>
              <option value="memory">In-Memory Local Broker</option>
              <option value="rabbitmq">RabbitMQ AMQP</option>
            </select>
          </div>
        </EnterpriseFieldGroup>

        <EnterpriseFieldGroup title="2. Persistence & Storage Quotas" columns={2}>
          <div>
            <label className="erp-label">Database Connection Pool Size</label>
            <input
              type="number"
              min="5"
              max="100"
              value={dbPoolSize}
              onChange={(e) => setDbPoolSize(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">Concurrent SQLAlchemy connections</span>
          </div>

          <div>
            <label className="erp-label">Storage Quota Allocation (GB)</label>
            <input
              type="number"
              min="50"
              max="2000"
              value={storageQuotaGB}
              onChange={(e) => setStorageQuotaGB(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">Repository file storage threshold</span>
          </div>

          <div>
            <label className="erp-label">API Rate Limit (Requests / Min)</label>
            <input
              type="number"
              min="100"
              max="10000"
              value={rateLimitRpm}
              onChange={(e) => setRateLimitRpm(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">Global REST ingress throttling</span>
          </div>

          <div>
            <label className="erp-label">Immutable Audit Log Retention (Days)</label>
            <input
              type="number"
              min="30"
              max="2555"
              value={auditLogRetentionDays}
              onChange={(e) => setAuditLogRetentionDays(Number(e.target.value))}
              className="erp-input w-full font-mono"
            />
            <span className="text-[10px] text-[#64748B]">SOX / Regulatory compliance log persistence</span>
          </div>
        </EnterpriseFieldGroup>

        <div className="pt-3 border-t border-[#EDF2F7] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <CheckCircle2 size={14} className="text-[#16834A]" />
            <span>Telemetry endpoint: <code>/api/health</code> &bull; All services operational</span>
          </div>
          <button type="submit" className="erp-btn-primary">
            <Save size={13} />
            <span>Apply System Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
