import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sliders,
  Plus,
  Play,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit2,
  FileText,
  Search,
  Filter,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal, EnterpriseConfirmDialog } from '../../components/enterprise/EnterpriseModal';
import { EnterpriseFieldGroup } from '../../components/enterprise/EnterpriseForm';
import { ValidationRule } from '../../types';

export const ValidationRulesPage: React.FC = () => {
  const navigate = useNavigate();

  const [rules, setRules] = useState<ValidationRule[]>([
    {
      id: 'rul-1',
      name: 'Age Demographic Range Check',
      description: 'Patient/Customer age must strictly reside within 0 and 125 interval.',
      rule_type: 'range',
      column_pattern: '.*age.*',
      params: { min: 0, max: 125 },
      severity: 'critical',
      is_active: true,
    },
    {
      id: 'rul-2',
      name: 'Corporate Tax EIN Pattern',
      description: 'US Federal Employer Identification Number must match format XX-XXXXXXX.',
      rule_type: 'regex',
      column_pattern: '.*(tin|ein|tax_id).*',
      params: { pattern: '^\\d{2}-\\d{7}$' },
      severity: 'critical',
      is_active: true,
    },
    {
      id: 'rul-3',
      name: 'ISO-4217 Settlement Currency Code',
      description: 'Currency token must belong to recognized ISO 4217 standard dictionary.',
      rule_type: 'enum',
      column_pattern: '.*currency.*',
      params: { allowed: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'CHF', 'AUD', 'SGD'] },
      severity: 'warning',
      is_active: true,
    },
    {
      id: 'rul-4',
      name: 'Primary Key Null Prohibition',
      description: 'Entity unique identifier attributes must never be null.',
      rule_type: 'not_null',
      column_pattern: '.*_id$',
      params: {},
      severity: 'critical',
      is_active: true,
    },
    {
      id: 'rul-5',
      name: 'Email RFC 5322 Syntax Assertion',
      description: 'Contact email address must adhere to standard mailbox address regex.',
      rule_type: 'regex',
      column_pattern: '.*email.*',
      params: { pattern: '^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$' },
      severity: 'warning',
      is_active: true,
    },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ValidationRule | null>(null);

  // Form state
  const [ruleName, setRuleName] = useState('');
  const [description, setDescription] = useState('');
  const [ruleType, setRuleType] = useState<ValidationRule['rule_type']>('range');
  const [columnPattern, setColumnPattern] = useState('');
  const [severity, setSeverity] = useState<ValidationRule['severity']>('critical');
  const [isActive, setIsActive] = useState(true);

  const openAddModal = () => {
    setEditingRule(null);
    setRuleName('');
    setDescription('');
    setRuleType('range');
    setColumnPattern('');
    setSeverity('critical');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (rule: ValidationRule) => {
    setEditingRule(rule);
    setRuleName(rule.name);
    setDescription(rule.description);
    setRuleType(rule.rule_type);
    setColumnPattern(rule.column_pattern);
    setSeverity(rule.severity);
    setIsActive(rule.is_active);
    setModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRule) {
      setRules((prev) =>
        prev.map((r) =>
          r.id === editingRule.id
            ? { ...r, name: ruleName, description, rule_type: ruleType, column_pattern: columnPattern, severity, is_active: isActive }
            : r
        )
      );
    } else {
      const newRule: ValidationRule = {
        id: `rul-${Date.now()}`,
        name: ruleName,
        description,
        rule_type: ruleType,
        column_pattern: columnPattern,
        params: {},
        severity,
        is_active: isActive,
      };
      setRules((prev) => [newRule, ...prev]);
    }
    setModalOpen(false);
  };

  const toggleRuleActive = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, is_active: !r.is_active } : r))
    );
  };

  const deleteRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const filteredRules = rules.filter((r) => {
    if (severityFilter !== 'all' && r.severity !== severityFilter) return false;
    if (searchTerm && !r.name.toLowerCase().includes(searchTerm.toLowerCase()) && !r.column_pattern.toLowerCase().includes(searchTerm.toLowerCase()))
      return false;
    return true;
  });

  const columns: ColumnDef<ValidationRule>[] = [
    {
      key: 'name',
      header: 'Rule Specification',
      render: (_, row) => (
        <div>
          <span className="font-semibold text-xs text-[#174A7E] block leading-tight">{row.name}</span>
          <span className="text-[11px] text-[#64748B] max-w-sm block truncate">{row.description}</span>
        </div>
      ),
    },
    {
      key: 'column_pattern',
      header: 'Target Regex Filter',
      render: (val) => (
        <span className="font-mono text-xs font-semibold text-[#1E293B] bg-[#F1F4F8] px-1.5 py-0.5 rounded border border-[#DCE3EA]">
          {val}
        </span>
      ),
    },
    {
      key: 'rule_type',
      header: 'Assertion Type',
      render: (val) => (
        <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 bg-[#F1F4F8] text-[#0F766E] rounded border border-[#CBD5E1]">
          {val}
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      align: 'center',
      render: (val) => <EnterpriseStatusBadge status={val} size="sm" />,
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'center',
      render: (val, row) => (
        <button
          onClick={() => toggleRuleActive(row.id)}
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
            val
              ? 'bg-emerald-50 text-[#16834A] border border-[#16834A]/30'
              : 'bg-slate-100 text-[#94A3B8] border border-[#CBD5E1]'
          }`}
        >
          {val ? 'Enabled' : 'Disabled'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Validation Rules & Business Assertion Catalog"
        description="Configure Deterministic Quality Rules, Range Assertions, Regex Contracts, and Severity Policies"
        badgeText={`${rules.filter((r) => r.is_active).length} RULES ENFORCED`}
        badgeVariant="teal"
        primaryAction={{
          label: 'Create Validation Rule',
          icon: Plus,
          onClick: openAddModal,
        }}
        secondaryActions={[
          {
            label: 'View Execution Results',
            onClick: () => navigate('/quality/validation-results'),
          },
        ]}
      />

      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter rules by title or target pattern..."
        filters={[
          {
            key: 'severity',
            label: 'Severity Level',
            value: severityFilter,
            options: [
              { label: 'All Severity Levels', value: 'all' },
              { label: 'Critical Only', value: 'critical' },
              { label: 'Warning Only', value: 'warning' },
              { label: 'Informational Only', value: 'info' },
            ],
            onChange: setSeverityFilter,
          },
        ]}
        onRefresh={() => alert('Refreshing Validation Rules Catalog')}
        onExport={() => alert('Exporting Rules Catalog')}
      />

      <EnterpriseDataTable
        columns={columns}
        data={filteredRules}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => openEditModal(row)}
              className="erp-btn-icon w-6 h-6 text-[#174A7E]"
              title="Edit Rule"
            >
              <Edit2 size={12} />
            </button>
            <button
              onClick={() => deleteRule(row.id)}
              className="erp-btn-icon w-6 h-6 text-[#DC2626]"
              title="Delete Rule"
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      />

      {/* Add / Edit Rule Modal */}
      <EnterpriseModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRule ? 'Edit Validation Rule Contract' : 'Create New Enterprise Validation Rule'}
        subtitle="Enforce data integrity boundaries before downstream ERP ingestion"
        size="lg"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button onClick={handleSaveRule} className="erp-btn-primary">
              {editingRule ? 'Update Rule' : 'Save Rule'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveRule} className="space-y-3">
          <EnterpriseFieldGroup title="1. Rule Identity & Target Attributes" columns={2}>
            <div>
              <label className="erp-label">Rule Name *</label>
              <input
                type="text"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Mandatory Zipcode Range"
                className="erp-input w-full"
              />
            </div>
            <div>
              <label className="erp-label">Target Column Regex Pattern *</label>
              <input
                type="text"
                required
                value={columnPattern}
                onChange={(e) => setColumnPattern(e.target.value)}
                placeholder="e.g. .*(zip|postal).*"
                className="erp-input w-full"
              />
            </div>
            <div className="md:col-span-2">
              <label className="erp-label">Business Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Audit intent, regulatory reference, or SLA standard..."
                className="erp-textarea w-full"
              />
            </div>
          </EnterpriseFieldGroup>

          <EnterpriseFieldGroup title="2. Enforcement Parameters" columns={3}>
            <div>
              <label className="erp-label">Rule Type</label>
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value as any)}
                className="erp-select w-full"
              >
                <option value="range">Range Boundary (Min/Max)</option>
                <option value="regex">Regex Format Validation</option>
                <option value="enum">Enumerated Allowlist</option>
                <option value="not_null">NOT NULL Constraint</option>
                <option value="unique">Uniqueness / Key</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Breach Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="erp-select w-full"
              >
                <option value="critical">Critical (Blocks Pipeline)</option>
                <option value="warning">Warning (Logs Anomaly)</option>
                <option value="info">Informational</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Activation State</label>
              <select
                value={isActive ? 'true' : 'false'}
                onChange={(e) => setIsActive(e.target.value === 'true')}
                className="erp-select w-full"
              >
                <option value="true">Active &amp; Enforced</option>
                <option value="false">Disabled</option>
              </select>
            </div>
          </EnterpriseFieldGroup>
        </form>
      </EnterpriseModal>
    </div>
  );
};
