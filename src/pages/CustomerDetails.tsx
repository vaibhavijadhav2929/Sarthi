import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, CreditCard, Plus, Pencil, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table, { Column } from '../components/ui/Table';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getUsers, getVehiclesByUser, getWalletTransactionsByUser, addVehicleToUser, updateVehicle, deleteVehicle, getOffers, getCustomerOffers, assignOfferToCustomer, removeOfferFromCustomer, FirestoreOffer, CustomerOfferData } from '../firebase/services';
import { User } from '../types/user';
import { Vehicle } from '../types/vehicle';
import { WalletTransaction } from '../types/walletTransaction';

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

const CustomerDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: users, loading: loadingUser } = useFirestore<User>(getUsers);
  const { data: vehicles, loading: loadingVehicles, refetch: refetchVehicles } = useFirestore<Vehicle>(() => getVehiclesByUser(id!));
  const { data: walletTxns, loading: loadingWallet } = useFirestore<WalletTransaction>(() => getWalletTransactionsByUser(id!));
  const { data: allOffers, loading: loadingOffers } = useFirestore<FirestoreOffer>(getOffers);
  const { data: customerOffers, loading: loadingCustomerOffers, refetch: refetchCustomerOffers } = useFirestore<CustomerOfferData>(() => id ? getCustomerOffers(id) : Promise.resolve([]));
  const [assignOfferOpen, setAssignOfferOpen] = useState(false);
  const [selectedOfferToAssign, setSelectedOfferToAssign] = useState<FirestoreOffer | null>(null);

  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [deleteVehicleTarget, setDeleteVehicleTarget] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState<VehicleForm>(emptyVehicleForm);
  const [saving, setSaving] = useState(false);

  const user = users.find(u => u.id === id);

  const openAddVehicle = () => { setVehicleForm(emptyVehicleForm); setAddVehicleOpen(true); };
  const openEditVehicle = (v: Vehicle) => {
    setEditVehicle(v);
    setVehicleForm({ 
      vehicleNumber: v.vehicleNumber ?? '',
      brand: v.brand ?? '', 
      model: v.model ?? '', 
      fuelType: v.fuelType ?? '', 
      insuranceExpiryDate: v.insuranceExpiryDate ?? '', 
      ownerName: v.ownerName ?? '', 
      notes: v.notes ?? '' 
    });
  };

  const handleAddVehicle = async () => {
    if (!id) return;
    setSaving(true);
    await addVehicleToUser(id, { ...vehicleForm, currentOdometerKm: 0, odometerSource: 'manual', odometerUpdatedAt: '', createdAt: new Date().toLocaleString('en-IN') });
    setSaving(false);
    setAddVehicleOpen(false);
    refetchVehicles();
  };

  const handleEditVehicle = async () => {
    if (!id || !editVehicle) return;
    setSaving(true);
    await updateVehicle(id, editVehicle.id, vehicleForm);
    setSaving(false);
    setEditVehicle(null);
    refetchVehicles();
  };

  const handleDeleteVehicle = async () => {
    if (!id || !deleteVehicleTarget) return;
    setSaving(true);
    await deleteVehicle(id, deleteVehicleTarget.id);
    setSaving(false);
    setDeleteVehicleTarget(null);
    refetchVehicles();
  };

  const handleAssignOffer = async () => {
    if (!id || !selectedOfferToAssign) return;
    setSaving(true);
    await assignOfferToCustomer(id, selectedOfferToAssign);
    setSaving(false);
    setAssignOfferOpen(false);
    setSelectedOfferToAssign(null);
    refetchCustomerOffers();
  };

  const handleRemoveOffer = async (offerAssignmentId: string) => {
    if (!id) return;
    setSaving(true);
    await removeOfferFromCustomer(id, offerAssignmentId);
    setSaving(false);
    refetchCustomerOffers();
  };

  if (loadingUser) return <Spinner />;
  if (!user) return (
    <div className="text-center py-20 text-gray-400">
      <p>Customer not found in Firestore.</p>
      <Button variant="ghost" onClick={() => navigate('/customers')} className="mt-4">Go back</Button>
    </div>
  );

  const displayName = user.fullName || user.name || '—';

  const vehicleCols: Column<Vehicle>[] = [
    { key: 'vehicleNumber', header: 'Vehicle No.', render: (v) => <span className="font-mono font-bold text-blue-600">{String(v || '—')}</span> },
    { key: 'brand', header: 'Brand', render: (v) => String(v || '—') },
    { key: 'model', header: 'Model', render: (v) => String(v || '—') },
    { key: 'fuelType', header: 'Fuel', render: (v) => String(v || '—') },
    { key: 'currentOdometerKm', header: 'Odometer', render: (v) => v != null ? `${v} km` : '—' },
    { key: 'insuranceExpiryDate', header: 'Insurance Expiry', render: (v) => String(v || '—') },
    { key: 'ownerName', header: 'Owner Name', render: (v) => String(v || '—') },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => openEditVehicle(row)}><Pencil size={14} /></Button>
          <Button size="sm" variant="ghost" onClick={() => setDeleteVehicleTarget(row)}><Trash2 size={14} className="text-red-500" /></Button>
        </div>
      )
    },
  ];

  const walletCols: Column<WalletTransaction>[] = [
    { key: 'createdAt', header: 'Date', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
    { key: 'description', header: 'Description', render: (v) => String(v || '—') },
    { key: 'type', header: 'Type', render: (v) => String(v || '—') },
    { key: 'amount', header: 'Amount', render: (v) => v != null ? `₹${v}` : '—' },
    { key: 'status', header: 'Status', render: (v) => String(v || '—') },
  ];

  const offerCols: Column<CustomerOfferData>[] = [
    { key: 'offerTitle', header: 'Offer', render: (v) => String(v || '—') },
    { key: 'offerCode', header: 'Code', render: (v) => <span className="font-mono text-xs bg-blue-50 px-2 py-1 rounded">{String(v || '—')}</span> },
    { key: 'discount', header: 'Discount', render: (v, row) => row.type === 'PERCENT' ? `${v}%` : `₹${v}` },
    { key: 'validTill', header: 'Valid Till', render: (v) => String(v || '—') },
    { key: 'status', header: 'Status', render: (v) => <Badge label={String(v || '—')} variant={v === 'ACTIVE' ? 'success' : 'danger'} /> },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <Button size="sm" variant="ghost" onClick={() => handleRemoveOffer(row.id)}>
          <Trash2 size={14} className="text-red-500" />
        </Button>
      )
    },
  ];


  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/customers')}>
          <ArrowLeft size={16} /> Back to Customers
        </Button>
        <Button size="sm" onClick={openAddVehicle} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus size={14} /> Add Vehicle
        </Button>
        <Button size="sm" onClick={() => setAssignOfferOpen(true)} className="bg-purple-600 hover:bg-purple-700 text-white">
          <Plus size={14} /> Assign Offer
        </Button>
      </div>

      <Card>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-2xl font-bold">
            {String(displayName).charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-xl font-bold text-gray-800">{displayName}</h2>
              <Badge label={user.profileCompleted ? 'Profile Complete' : 'Incomplete'} variant={user.profileCompleted ? 'success' : 'warning'} />
            </div>
            <p className="text-xs text-gray-400 mb-4">Joined: {typeof user.createdAt === 'string' ? user.createdAt : '—'}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-600"><Phone size={14} />{user.mobileNumber || user.mobile || '—'}</div>
              <div className="flex items-center gap-2 text-sm text-gray-600"><Mail size={14} />{user.email || '—'}</div>
              <div className="flex items-center gap-2 text-sm text-gray-600"><MapPin size={14} />{user.address || '—'}</div>
              <div className="flex items-center gap-2 text-sm text-gray-600"><CreditCard size={14} />Bonus: ₹{user.bonusBalance ?? 0}</div>
            </div>
          </div>
        </div>
      </Card>

      <Card title="KYC Details">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">Aadhaar Number</p>
            <p className="text-sm font-medium text-gray-800">{user.aadhaarNumber || 'Not provided'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">PAN Number</p>
            <p className="text-sm font-medium text-gray-800">{user.panNumber || 'Not provided'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">Driving License</p>
            <p className="text-sm font-medium text-gray-800">{user.drivingLicenseNumber || 'Not provided'}</p>
          </div>
        </div>
      </Card>

      <Card title="Referral Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">Referral Code</p>
            <p className="text-sm font-medium text-gray-800 font-mono">{user.referralCode || 'Not generated'}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">Referred By</p>
            <p className="text-sm font-medium text-gray-800">{user.referralSource || 'Direct signup'}</p>
          </div>
        </div>
      </Card>

      <Card title={`Vehicles (${vehicles.length})`}>
        {loadingVehicles ? <Spinner /> : <Table columns={vehicleCols} data={vehicles} emptyMessage="No vehicles registered." />}
      </Card>

      <Card title={`Wallet Transactions (${walletTxns.length})`}>
        {loadingWallet ? <Spinner /> : <Table columns={walletCols} data={walletTxns} emptyMessage="No wallet transactions found." />}
      </Card>

      <Card title={`Assigned Offers (${customerOffers.length})`}>
        {loadingCustomerOffers ? <Spinner /> : <Table columns={offerCols} data={customerOffers} emptyMessage="No offers assigned yet." />}
      </Card>

      {/* Add Vehicle Modal */}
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
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={vehicleForm.fuelType} onChange={e => setVehicleForm({...vehicleForm, fuelType: e.target.value})}>
                <option value="">Select fuel type</option>
                <option>Petrol</option>
                <option>Diesel</option>
                <option>CNG</option>
                <option>Electric</option>
              </select>
            </div>
            <Input label="Insurance Expiry Date" type="date" value={vehicleForm.insuranceExpiryDate} onChange={e => setVehicleForm({...vehicleForm, insuranceExpiryDate: e.target.value})} />
          </div>
          <Input label="Owner Name" value={vehicleForm.ownerName} onChange={e => setVehicleForm({...vehicleForm, ownerName: e.target.value})} placeholder="Registered owner name" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-700">Notes</label>
            <textarea className="border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px]"
              placeholder="Any notes..." value={vehicleForm.notes} onChange={e => setVehicleForm({...vehicleForm, notes: e.target.value})} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddVehicleOpen(false)}>Cancel</Button>
            <Button onClick={handleAddVehicle} disabled={saving}>
              {saving ? 'Saving...' : 'Add Vehicle'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Vehicle Modal */}
      <Modal isOpen={!!editVehicle} onClose={() => setEditVehicle(null)} title="Edit Vehicle" size="lg">
        <div className="space-y-4">
          <Input label="Vehicle Number" value={vehicleForm.vehicleNumber} onChange={e => setVehicleForm({...vehicleForm, vehicleNumber: e.target.value.toUpperCase()})} placeholder="e.g. MH12AB1234" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Brand" value={vehicleForm.brand} onChange={e => setVehicleForm({...vehicleForm, brand: e.target.value})} placeholder="e.g. Maruti" />
            <Input label="Model" value={vehicleForm.model} onChange={e => setVehicleForm({...vehicleForm, model: e.target.value})} placeholder="e.g. Swift" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-slate-700">Fuel Type</label>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                value={vehicleForm.fuelType} onChange={e => setVehicleForm({...vehicleForm, fuelType: e.target.value})}>
                <option value="">Select fuel type</option>
                <option>Petrol</option>
                <option>Diesel</option>
                <option>CNG</option>
                <option>Electric</option>
              </select>
            </div>
            <Input label="Insurance Expiry Date" type="date" value={vehicleForm.insuranceExpiryDate} onChange={e => setVehicleForm({...vehicleForm, insuranceExpiryDate: e.target.value})} />
          </div>
          <Input label="Owner Name" value={vehicleForm.ownerName} onChange={e => setVehicleForm({...vehicleForm, ownerName: e.target.value})} placeholder="Registered owner name" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-slate-700">Notes</label>
            <textarea className="border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px]"
              placeholder="Any notes..." value={vehicleForm.notes} onChange={e => setVehicleForm({...vehicleForm, notes: e.target.value})} />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setEditVehicle(null)}>Cancel</Button>
            <Button onClick={handleEditVehicle} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Vehicle Confirm */}
      <Modal isOpen={!!deleteVehicleTarget} onClose={() => setDeleteVehicleTarget(null)} title="Delete Vehicle" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete <strong>{deleteVehicleTarget?.brand} {deleteVehicleTarget?.model}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteVehicleTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteVehicle} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>

      {/* Assign Offer Modal */}
      <Modal isOpen={assignOfferOpen} onClose={() => { setAssignOfferOpen(false); setSelectedOfferToAssign(null); }} title="Assign Offer to Customer" size="lg">
        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Select Offer</label>
            {loadingOffers ? (
              <div className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-500">Loading offers...</div>
            ) : allOffers.length === 0 ? (
              <div className="border border-yellow-300 bg-yellow-50 rounded-lg px-3 py-2 text-sm text-yellow-700">No offers available. Create offers first in the Offers page.</div>
            ) : (
              <select 
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={selectedOfferToAssign?.id || ''}
                onChange={e => {
                  const offer = allOffers.find(o => o.id === e.target.value);
                  setSelectedOfferToAssign(offer || null);
                }}
              >
                <option value="">— Select an offer —</option>
                {allOffers.map(offer => (
                  <option key={offer.id} value={offer.id}>
                    {offer.title} ({offer.code}) - {offer.type === 'PERCENT' ? `${offer.discount}%` : `₹${offer.discount}`}
                  </option>
                ))}
              </select>
            )}
          </div>
          {selectedOfferToAssign && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-gray-700"><strong>Offer:</strong> {selectedOfferToAssign.title}</p>
              <p className="text-sm text-gray-700"><strong>Code:</strong> {selectedOfferToAssign.code}</p>
              <p className="text-sm text-gray-700"><strong>Discount:</strong> {selectedOfferToAssign.type === 'PERCENT' ? `${selectedOfferToAssign.discount}%` : `₹${selectedOfferToAssign.discount}`}</p>
              <p className="text-sm text-gray-700"><strong>Valid Till:</strong> {selectedOfferToAssign.validTill}</p>
              <p className="text-sm text-gray-700"><strong>Status:</strong> {selectedOfferToAssign.status}</p>
            </div>
          )}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => { setAssignOfferOpen(false); setSelectedOfferToAssign(null); }}>Cancel</Button>
            <Button onClick={handleAssignOffer} disabled={!selectedOfferToAssign || saving || loadingOffers}>
              {saving ? 'Assigning...' : 'Assign Offer'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CustomerDetails;
