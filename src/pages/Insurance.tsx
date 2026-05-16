import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ShieldCheck, Search, Bell, ExternalLink, Calendar, PlusCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getInsurances, addInsurance, updateInsurance, deleteInsurance, VehicleInsurance, getVehicleByNumber, getVehicles, getUsers, updateVehicle, addVehicle, addInsuranceToVehicle, getLatestInsuranceForVehicle } from '../firebase/services';
import { Vehicle } from '../types/vehicle';
import { User } from '../types/user';

type VehicleWithUser = Vehicle & { userId: string };

const emptyForm: Omit<VehicleInsurance, 'id'> = {
  vehicleNumber: '',
  ownerName: '',
  vehicleType: 'Two Wheeler',
  brandModel: '',
  variant: '',
  fuelType: 'Petrol',
  registrationDate: '',
  manufacturingDate: '',
  companyName: '',
  policyNumber: '',
  policyType: 'Comprehensive',
  startDate: '',
  expiryDate: '',
  premiumAmount: 0,
  idvValue: 0,
  ncb: '0%',
  agentName: '',
  agentContact: '',
  status: 'Active',
  reminderDate: '',
  autoRenewal: false,
  notes: '',
  createdAt: '',
};

const formatDateForInput = (dateStr: string | any) => {
  if (!dateStr || typeof dateStr !== 'string') return '';
  
  // Handle DD/MM/YYYY or DD-MM-YYYY
  const parts = dateStr.split(/[\/\-]/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2].split(',')[0].trim(); // Handle "15/05/2026, 11:00 am"
    if (year.length === 4) {
      return `${year}-${month}-${day}`;
    }
  }
  
  // Fallback for YYYY-MM-DD already
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return dateStr.split('T')[0];
  }

  return '';
};

