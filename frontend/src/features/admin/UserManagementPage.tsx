import React, { useState } from 'react';
import {
  Users,
  Plus,
  Shield,
  Trash2,
  Edit2,
  CheckCircle2,
  Lock,
  Mail,
  UserCheck,
} from 'lucide-react';
import { EnterprisePageHeader } from '../../components/enterprise/EnterprisePageHeader';
import { EnterpriseToolbar } from '../../components/enterprise/EnterpriseToolbar';
import { EnterpriseDataTable, ColumnDef } from '../../components/enterprise/EnterpriseDataTable';
import { EnterpriseStatusBadge } from '../../components/enterprise/EnterpriseStatusBadge';
import { EnterpriseModal, EnterpriseConfirmDialog } from '../../components/enterprise/EnterpriseModal';
import { EnterpriseFieldGroup } from '../../components/enterprise/EnterpriseForm';

interface EnterpriseUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'data_engineer' | 'auditor' | 'data_steward' | 'viewer';
  department: string;
  status: 'active' | 'suspended';
  mfa_enabled: boolean;
  last_login: string;
}

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<EnterpriseUser[]>([
    {
      id: 'USR-01',
      name: 'Marcus Vance',
      email: 'marcus.v@acmewide.com',
      role: 'data_steward',
      department: 'Data Operations',
      status: 'active',
      mfa_enabled: true,
      last_login: '2026-11-20T10:15:00Z',
    },
    {
      id: 'USR-02',
      name: 'Elena Rostova',
      email: 'elena.r@acmewide.com',
      role: 'auditor',
      department: 'Corporate Audit & SOX',
      status: 'active',
      mfa_enabled: true,
      last_login: '2026-11-19T14:30:00Z',
    },
    {
      id: 'USR-03',
      name: 'Devon Miller',
      email: 'devon.m@acmewide.com',
      role: 'data_engineer',
      department: 'Supply Operations',
      status: 'active',
      mfa_enabled: true,
      last_login: '2026-11-18T16:20:00Z',
    },
    {
      id: 'USR-04',
      name: 'Dr. Sarah Lin',
      email: 'sarah.lin@acmewide.com',
      role: 'admin',
      department: 'BioResearch Governance',
      status: 'active',
      mfa_enabled: true,
      last_login: '2026-11-17T09:00:00Z',
    },
    {
      id: 'USR-05',
      name: 'Junior Analyst Staging',
      email: 'staging.analyst@acmewide.com',
      role: 'viewer',
      department: 'Analytics Staging',
      status: 'suspended',
      mfa_enabled: false,
      last_login: '2026-10-12T11:00:00Z',
    },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<EnterpriseUser['role']>('data_steward');
  const [department, setDepartment] = useState('Data Governance');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const newUser: EnterpriseUser = {
      id: `USR-0${users.length + 1}`,
      name,
      email,
      role,
      department,
      status: 'active',
      mfa_enabled: true,
      last_login: 'Pending First Sign-In',
    };
    setUsers((prev) => [newUser, ...prev]);
    setAddUserModalOpen(false);
    setName('');
    setEmail('');
  };

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u))
    );
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchTerm && !u.name.toLowerCase().includes(searchTerm.toLowerCase()) && !u.email.toLowerCase().includes(searchTerm.toLowerCase()))
      return false;
    return true;
  });

  const columns: ColumnDef<EnterpriseUser>[] = [
    {
      key: 'name',
      header: 'Enterprise Identity',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#174A7E] text-white flex items-center justify-center font-bold text-[10px]">
            {row.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
          </div>
          <div>
            <span className="font-semibold text-xs text-[#1E293B] block leading-tight">{row.name}</span>
            <span className="text-[10px] text-[#64748B]">{row.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role Assignment',
      render: (val) => {
        const roleLabels: Record<string, string> = {
          admin: 'Enterprise Admin',
          data_engineer: 'Data Quality Engineer',
          auditor: 'Compliance Auditor',
          data_steward: 'Lead Data Steward',
          viewer: 'Read-Only Viewer',
        };
        return (
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-[#F1F4F8] text-[#174A7E] rounded border border-[#CBD5E1]">
            {roleLabels[val] || val}
          </span>
        );
      },
    },
    {
      key: 'department',
      header: 'Department',
      render: (val) => <span className="text-xs text-[#475569]">{val}</span>,
    },
    {
      key: 'status',
      header: 'Account Status',
      align: 'center',
      render: (val, row) => (
        <button
          onClick={() => toggleUserStatus(row.id)}
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-colors ${
            val === 'active'
              ? 'bg-emerald-50 text-[#16834A] border border-[#16834A]/30'
              : 'bg-rose-50 text-[#DC2626] border border-[#DC2626]/30'
          }`}
        >
          {val}
        </button>
      ),
    },
    {
      key: 'mfa_enabled',
      header: 'MFA Status',
      align: 'center',
      render: (val) => (
        <span className={`text-[10px] font-bold ${val ? 'text-[#16834A]' : 'text-[#DC2626]'}`}>
          {val ? 'Enforced' : 'Missing'}
        </span>
      ),
    },
    {
      key: 'last_login',
      header: 'Last Active Session',
      align: 'right',
      render: (val) => (
        <span className="text-[11px] text-[#64748B] tabular-nums">
          {val.includes('T') ? new Date(val).toLocaleDateString() : val}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <EnterprisePageHeader
        title="Enterprise User Directory & Access Control"
        description="Role-Based Access Control (RBAC), Governance Privileges, and Audit Session Logs"
        badgeText={`${users.filter((u) => u.status === 'active').length} ACTIVE ACCOUNTS`}
        badgeVariant="teal"
        primaryAction={{
          label: 'Provision New User',
          icon: Plus,
          onClick: () => setAddUserModalOpen(true),
        }}
      />

      <EnterpriseToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Filter users by name or email address..."
        filters={[
          {
            key: 'role',
            label: 'Role Scope',
            value: roleFilter,
            options: [
              { label: 'All Enterprise Roles', value: 'all' },
              { label: 'Enterprise Admin', value: 'admin' },
              { label: 'Data Steward', value: 'data_steward' },
              { label: 'Auditor', value: 'auditor' },
              { label: 'Data Engineer', value: 'data_engineer' },
              { label: 'Viewer', value: 'viewer' },
            ],
            onChange: setRoleFilter,
          },
        ]}
        onRefresh={() => alert('Refreshing User Directory')}
        onExport={() => alert('Exporting User Access List')}
      />

      <EnterpriseDataTable
        columns={columns}
        data={filtered}
        keyField="id"
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => toggleUserStatus(row.id)}
              className="erp-btn-secondary text-[10px] h-6 px-1.5"
            >
              {row.status === 'active' ? 'Suspend' : 'Activate'}
            </button>
          </div>
        )}
      />

      {/* Add User Modal */}
      <EnterpriseModal
        isOpen={addUserModalOpen}
        onClose={() => setAddUserModalOpen(false)}
        title="Provision New Enterprise User Account"
        subtitle="Grants role permissions to the DataGuard Inspection Suite"
        size="md"
        footer={
          <>
            <button onClick={() => setAddUserModalOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button onClick={handleAddUser} className="erp-btn-primary">
              Provision Account
            </button>
          </>
        }
      >
        <form onSubmit={handleAddUser} className="space-y-3">
          <div>
            <label className="erp-label">Full Operator Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rachel Adams"
              className="erp-input w-full"
            />
          </div>
          <div>
            <label className="erp-label">Corporate Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. rachel.a@acmewide.com"
              className="erp-input w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="erp-label">Role Assignment *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="erp-select w-full"
              >
                <option value="data_steward">Lead Data Steward</option>
                <option value="data_engineer">Data Quality Engineer</option>
                <option value="auditor">Compliance Auditor</option>
                <option value="admin">Enterprise Administrator</option>
                <option value="viewer">Read-Only Viewer</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="erp-input w-full"
              />
            </div>
          </div>
        </form>
      </EnterpriseModal>
    </div>
  );
};
