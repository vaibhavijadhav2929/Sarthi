import React, { useState } from 'react';
import { Phone, Mail, MapPin, CreditCard, Plus, Pencil, Trash2, Calendar } from 'lucide-react';
import Card from './ui/Card';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Table, { Column } from './ui/Table';
import Modal from './ui/Modal';
import Input from './ui/Input';
import Spinner from './ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { 
  getUsers, 
  getVehiclesByUser, 
  getWalletTransactionsByUser, 
  addVehicleToUser, 
  updateVehicle, 
  deleteVehicle, 
  getOffers, 
  getCustomerOffers, 
  assignOfferToCustomer, 
  removeOfferFromCustomer, 
  getLatestInsuranceForVehicle,
  addInsuranceToVehicle,
  FirestoreOffer, 
  CustomerOfferData,
  VehicleInsurance
} from '../firebase/services';
import { User } from '../types/user';
import { Vehicle } from '../types/vehicle';
import { WalletTransaction } from '../types/walletTransaction';

interface CustomerQuickViewProps {
  customerId: string;
  onClose: () => void;
}

interface VehicleForm {
  vehicleNumber: string;
  brand: string;
  model: string;
  fuelType: string;
  insuranceExpiryDate: string;
  ownerName: string;
  notes: string;
}

const emptyVehicleForm: VehicleForm = { vehicleNumber: '', brand: '', model: '', fuelType: '', insuranceExpiryDate: '', ownerName: '', notes: '' };

