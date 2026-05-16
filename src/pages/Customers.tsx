import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Pencil, Trash2, Plus } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getUsers, addUser, updateUser, deleteUser, getUserById } from '../firebase/services';
import { User } from '../types/user';
import CustomerQuickView from '../components/CustomerQuickView';

interface CustomerForm {
  firstName: string;
  middleName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  address: string;
  aadhaarNumber: string;
  drivingLicenseNumber: string;
  panNumber: string;
  alternatemobile: string;
  referralCode: string;
  referralSource: string;
}

const emptyForm: CustomerForm = { firstName: '', middleName: '', lastName: '', mobileNumber: '', email: '', address: '', aadhaarNumber: '', drivingLicenseNumber: '', panNumber: '', alternatemobile: '', referralCode: '', referralSource: '' };

const Customers: React.FC = () => {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { data: users, loading, error, refetch } = useFirestore<User>(getUsers);

  const [addOpen, setAddOpen] = useState(false);
  const [viewingCustomerId, setViewingCustomerId] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [form, setForm] = useState<CustomerForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const filtered = users.filter(u =>
    (u.fullName ?? u.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (u.mobile ?? u.mobileNumber ?? '').includes(search) ||
    (u.email ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setForm(emptyForm); setAddOpen(true); };
  const openEdit = (u: User) => {
    setEditUser(u);
    const names = u.fullName ? u.fullName.split(' ') : [];
    setForm({ 
      firstName: u.firstName || names[0] || '',
      middleName: u.middleName || (names.length > 2 ? names[1] : ''),
      lastName: u.lastName || (names.length > 2 ? names[names.length - 1] : names[1] || ''),
      mobileNumber: u.mobileNumber ?? u.mobile ?? '', 
      email: u.email ?? '', 
      address: u.address ?? '',
      aadhaarNumber: u.aadhaarNumber ?? '',
      drivingLicenseNumber: u.drivingLicenseNumber ?? '',
      panNumber: u.panNumber ?? '',
      alternatemobile: u.alternatemobile ?? '',
      referralCode: u.referralCode ?? '',
      referralSource: u.referralSource ?? ''
    });
  };

  const handleAdd = async () => {
    if (!form.mobileNumber) {
      alert("Please enter a mobile number.");
      return;
    }
    
    // 10-digit validation
    const mobileRegex = /^[0-9]{10}$/;
    if (!mobileRegex.test(form.mobileNumber)) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);
    try {
      // Duplicate check
      const existingUser = await getUserById(form.mobileNumber);
      if (existingUser) {
        alert("A customer with this mobile number already exists!");
        setSaving(false);
        return;
      }

      const fullName = [form.firstName, form.middleName, form.lastName].filter(Boolean).join(' ');
      await addUser({ 
        fullName,
        firstName: form.firstName,
        middleName: form.middleName,
        lastName: form.lastName,
        mobileNumber: form.mobileNumber,
        mobile: form.mobileNumber, 
        email: form.email,
        address: form.address,
        aadhaarNumber: form.aadhaarNumber,
        drivingLicenseNumber: form.drivingLicenseNumber,
        panNumber: form.panNumber,
        alternatemobile: form.alternatemobile,
        referralCode: form.referralCode,
        referralSource: form.referralSource,
        profileCompleted: false, 
        bonusBalance: 0, 
        createdAt: new Date().toLocaleString('en-IN')
      });
      setAddOpen(false);
      refetch();
    } catch (err: any) {
      console.error("Error adding customer:", err);
      const msg = err?.message || String(err);
      alert("Failed to add customer: " + msg);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const fullName = [form.firstName, form.middleName, form.lastName].filter(Boolean).join(' ');
      await updateUser(editUser.id, { 
        fullName,
        firstName: form.firstName,
        middleName: form.middleName,
        lastName: form.lastName,
        mobileNumber: form.mobileNumber,
        mobile: form.mobileNumber,
        email: form.email, 
        address: form.address,
        aadhaarNumber: form.aadhaarNumber,
        drivingLicenseNumber: form.drivingLicenseNumber,
        panNumber: form.panNumber,
        alternatemobile: form.alternatemobile,
        referralCode: form.referralCode,
        referralSource: form.referralSource
      });
      setEditUser(null);
      refetch();
    } catch (err: any) {
      console.error("Error updating customer:", err);
      const msg = err?.message || String(err);
      alert("Failed to update customer: " + msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteUser(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const columns: Column<User>[] = [
    { key: 'srno', header: 'Sr. No', render: (_, __, i) => <span className="text-gray-400 font-medium">{i + 1}</span> },
    {
      key: 'fullName', header: 'Customer Details',
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 text-sm font-bold shadow-sm">
            {String(v || row.name || '?').charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-slate-800 leading-tight">{String(v || row.name || '—')}</span>
            <span className="text-[11px] text-slate-400 font-medium mt-0.5">{String(row.mobile || row.mobileNumber || '—')}</span>
          </div>
        </div>
      )
    },
    { key: 'email', header: 'Email Address', render: (v) => <span className="text-slate-600 text-xs font-medium">{String(v || '—')}</span> },
    { key: 'bonusBalance', header: 'Bonus', render: (v) => <span className="font-bold text-emerald-600">₹{v ?? 0}</span> },
    {
      key: 'profileCompleted', header: 'Profile Status',
      render: (v) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase
          ${v ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          {v ? 'Complete' : 'Incomplete'}
        </span>
      )
    },
    { key: 'createdAt', header: 'Joined Date', render: (v) => <span className="text-slate-500 text-xs">{typeof v === 'string' ? v : '—'}</span> },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setViewingCustomerId(row.id); }}>
            <Eye size={14} className="text-indigo-600" />
          </Button>
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>
            <Pencil size={14} className="text-slate-600" />
          </Button>
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setDeleteTarget(row); }}>
            <Trash2 size={14} className="text-rose-500" />
          </Button>
        </div>
      )
    },
  ];

  const formJSX = (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Input label="First Name" value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} placeholder="First Name" />
        <Input label="Middle Name" value={form.middleName} onChange={e => setForm(p => ({ ...p, middleName: e.target.value }))} placeholder="Middle Name" />
        <Input label="Last Name" value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} placeholder="Last Name" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Mobile Number" value={form.mobileNumber} onChange={e => setForm(p => ({ ...p, mobileNumber: e.target.value.replace(/\D/g, '') }))} placeholder="10-digit mobile" maxLength={10} />
        <Input label="Alternate Mobile" value={form.alternatemobile} onChange={e => setForm(p => ({ ...p, alternatemobile: e.target.value.replace(/\D/g, '') }))} maxLength={10} />
      </div>
      <Input label="Email Address" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
      <Input label="Residential Address" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
      
      <div className="pt-4 border-t border-slate-100">
        <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">KYC & Referral</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input label="Aadhaar" value={form.aadhaarNumber} onChange={e => setForm(p => ({ ...p, aadhaarNumber: e.target.value }))} />
          <Input label="PAN" value={form.panNumber} onChange={e => setForm(p => ({ ...p, panNumber: e.target.value }))} />
          <Input label="Driving License" value={form.drivingLicenseNumber} onChange={e => setForm(p => ({ ...p, drivingLicenseNumber: e.target.value }))} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Input label="Referral Code" value={form.referralCode} onChange={e => setForm(p => ({ ...p, referralCode: e.target.value }))} />
          <Input label="Source" value={form.referralSource} onChange={e => setForm(p => ({ ...p, referralSource: e.target.value }))} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Customer Management</h2>
          <p className="text-sm text-slate-500 font-medium">Directory of registered vehicle owners</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name, mobile..."
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={openAdd} className="shadow-lg shadow-indigo-100">
            <Plus size={18} /> New Customer
          </Button>
        </div>
      </div>

      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg font-medium tracking-tight">⚠ Firestore error: {error}</p>}
      
      <Card className="overflow-hidden border-slate-100 shadow-sm">
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner /></div>
        ) : (
          <Table 
            columns={columns} 
            data={filtered} 
            emptyMessage="No customers found in directory." 
            onRowClick={(row) => setViewingCustomerId(row.id)}
          />
        )}
      </Card>

      {/* Add Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Customer">
        <div className="space-y-4">
          {formJSX}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving}>
              {saving ? 'Saving...' : 'Add Customer'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editUser} onClose={() => setEditUser(null)} title="Edit Customer">
        <div className="space-y-4">
          {formJSX}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Customer" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to delete <strong>{deleteTarget?.fullName || deleteTarget?.name}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>

      {/* Quick View Modal */}
      <Modal 
        isOpen={!!viewingCustomerId} 
        onClose={() => setViewingCustomerId(null)} 
        title="Customer Details"
        size="lg"
      >
        {viewingCustomerId && (
          <CustomerQuickView 
            customerId={viewingCustomerId} 
            onClose={() => setViewingCustomerId(null)} 
          />
        )}
      </Modal>
    </div>
  );
};

export default Customers;
