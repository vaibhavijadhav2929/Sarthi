import React, { useState } from 'react';
import { Plus, Store, Search, Pencil, Trash2, Calendar, Mail, Lock, Image as ImageIcon, MapPin, IndianRupee, Loader2, ShieldCheck } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { db } from '../firebase/config';
import { collection, getDocs, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';

interface Franchise {
  id: string;
  name: string;
  email: string;
  password?: string;
  mobile: string;
  planPrice: number;
  startDate: string;
  endDate: string;
  address: string;
  status: 'active' | 'inactive';
  allowedMenus?: string[]; // Added for menu access control
  createdAt: string;
}

const emptyForm: Omit<Franchise, 'id'> = {
  name: '',
  email: '',
  password: '',
  mobile: '',
  planPrice: 0,
  startDate: new Date().toISOString().split('T')[0],
  endDate: '',
  address: '',
  status: 'active',
  allowedMenus: [
    '/dashboard', '/customers', '/vehicles', '/insurance', 
    '/puc', '/transactions', '/wallet', '/services', 
    '/bookings', '/employees', '/targets', '/offers', 
    '/reports', '/notifications', '/settings'
  ],
  createdAt: '',
};

const Franchises: React.FC = () => {
  const fetchFranchises = async () => {
    const snap = await getDocs(collection(db, 'superAdmin', 'main', 'franchises'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Franchise));
  };

  const { data: franchises, loading, refetch } = useFirestore<Franchise>(fetchFranchises);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Franchise | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Franchise | null>(null);
  const [form, setForm] = useState<Omit<Franchise, 'id'>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = franchises.filter(f => 
    (f.name ?? '').toLowerCase().includes(search.toLowerCase()) || 
    (f.email ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (f.id ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async () => {
    if (!form.email || !form.password || !form.name) {
      alert("Please fill all required fields (Name, Email, Password)");
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toLocaleString('en-IN');
      const franchiseId = editTarget ? editTarget.id : form.name.toLowerCase().replace(/\s+/g, '-');
      
      const dataToSave = {
        ...form,
        updatedAt: now,
        createdAt: editTarget ? (editTarget.createdAt || now) : now
      };

      await setDoc(doc(db, 'superAdmin', 'main', 'franchises', franchiseId), dataToSave, { merge: true });
      
      setAddOpen(false);
      setEditTarget(null);
      setForm(emptyForm);
      alert("Franchise " + (editTarget ? "updated" : "created") + " successfully!");
      refetch();
    } catch (e: any) {
      console.error(e);
      alert("Error: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'superAdmin', 'main', 'franchises', deleteTarget.id));
      setDeleteTarget(null);
      refetch();
    } catch (e) {
      alert("Error deleting franchise.");
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<Franchise>[] = [
    { 
      key: 'name', 
      header: 'Franchise', 
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
            {(v || '').charAt(0) || '?'}
          </div>
          <div>
            <div className="font-bold text-slate-800">{v}</div>
            <div className="text-[10px] text-slate-400 font-mono tracking-tight uppercase">{row.id}</div>
          </div>
        </div>
      )
    },
    { key: 'email', header: 'Email', render: (v) => <span className="text-slate-600 text-sm">{v}</span> },
    { key: 'planPrice', header: 'Plan Price', render: (v) => <span className="font-bold text-slate-700">₹{v}</span> },
    { key: 'endDate', header: 'Expiry Date', render: (v) => <span className="text-rose-500 font-medium text-xs">{v || '—'}</span> },
    { 
      key: 'status', 
      header: 'Status', 
      render: (v) => (
        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider
          ${v === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
          {v}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => { setEditTarget(row); setForm(row); setAddOpen(true); }}>
            <Pencil size={14} className="text-indigo-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
            <Trash2 size={14} className="text-rose-500" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-100">
            <Store size={24} className="text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Franchises</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your franchise network</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search franchises..."
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64 transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => { setForm(emptyForm); setEditTarget(null); setAddOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-100 border-none">
            <Plus size={18} /> Add Franchise
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden border-slate-100 shadow-sm">
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner /></div>
        ) : (
          <Table columns={columns} data={filtered} emptyMessage="No franchises found." />
        )}
      </Card>

      {/* Add New Franchise Form */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title={editTarget ? 'Edit Franchise' : 'Register New Franchise'} size="lg">
        <div className="space-y-6 py-2 px-1">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {/* Column 1: Account & Contact */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <ShieldCheck size={16} className="text-indigo-600" />
                <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-tight">Account Info</h3>
              </div>
              
              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Franchise Office Name *</label>
                <div className="relative group">
                  <Store className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none"
                    value={form.name} onChange={e => setForm({...form, name: e.target.value})} 
                    placeholder="Pune Main Branch" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Business Email *</label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="email"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none"
                    value={form.email} onChange={e => setForm({...form, email: e.target.value})} 
                    placeholder="office@sarathi.com" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Set Password *</label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all outline-none"
                    value={form.password} onChange={e => setForm({...form, password: e.target.value})} 
                    placeholder="••••••••" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Office Address</label>
                <textarea 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all min-h-[85px] resize-none"
                  placeholder="Full operational address..."
                  value={form.address}
                  onChange={e => setForm({...form, address: e.target.value})}
                />
              </div>
            </div>

            {/* Column 2: Plan & Branding */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <IndianRupee size={16} className="text-emerald-600" />
                <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-tight">Plan & Branding</h3>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Subscription Price</label>
                <div className="relative group">
                  <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input 
                    type="number"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    value={form.planPrice}
                    onChange={e => setForm({...form, planPrice: Number(e.target.value)})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[12px] font-bold text-slate-600 ml-1">Contract Start</label>
                  <input 
                    type="date"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-3 pr-2 text-[13px] font-medium outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-bold text-slate-600 ml-1">Contract End</label>
                  <input 
                    type="date"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-3 pr-2 text-[13px] font-medium outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all"
                    value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-600 ml-1">Logo / Branding</label>
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 border-dashed rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm text-slate-400 group-hover:text-emerald-500 transition-colors">
                    <ImageIcon size={18} />
                  </div>
                  <div className="flex-1">
                    <input type="file" className="hidden" id="logo-upload-compact" />
                    <label htmlFor="logo-upload-compact" className="text-[11px] font-bold text-slate-500 cursor-pointer">Choose image...</label>
                    <p className="text-[9px] text-slate-400">PNG/JPG up to 2MB</p>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Menu Access Section */}
          <div className="border-t border-slate-100 pt-6 mt-4">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck size={18} className="text-indigo-600" />
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Sidebar Menu Access</h3>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {[
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/customers', label: 'Customers' },
                { to: '/vehicles', label: 'Vehicles' },
                { to: '/insurance', label: 'Insurance' },
                { to: '/puc', label: 'PUC' },
                { to: '/transactions', label: 'Transactions' },
                { to: '/wallet', label: 'Wallet' },
                { to: '/services', label: 'Goods & Services' },
                { to: '/bookings', label: 'Bookings' },
                { to: '/employees', label: 'Employees' },
                { to: '/targets', label: 'Targets' },
                { to: '/offers', label: 'Offers' },
                { to: '/reports', label: 'Reports' },
                { to: '/notifications', label: 'Notifications' },
                { to: '/settings', label: 'Settings' },
              ].map((menu) => (
                <label key={menu.to} className={`flex items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer group
                  ${(form.allowedMenus || []).includes(menu.to) 
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                    : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={(form.allowedMenus || []).includes(menu.to)}
                    onChange={(e) => {
                      const current = form.allowedMenus || [];
                      if (e.target.checked) {
                        setForm({ ...form, allowedMenus: [...current, menu.to] });
                      } else {
                        setForm({ ...form, allowedMenus: current.filter(m => m !== menu.to) });
                      }
                    }}
                  />
                  <span className="text-xs font-bold">{menu.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex gap-4">
            <button
              onClick={handleSave}
              disabled={saving || !form.name}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white py-3 rounded-xl font-extrabold text-sm shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Store size={18} />}
              {editTarget ? 'Update Details' : 'Create Franchise'}
            </button>
            <button 
              onClick={() => setAddOpen(false)}
              className="px-6 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Franchise" size="sm">
        <p className="text-sm text-slate-600 mb-8 font-medium">
          Delete <strong className="text-slate-900">{deleteTarget?.name}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Franchises;
