import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import Modal from '../components/ui/Modal';
import CustomerQuickView from '../components/CustomerQuickView';
import { useFirestore } from '../hooks/useFirestore';
import { getVehicles } from '../firebase/services';
import { Vehicle } from '../types/vehicle';

type VehicleWithUser = Vehicle & { userId: string };

const Vehicles: React.FC = () => {
  const [search, setSearch] = useState('');
  const [viewingCustomerId, setViewingCustomerId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { data: vehicles, loading, error } = useFirestore<VehicleWithUser>(getVehicles);

  const filtered = vehicles.filter(v =>
    (v.vehicleNumber ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (v.brand ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (v.model ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (v.ownerName ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (v.fuelType ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (v.userId ?? '').includes(search)
  );

  const columns: Column<VehicleWithUser>[] = [
    { key: 'vehicleNumber', header: 'Vehicle No.', render: (v) => <span className="font-mono font-bold text-blue-600">{String(v || '—')}</span> },
    { key: 'brand', header: 'Brand', render: (v) => String(v || '—') },
    { key: 'model', header: 'Model', render: (v) => String(v || '—') },
    { key: 'fuelType', header: 'Fuel Type', render: (v) => String(v || '—') },
    { key: 'ownerName', header: 'Owner', render: (v) => String(v || '—') },
    { key: 'userId', header: 'Mobile', render: (v) => String(v || '—') },
    { key: 'currentOdometerKm', header: 'Odometer (km)', render: (v) => v != null ? String(v) : '—' },
    { key: 'insuranceExpiryDate', header: 'Insurance Expiry', render: (v) => String(v || '—') },
    { key: 'createdAt', header: 'Added On', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search by brand, model, owner..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="text-sm text-gray-500">{loading ? 'Fetching...' : `${filtered.length} vehicles`}</span>
      </div>
      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}
      <Card>
        {loading ? (
          <Spinner />
        ) : (
          <Table 
            columns={columns} 
            data={filtered} 
            emptyMessage="No vehicles found in Firestore." 
            onRowClick={(row) => setViewingCustomerId(row.userId)}
          />
        )}
      </Card>

      <Modal 
        isOpen={!!viewingCustomerId} 
        onClose={() => setViewingCustomerId(null)} 
        title="Owner Details"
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

export default Vehicles;
