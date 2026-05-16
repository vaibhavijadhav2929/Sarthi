import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Wind, Search, Calendar, FileText, Activity, PlusCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getPUCs, addPUC, updatePUC, deletePUC, VehiclePUC, getVehicleByNumber, getVehicles, getUsers, updateVehicle, addPUCToVehicle } from '../firebase/services';
import { Vehicle } from '../types/vehicle';
import { User } from '../types/user';

type VehicleWithUser = Vehicle & { userId: string };

const emptyForm: Omit<VehiclePUC, 'id'> = {
  vehicleNumber: '',
  ownerName: '',
  vehicleType: 'Two Wheeler',
  fuelType: 'Petrol',
  certificateNumber: '',
  centerName: '',
  testedDate: '',
  expiryDate: '',
  validityPeriod: '6 Months',
  smokeLevel: '',
  amountPaid: 0,
  status: 'Valid',
  reminderDate: '',
  notes: '',
  createdAt: '',
};

const PUC: React.FC = () => {
  const { data: records, loading: recordsLoading, refetch } = useFirestore<VehicleWithUser>(getVehicles);
  const { data: users, loading: usersLoading } = useFirestore<User>(getUsers);
  
  const loading = recordsLoading || usersLoading;

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<VehicleWithUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleWithUser | null>(null);
  const [form, setForm] = useState<Omit<VehiclePUC, 'id'>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [fetchingVehicle, setFetchingVehicle] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithUser | null>(null);

  const handleFetchVehicle = async () => {
    if (!form.vehicleNumber) return;
    
    setFetchingVehicle(true);
    try {
      const vehicle = await getVehicleByNumber(form.vehicleNumber.trim().toUpperCase());
      if (vehicle) {
        setForm({
          ...form,
          vehicleNumber: vehicle.vehicleNumber || form.vehicleNumber,
          ownerName: vehicle.ownerName || '',
          fuelType: (vehicle.fuelType as any) || 'Petrol',
        });
      } else {
        alert("Vehicle not found in history.");
      }
    } catch (error) {
      console.error("Error fetching vehicle:", error);
    } finally {
      setFetchingVehicle(false);
    }
  };

  const filtered = records.filter(r => 
    (r.vehicleNumber || '').toLowerCase().includes(search.toLowerCase()) || 
    (r.ownerName || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.brand || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.model || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      let vehicle = selectedVehicle;
      
      if (!vehicle) {
        vehicle = await getVehicleByNumber(form.vehicleNumber);
      }

      if (!vehicle) {
        alert("Vehicle not found. Please add the vehicle to a customer first.");
        setSaving(false);
        return;
      }

      const customerId = vehicle.userId;
      
      const pucData: Omit<VehiclePUC, 'id'> = {
        ...form,
        createdAt: new Date().toLocaleString('en-IN')
      };

      // Save to vehicle's puc subcollection
      await addPUCToVehicle(customerId, vehicle.id, pucData);

      // Update vehicle doc for summary view
      await updateVehicle(customerId, vehicle.id, {
        pucExpiryDate: form.expiryDate,
        pucCertificateNumber: form.certificateNumber,
        pucStatus: form.status
      } as any);

      setSaving(false);
      setAddOpen(false);
      setForm(emptyForm);
      alert("PUC record saved successfully!");
      refetch();
    } catch (error: any) {
      console.error("Error saving PUC:", error);
      alert("Failed to save: " + (error.message || "Please try again."));
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deletePUC(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const columns: Column<VehicleWithUser>[] = [
    { key: 'srno', header: 'Sr. No', render: (_, __, i) => <span className="text-gray-400 font-medium">{i + 1}</span> },
    { 
      key: 'brand', 
      header: 'Brand', 
      render: (v) => <span className="font-semibold text-slate-700">{String(v || '—')}</span> 
    },
    { 
      key: 'model', 
      header: 'Model', 
      render: (v) => <span className="text-slate-600">{String(v || '—')}</span> 
    },
    { 
      key: 'fuelType', 
      header: 'Fuel Type', 
      render: (v) => <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-bold uppercase">{String(v || '—')}</span> 
    },
    { 
      key: 'ownerName', 
      header: 'Owner', 
      render: (_, row) => {
        const owner = row.ownerName || users.find(u => u.id === row.userId)?.fullName || users.find(u => u.id === row.userId)?.name || '—';
        return <span className="font-medium text-slate-700">{String(owner)}</span>;
      }
    },
    { key: 'userId', header: 'Mobile', render: (v) => <span className="text-slate-500 font-mono text-xs">{String(v || '—')}</span> },
    { 
      key: 'pucExpiryDate', 
      header: 'PUC Expiry', 
      render: (v) => (
        <div className="flex items-center gap-1.5 text-slate-600">
          <Calendar size={12} className="text-slate-400" />
          <span className="font-medium">{String(v || '—')}</span>
        </div>
      )
    },
    { 
      key: 'status', 
      header: 'Status', 
      render: (_, row) => {
        const expiry = (row as any).pucExpiryDate;
        if (!expiry || expiry === '—') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-slate-100 text-slate-400">No Data</span>;
        
        try {
          const parts = expiry.split('/');
          const expDate = parts.length === 3 ? new Date(+parts[2], +parts[1] - 1, +parts[0]) : new Date(expiry);
          const isExpired = expDate < new Date();
          
          return (
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase
              ${!isExpired ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              {!isExpired ? 'Valid' : 'Expired'}
            </span>
          );
        } catch {
          return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-amber-100 text-amber-700">Pending</span>;
        }
      }
    },
    { 
      key: 'createdAt', 
      header: 'Added On', 
      render: (v) => <span className="text-slate-400 text-[11px]">{typeof v === 'string' ? v : '—'}</span> 
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" 
            title="Add PUC Record"
            onClick={() => { 
              setEditTarget(null);
              setSelectedVehicle(row); // Bypasses index search error
              setForm({
                ...emptyForm,
                vehicleNumber: row.vehicleNumber || '',
                ownerName: row.ownerName || users.find(u => u.id === row.userId)?.fullName || users.find(u => u.id === row.userId)?.name || '',
                fuelType: (row.fuelType as any) || 'Petrol',
              }); 
              setAddOpen(true); 
            }}>
            <PlusCircle size={14} className="text-emerald-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { 
            setEditTarget(row as any); 
            setForm({
              ...emptyForm,
              vehicleNumber: row.vehicleNumber || '',
              ownerName: row.ownerName || users.find(u => u.id === row.userId)?.fullName || users.find(u => u.id === row.userId)?.name || '',
              fuelType: (row.fuelType as any) || 'Petrol',
              expiryDate: (row as any).pucExpiryDate || '',
              certificateNumber: (row as any).pucCertificateNumber || '',
              status: (row as any).pucStatus || 'Valid',
              notes: row.notes || '',
            });
            setAddOpen(true); 
          }}>
            <Pencil size={14} className="text-indigo-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row as any)}>
            <Trash2 size={14} className="text-rose-500" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200">
              <Wind size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">PUC Compliance</h2>
              <p className="text-sm text-slate-500 font-medium">Track vehicle emission certifications</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by vehicle, owner..."
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64 transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => { setForm(emptyForm); setEditTarget(null); setAddOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-100 border-none">
            <Plus size={18} /> Add PUC Record
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden border-slate-100 shadow-sm">
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner /></div>
        ) : (
          <Table columns={columns} data={filtered} emptyMessage="No PUC records found." />
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal 
        isOpen={addOpen} 
        onClose={() => setAddOpen(false)} 
        title={editTarget ? 'Edit PUC Record' : 'Add New PUC Record'}
        size="lg"
      >
        <div className="space-y-8 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar">
          {/* Section 1: Vehicle Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs font-mono">Vehicle Details</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Input 
                  label="Vehicle Number" 
                  value={form.vehicleNumber} 
                  onChange={e => setForm({...form, vehicleNumber: e.target.value})} 
                  placeholder="e.g. MH12AB1234" 
                />
                <button
                  type="button"
                  onClick={handleFetchVehicle}
                  disabled={fetchingVehicle || !form.vehicleNumber}
                  className="absolute right-2 top-[30px] p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                  title="Fetch from History"
                >
                  {fetchingVehicle ? <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div> : <Search size={16} />}
                </button>
              </div>
              <Input label="Owner Name" value={form.ownerName} onChange={e => setForm({...form, ownerName: e.target.value})} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Vehicle Type</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  value={form.vehicleType} onChange={e => setForm({...form, vehicleType: e.target.value})}>
                  <option>Two Wheeler</option>
                  <option>Four Wheeler</option>
                  <option>Commercial</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Fuel Type</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  value={form.fuelType} onChange={e => setForm({...form, fuelType: e.target.value as any})}>
                  <option>Petrol</option>
                  <option>Diesel</option>
                  <option>CNG</option>
                  <option>Electric</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: PUC Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs font-mono">PUC Details</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="PUC Certificate Number" value={form.certificateNumber} onChange={e => setForm({...form, certificateNumber: e.target.value})} />
              <Input label="Emission Test Center" value={form.centerName} onChange={e => setForm({...form, centerName: e.target.value})} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Tested On Date" type="date" value={form.testedDate} onChange={e => setForm({...form, testedDate: e.target.value})} />
              <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})} />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Validity Period</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  value={form.validityPeriod} onChange={e => setForm({...form, validityPeriod: e.target.value})}>
                  <option>6 Months</option>
                  <option>1 Year</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Smoke Level / Reading" value={form.smokeLevel} onChange={e => setForm({...form, smokeLevel: e.target.value})} placeholder="e.g. 0.15 %" />
              <Input label="Amount Paid (₹)" type="number" value={String(form.amountPaid)} onChange={e => setForm({...form, amountPaid: Number(e.target.value)})} />
            </div>
          </div>

          {/* Section 3: Status & Reminder */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-amber-500 pl-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs font-mono">Status & Reminder</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">PUC Status</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
                  value={form.status} onChange={e => setForm({...form, status: e.target.value as any})}>
                  <option>Valid</option>
                  <option>Expired</option>
                </select>
              </div>
              <Input label="Reminder Date" type="date" value={form.reminderDate} onChange={e => setForm({...form, reminderDate: e.target.value})} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Notes / Remarks</label>
              <textarea 
                className="border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none min-h-[80px]"
                placeholder="Any additional information..."
                value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-8 border-t border-slate-100 pt-6">
          <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.vehicleNumber || saving} className="bg-emerald-600 hover:bg-emerald-700 border-none">
            {saving ? 'Saving...' : editTarget ? 'Update Record' : 'Save PUC'}
          </Button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Record" size="sm">
        <p className="text-sm text-slate-600 mb-6 font-medium">
          Are you sure you want to delete the PUC record for <strong className="text-slate-900">{deleteTarget?.vehicleNumber}</strong>?
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete Permanently'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default PUC;
