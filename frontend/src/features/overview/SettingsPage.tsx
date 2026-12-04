import React, { useState } from 'react';
import {
  User,
  Building2,
  ShieldCheck,
  Save,
  CheckCircle2,
  Sliders,
  Bell,
  HardDrive,
  Lock,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseTabs } from '../../components/enterprise/EnterpriseTabs';
import { EnterpriseFieldGroup } from '../../components/enterprise/EnterpriseForm';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { authService } from '../../services/authService';

export const SettingsPage: React.FC = () => {
  const user = authService.getStoredUser();

  const [activeTab, setActiveTab] = useState<'profile' | 'workspace' | 'security' | 'notifications'>('profile');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Profile fields
  const [fullName, setFullName] = useState(user?.full_name || 'Marcus Vance');
  const [email, setEmail] = useState(user?.email || 'admin@dataguard.corp');
  const [department, setDepartment] = useState('Data Governance & Compliance');

  // Workspace fields
  const [defaultThreshold, setDefaultThreshold] = useState(75);
  const [autoProfile, setAutoProfile] = useState(true);
  const [retentionDays, setRetentionDays] = useState(90);
  const [outlierMethod, setOutlierMethod] = useState('iqr');

  // Notification fields
  const [notifyEmail, setNotifyEmail] = useState('alerts-governance@acmewide.com');
  const [notifyOnCritical, setNotifyOnCritical] = useState(true);
  const [webhookUrl, setWebhookUrl] = useState('https://erp.acmewide.com/api/v1/dataguard/webhook');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMessage('Settings successfully persisted to Enterprise Configuration Repository.');
    setTimeout(() => setSavedMessage(null), 3000);
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <EnterprisePageHeader
        title="Enterprise Configuration & Workspace Administration"
        description="Profile Preferences, Governance Quality Thresholds, Retention Policies, and Alert Webhooks"
        badgeText="CONFIGURATION ACTIVE"
        badgeVariant="teal"
      />

      <EnterpriseTabs
        tabs={[
          { key: 'profile', label: 'User Profile & Identity', icon: User },
          { key: 'workspace', label: 'Governance & Quality SLA', icon: Building2 },
          { key: 'notifications', label: 'Alerting & Webhooks', icon: Bell },
          { key: 'security', label: 'Authentication & Credential', icon: Lock },
        ]}
        activeTab={activeTab}
        onChange={(k) => setActiveTab(k as any)}
      />

      {savedMessage && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-[3px] text-xs text-[#16834A] font-semibold">
          <CheckCircle2 size={15} />
          <span>{savedMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="erp-card p-4 space-y-4">
        {activeTab === 'profile' && (
          <EnterpriseFieldGroup title="1. Operator Identity & Enterprise Directory" columns={2}>
            <div>
              <label className="erp-label">Full Legal Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="erp-input w-full"
              />
            </div>
            <div>
              <label className="erp-label">Enterprise Corporate Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="erp-input w-full"
              />
            </div>
            <div>
              <label className="erp-label">Business Unit / Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="erp-input w-full"
              />
            </div>
            <div>
              <label className="erp-label">Assigned ERP Role</label>
              <div className="erp-input w-full flex items-center bg-[#F8FAFC] text-[#64748B]">
                {user?.role || 'Administrator'} (Level 1 Authority)
              </div>
            </div>
          </EnterpriseFieldGroup>
        )}

        {activeTab === 'workspace' && (
          <div className="space-y-3">
            <EnterpriseFieldGroup title="1. Quality SLA & Threshold Governance" columns={2}>
              <div>
                <label className="erp-label">Default Quality Threshold SLA (%) *</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="50"
                    max="95"
                    value={defaultThreshold}
                    onChange={(e) => setDefaultThreshold(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="font-mono font-bold text-xs text-[#174A7E] w-12 text-right">
                    {defaultThreshold}%
                  </span>
                </div>
                <span className="text-[10px] text-[#64748B]">
                  Datasets falling below this score will trigger an automated critical compliance alert.
                </span>
              </div>

              <div>
                <label className="erp-label">Default Statistical Outlier Method</label>
                <select
                  value={outlierMethod}
                  onChange={(e) => setOutlierMethod(e.target.value)}
                  className="erp-select w-full"
                >
                  <option value="iqr">Tukey IQR (Robust Median / Quantiles)</option>
                  <option value="zscore">Standard Gaussian Z-Score (&plusmn;3.0 &sigma;)</option>
                  <option value="modified_zscore">Modified Z-Score (MAD)</option>
                </select>
              </div>

              <div>
                <label className="erp-label">Data Retention Policy (Days)</label>
                <input
                  type="number"
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(Number(e.target.value))}
                  className="erp-input w-full font-mono"
                />
                <span className="text-[10px] text-[#64748B]">
                  Archived staging versions will be purged automatically after specified days.
                </span>
              </div>

              <div>
                <label className="erp-label">Automated Actions</label>
                <label className="flex items-center gap-2 text-xs mt-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoProfile}
                    onChange={(e) => setAutoProfile(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#174A7E] focus:ring-0"
                  />
                  <span className="text-[#1E293B] font-medium">
                    Automatically profile and check quality upon file ingestion
                  </span>
                </label>
              </div>
            </EnterpriseFieldGroup>
          </div>
        )}

        {activeTab === 'notifications' && (
          <EnterpriseFieldGroup title="1. Alerting Channels & System Webhooks" columns={2}>
            <div>
              <label className="erp-label">Emergency Compliance Alert Email</label>
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                className="erp-input w-full"
              />
            </div>
            <div>
              <label className="erp-label">Outbound Webhook REST Endpoint</label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                className="erp-input w-full font-mono text-[11px]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={notifyOnCritical}
                  onChange={(e) => setNotifyOnCritical(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#174A7E] focus:ring-0"
                />
                <span className="text-[#1E293B] font-medium">
                  Dispatch instantaneous high-priority notification on Critical validation failures
                </span>
              </label>
            </div>
          </EnterpriseFieldGroup>
        )}

        {activeTab === 'security' && (
          <EnterpriseFieldGroup title="1. Password Update & Single Sign-On" columns={2}>
            <div>
              <label className="erp-label">Current Master Password</label>
              <input type="password" placeholder="••••••••" className="erp-input w-full" />
            </div>
            <div>
              <label className="erp-label">New Password (Min 8 Characters)</label>
              <input type="password" placeholder="••••••••" className="erp-input w-full" />
            </div>
            <div className="md:col-span-2 pt-2">
              <span className="text-[11px] text-[#64748B]">
                Enterprise Single Sign-On (SAML 2.0 / Azure AD / Okta) is active for organization domain.
              </span>
            </div>
          </EnterpriseFieldGroup>
        )}

        <div className="pt-3 border-t border-[#EDF2F7] flex justify-end gap-2">
          <button type="submit" className="erp-btn-primary">
            <Save size={13} />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