const Insurance: React.FC = () => {
  const { data: records, loading: recordsLoading, refetch } = useFirestore<VehicleWithUser>(getVehicles);
  const { data: users, loading: usersLoading } = useFirestore<User>(getUsers);
  
  const loading = recordsLoading || usersLoading;

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<VehicleWithUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleWithUser | null>(null);
  const [form, setForm] = useState<Omit<VehicleInsurance, 'id'>>(emptyForm);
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
        const latestIns = await getLatestInsuranceForVehicle(vehicle.userId, vehicle.id);
        setForm({
          ...form,
          vehicleNumber: vehicle.vehicleNumber || form.vehicleNumber,
          ownerName: vehicle.ownerName || '',
          brandModel: `${vehicle.brand} ${vehicle.model}`.trim(),
          variant: (vehicle as any).variant || latestIns?.variant || '',
          fuelType: vehicle.fuelType || 'Petrol',
          registrationDate: formatDateForInput((vehicle as any).registrationDate || latestIns?.registrationDate),
          manufacturingDate: formatDateForInput((vehicle as any).manufacturingDate || latestIns?.manufacturingDate),
          companyName: (vehicle as any).insuranceCompany || latestIns?.companyName || '',
          policyNumber: (vehicle as any).policyNumber || latestIns?.policyNumber || '',
          policyType: (vehicle as any).policyType || latestIns?.policyType || 'Comprehensive',
          startDate: formatDateForInput((vehicle as any).startDate || latestIns?.startDate),
          expiryDate: formatDateForInput(vehicle.insuranceExpiryDate || latestIns?.expiryDate),
          status: (vehicle as any).insuranceStatus || latestIns?.status || 'Active',
          reminderDate: formatDateForInput((vehicle as any).reminderDate || latestIns?.reminderDate),
          notes: vehicle.notes || latestIns?.notes || '',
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
      // 1. Find the vehicle and user ID
      let vehicle = selectedVehicle;
      
      // If no selected vehicle (manual entry), try searching
      if (!vehicle) {
        vehicle = await getVehicleByNumber(form.vehicleNumber);
      }

      if (!vehicle) {
        alert("Vehicle not found. Please add the vehicle to a customer first or use the search icon.");
        setSaving(false);
        return;
      }

      const customerId = vehicle.userId;
      
      // 2. Prepare the insurance data (include all fields from the form)
      const insuranceData: Omit<VehicleInsurance, 'id'> = {
        ...form,
        createdAt: new Date().toLocaleString('en-IN')
      };

      // 3. Save to vehicle's insurance subcollection
      await addInsuranceToVehicle(customerId, vehicle.id, insuranceData);

      // 4. Also update the vehicle document with key insurance info for quick view/sync
      await updateVehicle(customerId, vehicle.id, {
        insuranceExpiryDate: form.expiryDate,
        insuranceStatus: form.status,
        policyNumber: form.policyNumber,
        insuranceCompany: form.companyName,
        registrationDate: form.registrationDate,
        manufacturingDate: form.manufacturingDate,
        startDate: form.startDate,
        policyType: form.policyType,
        reminderDate: form.reminderDate,
        variant: form.variant,
      } as any);

      setSaving(false);
      setAddOpen(false);
      setForm(emptyForm);
      alert("Insurance details saved successfully!");
      refetch();
    } catch (error: any) {
      console.error("Error saving insurance:", error);
      alert("Failed to save: " + (error.message || "Please try again."));
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteInsurance(deleteTarget.id);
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
        // Find owner name from users list if it's not in the vehicle record
        const owner = row.ownerName || users.find(u => u.id === row.userId)?.fullName || users.find(u => u.id === row.userId)?.name || '—';
        return <span className="font-medium text-slate-700">{String(owner)}</span>;
      }
    },
    { key: 'userId', header: 'Mobile', render: (v) => <span className="text-slate-500 font-mono text-xs">{String(v || '—')}</span> },
    { 
      key: 'insuranceExpiryDate', 
      header: 'Insurance Expiry', 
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
        // Calculate status based on expiry date
        const expiry = row.insuranceExpiryDate;
        if (!expiry || expiry === '—') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-slate-100 text-slate-400">No Data</span>;
        
        try {
          // Attempt to parse DD/MM/YYYY or similar
          const parts = expiry.split('/');
          const expDate = parts.length === 3 ? new Date(+parts[2], +parts[1] - 1, +parts[0]) : new Date(expiry);
          const isExpired = expDate < new Date();
          
          return (
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase
              ${!isExpired ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              {!isExpired ? 'Active' : 'Expired'}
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
            title="Add Insurance Policy"
            onClick={() => { 
              setEditTarget(null);
              setSelectedVehicle(row); // Bypasses index search error
              setForm({
                ...emptyForm,
                vehicleNumber: row.vehicleNumber || '',
                ownerName: row.ownerName || '',
                brandModel: `${row.brand || ''} ${row.model || ''}`.trim(),
                fuelType: row.fuelType || 'Petrol',
              }); 
              setAddOpen(true); 
            }}>
            <PlusCircle size={14} className="text-emerald-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={async () => { 
            setEditTarget(row as any); 
            // Fetch the latest insurance record to get full details
            const latestIns = await getLatestInsuranceForVehicle(row.userId, row.id);
            
            setForm({
              ...emptyForm,
              vehicleNumber: row.vehicleNumber || '',
              ownerName: row.ownerName || users.find(u => u.id === row.userId)?.fullName || users.find(u => u.id === row.userId)?.name || '',
              brandModel: `${row.brand || ''} ${row.model || ''}`.trim(),
              variant: (row as any).variant || latestIns?.variant || '',
              fuelType: (row.fuelType as any) || 'Petrol',
              registrationDate: formatDateForInput((row as any).registrationDate || latestIns?.registrationDate),
              manufacturingDate: formatDateForInput((row as any).manufacturingDate || latestIns?.manufacturingDate),
              // Policy Info
              companyName: (row as any).insuranceCompany || latestIns?.companyName || (row as any).companyName || '',
              policyNumber: (row as any).policyNumber || latestIns?.policyNumber || '',
              policyType: (row as any).policyType || latestIns?.policyType || 'Comprehensive',
              startDate: formatDateForInput((row as any).startDate || latestIns?.startDate),
              expiryDate: formatDateForInput(row.insuranceExpiryDate || latestIns?.expiryDate),
              status: (row as any).insuranceStatus || latestIns?.status || (row as any).status || 'Active',
              reminderDate: formatDateForInput((row as any).reminderDate || latestIns?.reminderDate),
              notes: row.notes || latestIns?.notes || '',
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
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <ShieldCheck size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Insurance Records</h2>
              <p className="text-sm text-slate-500 font-medium">Compliance & Policy Tracking</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search vehicle, policy..."
              className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64 transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => { setForm(emptyForm); setEditTarget(null); setAddOpen(true); }} className="shadow-lg shadow-indigo-100">
            <Plus size={18} /> Add Insurance
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden border-slate-100 shadow-sm">
        {loading ? (
          <div className="py-20 flex justify-center"><Spinner /></div>
        ) : (
          <Table columns={columns} data={filtered} emptyMessage="No insurance records found." />
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal 
        isOpen={addOpen} 
        onClose={() => setAddOpen(false)} 
        title={editTarget ? 'Edit Insurance Record' : 'Add New Insurance Record'}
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
                  className="absolute right-2 top-[30px] p-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 disabled:opacity-50 transition-colors"
                  title="Fetch from History"
                >
                  {fetchingVehicle ? <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div> : <Search size={16} />}
                </button>
              </div>
              <Input label="Owner Name" value={form.ownerName} onChange={e => setForm({...form, ownerName: e.target.value})} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Brand / Model" value={form.brandModel} onChange={e => setForm({...form, brandModel: e.target.value})} placeholder="e.g. Maruti Swift" />
              <Input label="Variant" value={form.variant} onChange={e => setForm({...form, variant: e.target.value})} placeholder="e.g. VXI" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Fuel Type</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.fuelType} onChange={e => setForm({...form, fuelType: e.target.value})}>
                  <option>Petrol</option>
                  <option>Diesel</option>
                  <option>CNG</option>
                  <option>Electric</option>
                </select>
              </div>
              <Input label="Reg. Date" type="date" value={form.registrationDate} onChange={e => setForm({...form, registrationDate: e.target.value})} />
              <Input label="MFG Date" type="date" value={form.manufacturingDate} onChange={e => setForm({...form, manufacturingDate: e.target.value})} />
            </div>
          </div>

          {/* Section 2: Insurance Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs font-mono">Insurance Details</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Policy (Type)</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.policyType === 'Comprehensive' ? 'CP' : 'TP'} 
                  onChange={e => setForm({...form, policyType: e.target.value === 'CP' ? 'Comprehensive' : 'Third Party'})}>
                  <option value="">--Choose--</option>
                  <option value="CP">CP (Comprehensive)</option>
                  <option value="TP">TP (Third Party)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Insurer</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})}>
                  <option value="">--Choose--</option>
                  {[
                    "Royal Sundaram", "Cholamandalam MS", "National", "Bajaj Allianz", "Bharti AXA", 
                    "HDFC ERGO", "Reliance", "Shriram", "ICICI Lombard", "Kotak Mahindra", 
                    "The Oriental", "SBI", "The New India Assurance", "Future Generali India", 
                    "Go Digit Ltd.", "Iffco Tokio", "Tata AIG", "Navi Ltd.", "Liberty Ltd.", 
                    "Magma HDI", "Raheja QBE", "United India", "Universal Sompo", "Acko", "Zuno"
                  ].sort().map(company => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Policy Number" value={form.policyNumber} onChange={e => setForm({...form, policyNumber: e.target.value})} placeholder="Enter Policy No." />
              <Input label="Start Date" type="date" value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
              <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})} />
            </div>
          </div>

          {/* Section 3: Status & Reminder */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-l-4 border-amber-500 pl-3">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs font-mono">Status & Reminder</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-slate-700">Insurance Status</label>
                <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.status} onChange={e => setForm({...form, status: e.target.value as any})}>
                  <option>Active</option>
                  <option>Expired</option>
                  <option>Pending</option>
                </select>
              </div>
              <Input label="Reminder Date" type="date" value={form.reminderDate} onChange={e => setForm({...form, reminderDate: e.target.value})} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Notes / Remarks</label>
              <textarea 
                className="border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px]"
                placeholder="Any additional information..."
                value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-8 border-t border-slate-100 pt-6">
          <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.vehicleNumber || saving}>
            {saving ? 'Saving...' : editTarget ? 'Update Record' : 'Save Insurance'}
          </Button>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Record" size="sm">
        <p className="text-sm text-slate-600 mb-6">
          Are you sure you want to delete the insurance record for <strong className="text-slate-900">{deleteTarget?.vehicleNumber}</strong>? This action cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete Permanently'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Insurance;
