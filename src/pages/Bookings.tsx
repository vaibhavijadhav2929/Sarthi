import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge, { getStatusVariant } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import {
  getServiceRequests, addServiceRequest, updateServiceRequest, deleteServiceRequest,
  getEmployees, addAssignedJob, getVehicles, addNotification, getUsers, getServicePricingData, ServicePricingData,
} from '../firebase/services';
import { ServiceRequest } from '../types/serviceRequest';
import { Employee } from '../types/employee';
import { Vehicle } from '../types/vehicle';
import { User } from '../types/user';

interface BookingForm {
  customerId: string;
  customerName: string;
  customerMobile: string;
  serviceType: string;
  vehicleId: string;
  vehicleNumber: string;
  vehicleBrand: string;
  vehicleModel: string;
  vehicleFuelType: string;
  estimatedAmount: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  isFieldJob: boolean;
  assignedEmployeeName: string;
  assignedEmployeeId: string;
}

const emptyForm: BookingForm = {
  customerId: '', customerName: '', customerMobile: '', serviceType: '',
  vehicleId: '', vehicleNumber: '', vehicleBrand: '', vehicleModel: '', vehicleFuelType: '',
  estimatedAmount: '', scheduledDate: '',
  scheduledTimeSlot: '', isFieldJob: false,
  assignedEmployeeName: '', assignedEmployeeId: '',
};

const TIME_SLOTS = ['09:00 AM - 10:00 AM', '10:00 AM - 11:00 AM', '11:00 AM - 12:00 PM', '12:00 PM - 01:00 PM', '01:00 PM - 02:00 PM', '02:00 PM - 03:00 PM', '03:00 PM - 04:00 PM', '04:00 PM - 05:00 PM'];
const STATUSES = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

