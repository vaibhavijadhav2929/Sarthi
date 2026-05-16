import React, { useState } from 'react';
import { Search } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getServiceBills, ServiceBill } from '../firebase/services';

const Transactions: React.FC = () => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('ALL');
  const { data: bills, loading, error } = useFirestore<ServiceBill>(getServiceBills);

  const modes = ['ALL', ...Array.from(new Set(bills.map(b => b.paymentMode).filter(Boolean)))];

  const filtered = bills.filter(b => {
    const matchSearch =
      (b.customerName ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (b.employeeName ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (b.serviceType ?? '').toLowerCase().includes(search.toLowerCase());
    const matchMode = modeFilter === 'ALL' || b.paymentMode === modeFilter;
    return matchSearch && matchMode;
  });

  const totalAmount = filtered.reduce((sum, b) => sum + (b.amount ?? 0), 0);

  const columns: Column<ServiceBill>[] = [
    { key: 'createdAt', header: 'Date', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
    { key: 'customerName', header: 'Customer', render: (v) => String(v || '—') },
    { key: 'customerMobile', header: 'Mobile', render: (v) => String(v || '—') },
    { key: 'employeeName', header: 'Employee', render: (v) => String(v || '—') },
    { key: 'serviceType', header: 'Service', render: (v) => String(v || '—') },
    { key: 'amount', header: 'Amount', render: (v) => v != null ? `₹${v}` : '—' },
    { key: 'paymentMode', header: 'Mode', render: (v) => <Badge label={String(v || '—')} variant="info" /> },
    { key: 'pointsEarned', header: 'Points', render: (v) => v != null ? String(v) : '—' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search by customer, employee, service..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={modeFilter} onChange={e => setModeFilter(e.target.value)}>
          {modes.map(m => <option key={m} value={m}>{m === 'ALL' ? 'All Modes' : m}</option>)}
        </select>
        <span className="text-sm text-gray-500">{loading ? 'Fetching...' : `${filtered.length} records`}</span>
        {!loading && filtered.length > 0 && (
          <span className="text-sm font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
            Total: ₹{totalAmount.toLocaleString('en-IN')}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ Firestore error: {error}</p>}
      <Card>
        {loading ? <Spinner /> : <Table columns={columns} data={filtered} emptyMessage="No transactions in Firestore yet." />}
      </Card>
    </div>
  );
};

export default Transactions;