const formatDateForInput = (dateStr: string | any) => {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split(/[\/\-]/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2].split(',')[0].trim();
    if (year.length === 4) return `${year}-${month}-${day}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.split('T')[0];
  return '';
};

const CustomerQuickView: React.FC<CustomerQuickViewProps> = ({ customerId, onClose }) => {
  const { data: users, loading: loadingUser } = useFirestore<User>(getUsers);
  const { data: vehicles, loading: loadingVehicles, refetch: refetchVehicles } = useFirestore<Vehicle>(() => getVehiclesByUser(customerId));
  const { data: walletTxns, loading: loadingWallet } = useFirestore<WalletTransaction>(() => getWalletTransactionsByUser(customerId));
  const { data: allOffers, loading: loadingOffers } = useFirestore<FirestoreOffer>(getOffers);
  const { data: customerOffers, loading: loadingCustomerOffers, refetch: refetchCustomerOffers } = useFirestore<CustomerOfferData>(() => customerId ? getCustomerOffers(customerId) : Promise.resolve([]));
  
  const [insurances, setInsurances] = useState<VehicleInsurance[]>([]);
  const [loadingInsurances, setLoadingInsurances] = useState(false);

  // Fetch insurances for each vehicle
  React.useEffect(() => {
    if (!vehicles.length) return;
    
    const fetchAllInsurances = async () => {
      setLoadingInsurances(true);
      try {
        const allIns: VehicleInsurance[] = [];
        for (const v of vehicles) {
          const vIns = await getInsurancesForVehicle(customerId, v.id);
          allIns.push(...vIns);
        }
        setInsurances(allIns);
      } catch (err) {
        console.error("Error fetching vehicle insurances:", err);
      } finally {
        setLoadingInsurances(false);
      }
    };

    fetchAllInsurances();
  }, [vehicles, customerId]);
  
  const [assignOfferOpen, setAssignOfferOpen] = useState(false);
  const [selectedOfferToAssign, setSelectedOfferToAssign] = useState<FirestoreOffer | null>(null);

  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [deleteVehicleTarget, setDeleteVehicleTarget] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState<VehicleForm>(emptyVehicleForm);
  const [addInsuranceOpen, setAddInsuranceOpen] = useState(false);
  const [insuranceForm, setInsuranceForm] = useState<Partial<VehicleInsurance>>({
    policyType: 'Comprehensive',
    status: 'Active',
    companyName: '',
    policyNumber: '',
    startDate: '',
    expiryDate: '',
    vehicleNumber: ''
  });
  const [saving, setSaving] = useState(false);

  const user = users.find(u => u.id === customerId);

  const openAddVehicle = () => { setVehicleForm(emptyVehicleForm); setAddVehicleOpen(true); };
  const openEditVehicle = (v: Vehicle) => {
    setEditVehicle(v);
    setVehicleForm({ 
      vehicleNumber: v.vehicleNumber ?? '',
      brand: v.brand ?? '', 
      model: v.model ?? '', 
      fuelType: v.fuelType ?? '', 
      insuranceExpiryDate: v.insuranceExpiryDate ?? '', 
      registrationDate: (v as any).registrationDate ?? '',
      manufacturingDate: (v as any).manufacturingDate ?? '',
      ownerName: v.ownerName ?? '', 
      notes: v.notes ?? '' 
    } as any);
  };

  const handleAddVehicle = async () => {
    setSaving(true);
    await addVehicleToUser(customerId, { ...vehicleForm, currentOdometerKm: 0, odometerSource: 'manual', odometerUpdatedAt: '', createdAt: new Date().toLocaleString('en-IN') });
    setSaving(false);
    setAddVehicleOpen(false);
    refetchVehicles();
  };

  const handleEditVehicle = async () => {
    if (!editVehicle) return;
    setSaving(true);
    await updateVehicle(customerId, editVehicle.id, vehicleForm);
    setSaving(false);
    setEditVehicle(null);
    refetchVehicles();
  };

  const handleDeleteVehicle = async () => {
    if (!deleteVehicleTarget) return;
    setSaving(true);
    await deleteVehicle(customerId, deleteVehicleTarget.id);
    setSaving(false);
    setDeleteVehicleTarget(null);
    refetchVehicles();
  };

  const handleAssignOffer = async () => {
    if (!selectedOfferToAssign) return;
    setSaving(true);
    await assignOfferToCustomer(customerId, selectedOfferToAssign);
    setSaving(false);
    setAssignOfferOpen(false);
    setSelectedOfferToAssign(null);
    refetchCustomerOffers();
  };

  const handleRemoveOffer = async (offerAssignmentId: string) => {
    setSaving(true);
    await removeOfferFromCustomer(customerId, offerAssignmentId);
    setSaving(false);
    refetchCustomerOffers();
  };
  
  const handleAddInsurance = async () => {
    if (!insuranceForm.vehicleNumber) {
        alert("Please select a vehicle.");
        return;
    }
    setSaving(true);
    try {
        const vehicle = vehicles.find(v => v.vehicleNumber === insuranceForm.vehicleNumber);
        if (!vehicle) throw new Error("Vehicle not found");

        const data = {
            ...insuranceForm,
            ownerName: displayName,
            customerId: customerId,
            vehicleId: vehicle.id,
            createdAt: new Date().toLocaleString('en-IN')
        } as Omit<VehicleInsurance, 'id'>;

        await addInsuranceToVehicle(customerId, vehicle.id, data);
        
        // Also update vehicle doc for sync
        await updateVehicle(customerId, vehicle.id, {
            insuranceExpiryDate: insuranceForm.expiryDate,
            insuranceStatus: insuranceForm.status,
            policyNumber: insuranceForm.policyNumber,
            insuranceCompany: insuranceForm.companyName
        } as any);

        setAddInsuranceOpen(false);
        setInsuranceForm({ policyType: 'Comprehensive', status: 'Active', companyName: '', policyNumber: '', startDate: '', expiryDate: '', vehicleNumber: '' });
        
        // Refresh insurances
        const allIns: VehicleInsurance[] = [];
        for (const v of vehicles) {
          const vIns = await getInsurancesForVehicle(customerId, v.id);
          allIns.push(...vIns);
        }
        setInsurances(allIns);
        refetchVehicles(); // Refresh vehicles to see updated expiry
    } catch (err) {
        console.error("Error adding insurance:", err);
        alert("Failed to add insurance");
    } finally {
        setSaving(false);
    }
  };

  if (loadingUser) return <div className="py-20 flex justify-center"><Spinner /></div>;
  if (!user) return <div className="text-center py-20 text-gray-400">Customer not found.</div>;

  const displayName = user.fullName || user.name || '—';

  const vehicleCols: Column<Vehicle>[] = [
    { key: 'vehicleNumber', header: 'Vehicle No.', render: (v) => <span className="font-mono font-bold text-blue-600 text-xs">{String(v || '—')}</span> },
    { key: 'brand', header: 'Brand', render: (v) => <span className="text-xs">{String(v || '—')}</span> },
    { key: 'model', header: 'Model', render: (v) => <span className="text-xs">{String(v || '—')}</span> },
    { key: 'insuranceExpiryDate', header: 'Insurance Expiry', render: (v) => <span className="text-xs">{String(v || '—')}</span> },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openEditVehicle(row); }}><Pencil size={12} /></Button>
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setDeleteVehicleTarget(row); }}><Trash2 size={12} className="text-red-500" /></Button>
        </div>
      )
    },
  ];

  const walletCols: Column<WalletTransaction>[] = [
    { key: 'createdAt', header: 'Date', render: (v) => <span className="text-xs font-medium text-slate-500">{typeof v === 'string' ? v : '—'}</span> },
    { key: 'description', header: 'Description', render: (v) => <span className="text-xs text-slate-700">{String(v || '—')}</span> },
    { key: 'amount', header: 'Amount', render: (v) => <span className="text-xs font-bold text-emerald-600">{v != null ? `₹${v}` : '—'}</span> },
  ];

  const offerCols: Column<CustomerOfferData>[] = [
    { key: 'offerTitle', header: 'Offer', render: (v) => <span className="text-xs font-medium">{String(v || '—')}</span> },
    { key: 'validTill', header: 'Valid Till', render: (v) => <span className="text-xs text-slate-500">{String(v || '—')}</span> },
    {
        key: 'id', header: 'Actions',
        render: (_, row) => (
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); handleRemoveOffer(row.id); }}>
            <Trash2 size={12} className="text-red-500" />
          </Button>
        )
      },
  ];

  const insuranceCols: Column<VehicleInsurance>[] = [
    { key: 'vehicleNumber', header: 'Vehicle', render: (v) => <span className="font-mono font-bold text-xs">{String(v || '—')}</span> },
    { key: 'companyName', header: 'Company', render: (v) => <span className="text-xs">{String(v || '—')}</span> },
    { key: 'policyNumber', header: 'Policy No.', render: (v) => <span className="text-xs">{String(v || '—')}</span> },
    { key: 'expiryDate', header: 'Expiry', render: (v) => <span className="text-xs font-semibold text-slate-600">{String(v || '—')}</span> },
    { key: 'status', header: 'Status', render: (v) => <Badge label={String(v || '—')} variant={v === 'Active' ? 'success' : 'danger'} /> },
  ];

  return (
    <div className="space-y-6 max-h-[85vh] overflow-y-auto custom-scrollbar px-1">
      {/* Header Info */}
      <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
        <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 text-xl font-bold shadow-sm">
          {String(displayName).charAt(0)}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-lg font-bold text-slate-800">{displayName}</h2>
            <Badge label={user.profileCompleted ? 'Complete' : 'Incomplete'} variant={user.profileCompleted ? 'success' : 'warning'} />
          </div>
          <p className="text-[11px] text-slate-400 mb-3 flex items-center gap-1"><Calendar size={10} /> Joined: {typeof user.createdAt === 'string' ? user.createdAt : '—'}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium"><Phone size={12} className="text-indigo-500" />{user.mobileNumber || user.mobile || '—'}</div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium"><Mail size={12} className="text-indigo-500" />{user.email || '—'}</div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium"><MapPin size={12} className="text-indigo-500" />{user.address || '—'}</div>
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium"><CreditCard size={12} className="text-indigo-500" />Bonus: <span className="text-emerald-600 font-bold ml-1">₹{user.bonusBalance ?? 0}</span></div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button size="sm" onClick={openAddVehicle} className="bg-indigo-600 text-white shadow-md shadow-indigo-100">
          <Plus size={14} /> Add Vehicle
        </Button>
        <Button size="sm" onClick={() => setAssignOfferOpen(true)} variant="secondary">
          <Plus size={14} /> Assign Offer
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="KYC Details" className="border-slate-100 shadow-none">
           <div className="grid grid-cols-1 gap-3">
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Aadhaar Number</p>
                <p className="text-xs font-semibold text-slate-700">{user.aadhaarNumber || 'Not provided'}</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">PAN Number</p>
                <p className="text-xs font-semibold text-slate-700">{user.panNumber || 'Not provided'}</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Driving License</p>
                <p className="text-xs font-semibold text-slate-700">{user.drivingLicenseNumber || 'Not provided'}</p>
              </div>
           </div>
        </Card>

        <Card title="Referral Info" className="border-slate-100 shadow-none">
           <div className="grid grid-cols-1 gap-3">
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Referral Code</p>
                <p className="text-xs font-mono font-bold text-indigo-600">{user.referralCode || 'Not generated'}</p>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Referred By</p>
                <p className="text-xs font-semibold text-slate-700">{user.referralSource || 'Direct signup'}</p>
              </div>
           </div>
        </Card>
      </div>

      <Card title={`Vehicles (${vehicles.length})`} className="border-slate-100 shadow-none overflow-hidden">
        {loadingVehicles ? <Spinner /> : <Table columns={vehicleCols} data={vehicles} emptyMessage="No vehicles registered." />}
      </Card>

      <Card 
        title="Insurance Policies" 
        className="border-slate-100 shadow-none overflow-hidden"
        action={
          <Button size="sm" onClick={() => setAddInsuranceOpen(true)} className="bg-emerald-600 text-white">
            <Plus size={14} /> Add Insurance
          </Button>
        }
      >
        {loadingInsurances ? <Spinner /> : <Table columns={insuranceCols} data={insurances} emptyMessage="No insurance policies found." />}
      </Card>

      <Card title="Wallet History" className="border-slate-100 shadow-none overflow-hidden">
        {loadingWallet ? <Spinner /> : <Table columns={walletCols} data={walletTxns.slice(0, 5)} emptyMessage="No wallet history." />}
      </Card>

      <Card title="Assigned Offers" className="border-slate-100 shadow-none overflow-hidden">
        {loadingCustomerOffers ? <Spinner /> : <Table columns={offerCols} data={customerOffers} emptyMessage="No offers assigned." />}
      </Card>

      {/* Internal Modals for Add/Edit Vehicle/Assign Offer */}
      <Modal isOpen={addVehicleOpen} onClose={() => setAddVehicleOpen(false)} title="Add Vehicle" size="lg">
        <div className="space-y-4">
          <Input label="Vehicle Number" value={vehicleForm.vehicleNumber} onChange={e => setVehicleForm({...vehicleForm, vehicleNumber: e.target.value.toUpperCase()})} placeholder="e.g. MH12AB1234" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Brand" value={vehicleForm.brand} onChange={e => setVehicleForm({...vehicleForm, brand: e.target.value})} placeholder="e.g. Maruti" />
            <Input label="Model" value={vehicleForm.model} onChange={e => setVehicleForm({...vehicleForm, model: e.target.value})} placeholder="e.g. Swift" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Fuel Type</label>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none"
                value={vehicleForm.fuelType} onChange={e => setVehicleForm({...vehicleForm, fuelType: e.target.value})}>
                <option value="">Select fuel type</option>
                <option>Petrol</option>
                <option>Diesel</option>
                <option>CNG</option>
                <option>Electric</option>
              </select>
            </div>
            <Input label="Insurance Expiry Date" type="date" value={formatDateForInput(vehicleForm.insuranceExpiryDate)} onChange={e => setVehicleForm({...vehicleForm, insuranceExpiryDate: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Reg. Date" type="date" value={formatDateForInput((vehicleForm as any).registrationDate)} onChange={e => setVehicleForm({...vehicleForm, registrationDate: e.target.value} as any)} />
            <Input label="MFG Date" type="date" value={formatDateForInput((vehicleForm as any).manufacturingDate)} onChange={e => setVehicleForm({...vehicleForm, manufacturingDate: e.target.value} as any)} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddVehicleOpen(false)}>Cancel</Button>
            <Button onClick={handleAddVehicle} disabled={saving}>Add Vehicle</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!editVehicle} onClose={() => setEditVehicle(null)} title="Edit Vehicle" size="lg">
        <div className="space-y-4">
          <Input label="Vehicle Number" value={vehicleForm.vehicleNumber} onChange={e => setVehicleForm({...vehicleForm, vehicleNumber: e.target.value.toUpperCase()})} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Brand" value={vehicleForm.brand} onChange={e => setVehicleForm({...vehicleForm, brand: e.target.value})} />
            <Input label="Model" value={vehicleForm.model} onChange={e => setVehicleForm({...vehicleForm, model: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Fuel Type</label>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none"
                value={vehicleForm.fuelType} onChange={e => setVehicleForm({...vehicleForm, fuelType: e.target.value})}>
                <option>Petrol</option>
                <option>Diesel</option>
                <option>CNG</option>
                <option>Electric</option>
              </select>
            </div>
            <Input label="Insurance Expiry Date" type="date" value={formatDateForInput(vehicleForm.insuranceExpiryDate)} onChange={e => setVehicleForm({...vehicleForm, insuranceExpiryDate: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Reg. Date" type="date" value={formatDateForInput((vehicleForm as any).registrationDate)} onChange={e => setVehicleForm({...vehicleForm, registrationDate: e.target.value} as any)} />
            <Input label="MFG Date" type="date" value={formatDateForInput((vehicleForm as any).manufacturingDate)} onChange={e => setVehicleForm({...vehicleForm, manufacturingDate: e.target.value} as any)} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setEditVehicle(null)}>Cancel</Button>
            <Button onClick={handleEditVehicle} disabled={saving}>Save Changes</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={assignOfferOpen} onClose={() => { setAssignOfferOpen(false); setSelectedOfferToAssign(null); }} title="Assign Offer" size="lg">
        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Select Offer</label>
            <select 
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              value={selectedOfferToAssign?.id || ''}
              onChange={e => setSelectedOfferToAssign(allOffers.find(o => o.id === e.target.value) || null)}
            >
              <option value="">— Select an offer —</option>
              {allOffers.map(offer => <option key={offer.id} value={offer.id}>{offer.title} ({offer.code})</option>)}
            </select>
          </div>
          <Button onClick={handleAssignOffer} disabled={!selectedOfferToAssign || saving}>Assign Offer</Button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteVehicleTarget} onClose={() => setDeleteVehicleTarget(null)} title="Delete Vehicle" size="sm">
        <p className="text-sm text-gray-600 mb-6">Delete this vehicle? This cannot be undone.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteVehicleTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteVehicle} disabled={saving}>Delete</Button>
        </div>
      </Modal>

      {/* Add Insurance Modal */}
      <Modal isOpen={addInsuranceOpen} onClose={() => setAddInsuranceOpen(false)} title="Add Insurance Policy" size="lg">
        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-700">Select Vehicle</label>
            <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none"
              value={insuranceForm.vehicleNumber} onChange={e => setInsuranceForm({...insuranceForm, vehicleNumber: e.target.value})}>
              <option value="">— Choose a vehicle —</option>
              {vehicles.map(v => <option key={v.id} value={v.vehicleNumber}>{v.vehicleNumber} ({v.brand} {v.model})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Policy Type</label>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none"
                value={insuranceForm.policyType} onChange={e => setInsuranceForm({...insuranceForm, policyType: e.target.value as any})}>
                <option value="Comprehensive">Comprehensive</option>
                <option value="Third Party">Third Party</option>
                <option value="Zero Dep">Zero Dep</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Insurer</label>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none"
                value={insuranceForm.companyName} onChange={e => setInsuranceForm({...insuranceForm, companyName: e.target.value})}>
                <option value="">— Choose Insurer —</option>
                {["Royal Sundaram", "Cholamandalam MS", "National", "Bajaj Allianz", "HDFC ERGO", "ICICI Lombard", "The Oriental", "SBI", "Tata AIG", "United India"].sort().map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <Input label="Policy Number" value={insuranceForm.policyNumber} onChange={e => setInsuranceForm({...insuranceForm, policyNumber: e.target.value})} placeholder="Enter Policy No." />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date" type="date" value={formatDateForInput(insuranceForm.startDate)} onChange={e => setInsuranceForm({...insuranceForm, startDate: e.target.value})} />
            <Input label="Expiry Date" type="date" value={formatDateForInput(insuranceForm.expiryDate)} onChange={e => setInsuranceForm({...insuranceForm, expiryDate: e.target.value})} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddInsuranceOpen(false)}>Cancel</Button>
            <Button onClick={handleAddInsurance} disabled={saving} className="bg-emerald-600 text-white">
              {saving ? 'Saving...' : 'Add Policy'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CustomerQuickView;