const Bookings: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const { data: requests, loading, error, refetch } = useFirestore<ServiceRequest>(getServiceRequests);
  const { data: employees } = useFirestore<Employee>(getEmployees);
  const { data: users } = useFirestore<User>(getUsers);
  const { data: allVehicles } = useFirestore<Vehicle & { userId: string }>(getVehicles);

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ServiceRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceRequest | null>(null);
  const [form, setForm] = useState<BookingForm>(emptyForm);
  const [editStatus, setEditStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [customerVehicles, setCustomerVehicles] = useState<(Vehicle & { userId: string })[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [services, setServices] = useState<ServicePricingData>({});

  useEffect(() => {
    const fetchServices = async () => {
      const data = await getServicePricingData();
      setServices(data);
    };
    fetchServices();
  }, []);

  const statuses = ['ALL', ...Array.from(new Set(requests.map(r => r.status ?? 'UNKNOWN')))];
  const filtered = requests.filter(r => statusFilter === 'ALL' || r.status === statusFilter);

  // Filter customers based on search
  const filteredCustomers = users.filter(u => {
    const name = (u.fullName || u.name || '').toLowerCase();
    const mobile = (u.mobileNumber || u.mobile || '').toLowerCase();
    const search = customerSearch.toLowerCase();
    return name.includes(search) || mobile.includes(search);
  });

  const handleEmployeeSelect = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    setForm(p => ({
      ...p,
      assignedEmployeeId: emp?.id ?? '',
      assignedEmployeeName: emp?.fullName ?? '',
    }));
  };

  const handleCustomerSelect = (customerId: string) => {
    const customer = users.find(u => u.id === customerId);
    if (customer) {
      setForm(p => ({
        ...p,
        customerId: customer.id,
        customerName: customer.fullName || customer.name || '',
        customerMobile: customer.mobileNumber || customer.mobile || '',
      }));
      // Get customer's vehicles
      const vehicles = allVehicles.filter(v => v.userId === customerId);
      setCustomerVehicles(vehicles);
    }
  };

  const handleAdd = async () => {
    setSaving(true);
    const now = new Date().toLocaleString('en-IN');

    // 1. Add to serviceRequests
    const requestId = await addServiceRequest({
      customerName: form.customerName,
      customerMobile: form.customerMobile,
      serviceType: form.serviceType,
      vehicleNumber: form.vehicleNumber,
      vehicleBrand: form.vehicleBrand,
      vehicleModel: form.vehicleModel,
      vehicleFuelType: form.vehicleFuelType,
      estimatedAmount: Number(form.estimatedAmount),
      scheduledDate: form.scheduledDate,
      scheduledTimeSlot: form.scheduledTimeSlot,
      isFieldJob: form.isFieldJob,
      assignedEmployeeName: form.assignedEmployeeName,
      assignedEmployeeId: form.assignedEmployeeId,
      status: 'PENDING',
      createdAt: now,
    });

    // 2. Add to employee's assignedJobs subcollection
    if (form.assignedEmployeeId) {
      await addAssignedJob(form.assignedEmployeeId, {
        serviceRequestId: requestId,
        requestId: requestId,
        customerName: form.customerName,
        customerMobile: form.customerMobile,
        serviceType: form.serviceType,
        vehicleNumber: form.vehicleNumber,
        vehicleBrand: form.vehicleBrand,
        vehicleModel: form.vehicleModel,
        vehicleFuelType: form.vehicleFuelType,
        estimatedAmount: Number(form.estimatedAmount),
        scheduledDate: form.scheduledDate,
        scheduledTimeSlot: form.scheduledTimeSlot,
        isFieldJob: form.isFieldJob,
        status: 'PENDING',
        createdAt: now,
        assignedAt: now,
        updatedAt: now,
      });

      // 3. Send notification to assigned employee only
      await addNotification({
        title: 'New Booking Assigned',
        message: `New ${form.serviceType} booking for ${form.customerName} on ${form.scheduledDate}`,
        type: 'BOOKING_UPDATE',
        userId: form.assignedEmployeeId,
        isRead: false,
        createdAt: now,
      });
    }

    setSaving(false);
    setAddOpen(false);
    setForm(emptyForm);
    refetch();
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    setSaving(true);
    await updateServiceRequest(editTarget.id, { status: editStatus });
    setSaving(false);
    setEditTarget(null);
    refetch();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteServiceRequest(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const columns: Column<ServiceRequest>[] = [
    {
      key: 'srno',
      header: 'Sr. No',
      render: (_, __, index) => <span className="font-medium text-gray-400">{index + 1}</span>
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (_, row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-gray-800 leading-tight">{row.customerName || '—'}</span>
          <span className="text-[11px] font-medium text-gray-400 mt-0.5">{row.customerMobile || '—'}</span>
        </div>
      )
    },
    { key: 'serviceType', header: 'Service', render: (v) => <span className="font-medium text-gray-700">{String(v || '—')}</span> },
    { key: 'vehicleBrand', header: 'Vehicle', render: (_, row) => <span className="text-gray-600">{(row.vehicleBrand || row.vehicleModel) ? `${row.vehicleBrand || ''} ${row.vehicleModel || ''}`.trim() : '—'}</span> },
    { key: 'vehicleFuelType', header: 'Fuel', render: (v) => <span className="text-xs px-2 py-0.5 bg-gray-100 rounded text-gray-600 font-medium uppercase tracking-wider">{String(v || '—')}</span> },
    { key: 'assignedEmployeeName', header: 'Assigned To', render: (v) => <span className="text-gray-600">{String(v || '—')}</span> },
    { key: 'scheduledDate', header: 'Date', render: (v) => <span className="text-gray-600 font-medium">{String(v || '—')}</span> },
    { key: 'scheduledTimeSlot', header: 'Slot', render: (v) => <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-1 rounded-md">{String(v || '—')}</span> },
    {
      key: 'status', header: 'Status',
      render: (v) => v ? <Badge label={String(v)} variant={getStatusVariant(String(v))} /> : <Badge label="—" variant="default" />
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => { setEditTarget(row); setEditStatus(row.status ?? 'PENDING'); }}><Pencil size={14} /></Button>
          <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}><Trash2 size={14} className="text-red-500" /></Button>
        </div>
      )
    },
  ];

  const addFormJSX = (
    <div className="space-y-4">
      {/* Customer Name Dropdown with Search */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Customer Name</label>
        <input
          type="text"
          placeholder="Search customer by name or mobile..."
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={customerSearch}
          onChange={e => setCustomerSearch(e.target.value)}
        />
        {customerSearch && (
          <div className="border border-gray-300 rounded-lg bg-white max-h-48 overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">No customers found</div>
            ) : (
              filteredCustomers.map(user => (
                <button
                  key={user.id}
                  onClick={() => {
                    handleCustomerSelect(user.id);
                    setCustomerSearch('');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-gray-800">{user.fullName || user.name}</div>
                  <div className="text-xs text-gray-500">{user.mobileNumber || user.mobile}</div>
                </button>
              ))
            )}
          </div>
        )}
        {form.customerName && !customerSearch && (
          <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            Selected: {form.customerName}
          </div>
        )}
      </div>

      {/* Customer Mobile (Auto-filled) */}
      <Input label="Customer Mobile" value={form.customerMobile} disabled placeholder="Auto-filled" />

      {/* Vehicle dropdown from customer's vehicles */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Vehicle Number</label>
        {customerVehicles.length === 0 ? (
          <div className="border border-yellow-300 bg-yellow-50 rounded-lg px-3 py-2 text-sm text-yellow-700">
            Select a customer first to see their vehicles
          </div>
        ) : (
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.vehicleId}
            onChange={e => {
              const vehicle = customerVehicles.find(v => v.id === e.target.value);
              if (vehicle) {
                setForm(p => ({
                  ...p,
                  vehicleId: vehicle.id,
                  vehicleNumber: vehicle.vehicleNumber || vehicle.id,
                  vehicleBrand: vehicle.brand ?? '',
                  vehicleModel: vehicle.model ?? '',
                  vehicleFuelType: vehicle.fuelType ?? '',
                }));
              }
            }}>
            <option value="">— Select vehicle —</option>
            {customerVehicles.map(v => (
              <option key={v.id} value={v.id}>
                {v.vehicleNumber || v.id} - {v.brand} {v.model} ({v.fuelType})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Service */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Service Type</label>
        <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.serviceType} onChange={e => {
            const serviceName = e.target.value;
            setForm(p => ({
              ...p,
              serviceType: serviceName,
              estimatedAmount: String(typeof services[serviceName] === 'object' ? services[serviceName].price : (services[serviceName] || ''))
            }));
          }}>
          <option value="">Select service</option>
          {Object.entries(services).map(([name, price]) => (
            <option key={name} value={name}>
              {name} - ₹{typeof price === 'object' ? price.price : price}
            </option>
          ))}
        </select>
      </div>

      {/* Amount + Field Job */}
      <div className="grid grid-cols-2 gap-4">
        <Input label="Estimated Amount (₹)" type="number" value={form.estimatedAmount}
          onChange={e => setForm(p => ({ ...p, estimatedAmount: e.target.value }))}
          placeholder="e.g. 300" autoComplete="off" />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Job Type</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.isFieldJob ? 'true' : 'false'}
            onChange={e => setForm(p => ({ ...p, isFieldJob: e.target.value === 'true' }))}>
            <option value="false">Workshop Job</option>
            <option value="true">Field Job</option>
          </select>
        </div>
      </div>

      {/* Schedule */}
      <div className="grid grid-cols-2 gap-4">
        <Input label="Scheduled Date" type="date" value={form.scheduledDate}
          onChange={e => setForm(p => ({ ...p, scheduledDate: e.target.value }))} />
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Time Slot</label>
          <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={form.scheduledTimeSlot} onChange={e => setForm(p => ({ ...p, scheduledTimeSlot: e.target.value }))}>
            <option value="">Select slot</option>
            {TIME_SLOTS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Employee */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Assign Employee</label>
        <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={form.assignedEmployeeId} onChange={e => handleEmployeeSelect(e.target.value)}>
          <option value="">— Select employee —</option>
          {employees.map(emp => (
            <option key={emp.id} value={emp.id}>
              {emp.fullName || '—'} ({emp.role || emp.employeeCode || '—'})
            </option>
          ))}
        </select>
      </div>

      {form.assignedEmployeeName && (
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Employee Name (auto)</label>
            <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-700">{form.assignedEmployeeName}</div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-gray-500">Employee ID (auto)</label>
            <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-500 font-mono truncate">{form.assignedEmployeeId}</div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {statuses.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors
                ${statusFilter === s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{loading ? 'Fetching...' : `${filtered.length} service requests`}</span>
          <Button onClick={() => { setForm(emptyForm); setAddOpen(true); }}><Plus size={16} /> Add Billing</Button>
        </div>
      </div>
      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}
      <Card>
        {loading ? <Spinner /> : <Table columns={columns} data={filtered} emptyMessage="No service requests in Firestore." />}
      </Card>

      {/* Add Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Billing" size="lg">
        <div className="space-y-4">
          {addFormJSX}
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!form.customerName || !form.customerMobile || saving}>
              {saving ? 'Saving...' : 'Add Booking'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Status Modal */}
      <Modal isOpen={!!editTarget} onClose={() => setEditTarget(null)} title="Update Booking Status" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            <strong>{editTarget?.customerName}</strong> — {editTarget?.serviceType}
          </p>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Status</label>
            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={editStatus} onChange={e => setEditStatus(e.target.value)}>
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button onClick={handleEditSave} disabled={saving}>{saving ? 'Saving...' : 'Update Status'}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Booking" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete booking for <strong>{deleteTarget?.customerName}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Bookings;
