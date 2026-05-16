import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Plus, Pencil, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getEmployees, getEmployeeSummaries, addEmployee, updateEmployee, deleteEmployee } from '../firebase/services';
import { Employee } from '../types/employee';
import { EmployeeSummary } from '../types/employeeSummary';

interface EmployeeForm {
  fullName: string;
  mobileNumber: string;
  role: string;
  baseSalary: string;
  employeeCode: string;
  pin: string;
}

const emptyForm: EmployeeForm = { fullName: '', mobileNumber: '', role: '', baseSalary: '', employeeCode: '', pin: '' };

const Employees: React.FC = () => {
  const { data: employees, loading: loadingEmp, error: errEmp, refetch } = useFirestore<Employee>(getEmployees);
  const { data: summaries, loading: loadingSum } = useFirestore<EmployeeSummary>(getEmployeeSummaries);
  const [tab, setTab] = useState<'employees' | 'summaries'>('employees');
  const navigate = useNavigate();

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const openAdd = () => { setForm(emptyForm); setAddOpen(true); };
  const openEdit = (emp: Employee) => {
    setEditTarget(emp);
    setForm({
      fullName: emp.fullName ?? '',
      mobileNumber: emp.mobileNumber ?? '',
      role: emp.role ?? '',
      baseSalary: String(emp.salary ?? ''),
      employeeCode: emp.employeeCode ?? '',
      pin: emp.pin ?? '',
    });
  };

  const handleAdd = async () => {
    setSaving(true);
    await addEmployee({
      fullName: form.fullName,
      mobileNumber: form.mobileNumber,
      role: form.role,
      employeeCode: form.employeeCode,
      pin: form.pin,
      employeeId: '',
      incentiveEligible: false,
      joiningDate: new Date().toLocaleDateString('en-IN'),
      profilePhotoUrl: '',
      updatedAt: new Date().toLocaleString('en-IN'),
      active: true,
      baseSalary: Number(form.baseSalary),
    });
    setSaving(false);
    setAddOpen(false);
    refetch();
  };

  const handleEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    await updateEmployee(editTarget.id, {
      fullName: form.fullName,
      mobileNumber: form.mobileNumber,
      role: form.role,
      employeeCode: form.employeeCode,
      pin: form.pin,
    });
    setSaving(false);
    setEditTarget(null);
    refetch();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteEmployee(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const formJSX = (
    <div className="space-y-4">
      <Input label="Full Name" value={form.fullName}
        onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))}
        placeholder="Employee full name"
        autoComplete="off" name="emp-fullname" />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Mobile Number" value={form.mobileNumber}
          onChange={e => setForm(p => ({ ...p, mobileNumber: e.target.value }))}
          placeholder="10-digit mobile"
          autoComplete="off" name="emp-mobile" />
        <Input label="Employee Code" value={form.employeeCode}
          onChange={e => setForm(p => ({ ...p, employeeCode: e.target.value }))}
          placeholder="e.g. EMP001"
          autoComplete="off" name="emp-code" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Role</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
            <option value="">Select role</option>
            <option>Technician</option><option>Manager</option><option>Supervisor</option><option>Admin</option>
          </select>
        </div>
        <Input label="Base Salary (₹)" type="number" value={form.baseSalary}
          onChange={e => setForm(p => ({ ...p, baseSalary: e.target.value }))}
          placeholder="Monthly salary"
          autoComplete="off" name="emp-salary" />
      </div>
      <Input label="PIN" type="text" value={form.pin}
        onChange={e => setForm(p => ({ ...p, pin: e.target.value }))}
        placeholder="4-digit PIN" maxLength={4}
        autoComplete="new-password" name="emp-pin" />
    </div>
  );

  const empColumns: Column<Employee>[] = [
    {
      key: 'fullName', header: 'Name',
      render: (v) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">
            {String(v || '?').charAt(0)}
          </div>
          <span>{String(v || '—')}</span>
        </div>
      )
    },
    { key: 'mobileNumber', header: 'Mobile', render: (v) => String(v || '—') },
    { key: 'role', header: 'Role', render: (v) => String(v || '—') },
    { key: 'employeeCode', header: 'Code', render: (v) => String(v || '—') },
    { key: 'joiningDate', header: 'Joined', render: (v) => String(v || '—') },
    {
      key: 'incentiveEligible', header: 'Incentive',
      render: (v) => <Badge label={v ? 'Eligible' : 'Not Eligible'} variant={v ? 'success' : 'default'} />
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => navigate(`/employees/${row.id}`)}>
            <Eye size={14} />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => openEdit(row)}>
            <Pencil size={14} />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>
            <Trash2 size={14} className="text-red-500" />
          </Button>
        </div>
      )
    },
  ];

  const summaryColumns: Column<EmployeeSummary>[] = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'periodKey', header: 'Period' },
    { key: 'periodType', header: 'Type', render: (v) => <Badge label={String(v)} variant={v === 'MONTHLY' ? 'info' : 'default'} /> },
    { key: 'totalJobs', header: 'Total Jobs' },
    { key: 'totalRevenue', header: 'Revenue', render: (v) => `₹${v}` },
    { key: 'totalIncentive', header: 'Incentive', render: (v) => `₹${v}` },
    { key: 'updatedAt', header: 'Updated At', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 border-b border-gray-200">
          {(['employees', 'summaries'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors
                ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t === 'employees' ? 'Employees' : 'Performance Summaries'}
            </button>
          ))}
        </div>
        {tab === 'employees' && (
          <Button onClick={openAdd}><Plus size={16} /> Add Employee</Button>
        )}
      </div>

      {tab === 'employees' && (
        <>
          <span className="text-sm text-gray-500">
            {loadingEmp ? 'Fetching...' : `${employees.length} employees from Firestore`}
          </span>
          {errEmp && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {errEmp}</p>}
          <Card>
            {loadingEmp ? <Spinner /> : <Table columns={empColumns} data={employees} emptyMessage="No employees found in Firestore." />}
          </Card>
        </>
      )}

      {tab === 'summaries' && (
        <>
          <span className="text-sm text-gray-500">
            {loadingSum ? 'Fetching...' : `${summaries.length} summary records from Firestore`}
          </span>
          <Card>
            {loadingSum ? <Spinner /> : <Table columns={summaryColumns} data={summaries} emptyMessage="No summaries found in Firestore." />}
          </Card>
        </>
      )}

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Employee" size="lg">
        <form autoComplete="off" onSubmit={e => e.preventDefault()} className="space-y-4">
          {formJSX}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!form.fullName || !form.mobileNumber || saving}>
              {saving ? 'Saving...' : 'Add Employee'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Employee" size="lg">
        <form autoComplete="off" onSubmit={e => e.preventDefault()} className="space-y-4">
          {formJSX}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Employee" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete <strong>{deleteTarget?.fullName}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Employees;
