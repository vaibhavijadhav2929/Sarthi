import React, { useState } from 'react';
import { Plus, Trash2, TrendingUp, TrendingDown, Zap } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getWalletTransactions, addWalletTransaction, deleteWalletTransaction, getWalletRechargeConfig, WalletRechargeConfig, getUsers, updateUser } from '../firebase/services';
import { WalletTransaction } from '../types/walletTransaction';
import { User } from '../types/user';

interface WalletForm {
  userId: string;
  customerMobile: string;
  customerName: string;
  amount: string;
  description: string;
}

const emptyForm: WalletForm = { userId: '', customerMobile: '', customerName: '', amount: '', description: '' };

const Wallet: React.FC = () => {
  const { data: transactions, loading, error, refetch } = useFirestore<WalletTransaction & { userId: string }>(getWalletTransactions);
  const { data: users } = useFirestore<User>(getUsers);
  const [rechargeConfig, setRechargeConfig] = useState<WalletRechargeConfig | null>(null);
  const [loadingRecharge, setLoadingRecharge] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<(WalletTransaction & { userId: string }) | null>(null);
  const [form, setForm] = useState<WalletForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  React.useEffect(() => {
    const fetchRechargeConfig = async () => {
      const config = await getWalletRechargeConfig();
      setRechargeConfig(config);
      setLoadingRecharge(false);
    };
    fetchRechargeConfig();
  }, []);

  // Credit types: RECHARGE, REFERRAL_BONUS (money added to wallet)
  // Debit types: SERVICE_PAYMENT (money spent from wallet)
  const CREDIT_TYPES = ['RECHARGE', 'REFERRAL_BONUS', 'CREDIT', 'BONUS'];
  const DEBIT_TYPES = ['SERVICE_PAYMENT', 'DEBIT', 'PAYMENT'];

  const totalCredit = transactions.filter(t => CREDIT_TYPES.includes(t.type)).reduce((sum, t) => sum + (t.amount ?? 0), 0);
  const totalDebit = transactions.filter(t => DEBIT_TYPES.includes(t.type)).reduce((sum, t) => sum + (t.amount ?? 0), 0);
  const netBalance = totalCredit - totalDebit;

  const filteredCustomers = users.filter(u => {
    const name = (u.fullName || u.name || '').toLowerCase();
    const mobile = (u.mobileNumber || u.mobile || '').toLowerCase();
    const search = customerSearch.toLowerCase();
    return name.includes(search) || mobile.includes(search);
  });

  const handleCustomerSelect = (customer: User) => {
    setForm(p => ({
      ...p,
      userId: customer.id,
      customerMobile: customer.mobileNumber || customer.mobile || '',
      customerName: customer.fullName || customer.name || '',
    }));
    setCustomerSearch('');
  };

  const handleAdd = async () => {
    if (!form.userId || !form.amount || !form.description) {
      alert("Please fill all details and select a customer.");
      return;
    }
    setSaving(true);
    try {
      const amount = Number(form.amount);
      if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        setSaving(false);
        return;
      }
      
      // Add transaction with type RECHARGE (same as Android app)
      await addWalletTransaction({
        userId: form.userId,
        amount: amount,
        description: form.description,
        type: 'RECHARGE',
        status: 'COMPLETED',
        createdAt: new Date().toLocaleString('en-IN'),
      });
      
      // Update customer's bonusBalance (ADD, not subtract)
      const currentBalance = users.find(u => u.id === form.userId)?.bonusBalance ?? 0;
      const newBalance = currentBalance + amount;
      await updateUser(form.userId, { bonusBalance: newBalance });
      
      alert("Transaction added successfully!");
      setAddOpen(false);
      setForm(emptyForm);
      refetch();
    } catch (err) {
      console.error("Error adding wallet transaction:", err);
      alert("Failed to save transaction. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteWalletTransaction(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  const columns: Column<WalletTransaction & { userId: string }>[] = [
    { key: 'userId', header: 'Customer', render: (v) => {
      const customer = users.find(u => u.id === v);
      return <span className="text-sm text-gray-700">{customer?.fullName || customer?.name || String(v)}</span>;
    }},
    { key: 'description', header: 'Description', render: (v) => String(v || '—') },
    {
      key: 'type' as const, header: 'Type',
      render: (v): React.ReactNode => {
        return (
          <div className="flex items-center gap-1">
            <TrendingUp size={14} className="text-blue-600" />
            <Badge label={String(v || 'RECHARGE')} variant="info" />
          </div>
        );
      }
    },
    { key: 'amount', header: 'Amount', render: (v) => <span className="text-blue-600 font-semibold">+₹{typeof v === 'number' ? v : 0}</span> },
    { key: 'status', header: 'Status', render: (v) => <Badge label={String(v || '—')} variant={v === 'COMPLETED' ? 'success' : 'warning'} /> },
    { key: 'createdAt', header: 'Date', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(row)}>
          <Trash2 size={14} className="text-red-500" />
        </Button>
      )
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Recharge / Bonus</p>
              <p className="text-2xl font-bold text-green-600">₹{totalCredit}</p>
            </div>
            <TrendingUp size={32} className="text-green-100" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Spent</p>
              <p className="text-2xl font-bold text-red-600">₹{totalDebit}</p>
            </div>
            <TrendingDown size={32} className="text-red-100" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Net Balance</p>
              <p className={`text-2xl font-bold ${netBalance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>₹{netBalance}</p>
            </div>
            <div className="text-4xl font-bold text-blue-100">₹</div>
          </div>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Wallet</h2>
        <div className="flex gap-2">
          <Button onClick={() => window.location.href = '/wallet/recharge-config'} variant="secondary">
            <Zap size={16} /> Manage Plans
          </Button>
          <Button onClick={() => { setForm(emptyForm); setAddOpen(true); }}>
            <Plus size={16} /> Add Transaction
          </Button>
        </div>
      </div>

      {/* Recharge Plans Section */}
      <div className="mt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Zap size={20} className="text-yellow-600" />
          Wallet Recharge Plans
        </h3>
        {loadingRecharge ? (
          <Spinner />
        ) : !rechargeConfig || rechargeConfig.plans.length === 0 ? (
          <Card>
            <p className="text-center text-gray-500 py-4">No recharge plans available</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {rechargeConfig.plans.map((plan, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setForm(p => ({
                    ...p,
                    amount: String(plan.amount + plan.bonus),
                    description: `Wallet Recharge - ${plan.title}`,
                  }));
                  setAddOpen(true);
                }}
                className="group relative rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer text-left overflow-hidden border border-white/20"
                style={{ 
                  background: `linear-gradient(135deg, ${plan.backgroundColor}, ${plan.backgroundColor}dd)`,
                  color: plan.primaryTextColor || 'white'
                }}
              >
                {/* Decorative background circle */}
                <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-white/10 group-hover:scale-150 transition-transform duration-700" />
                
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-extrabold text-sm uppercase tracking-wider opacity-90">{plan.title}</h4>
                      <p className="text-[10px] font-medium opacity-75">{plan.subtitle}</p>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter"
                      style={{ backgroundColor: plan.badgeTextColor, color: plan.backgroundColor }}
                    >
                      {plan.badge}
                    </span>
                  </div>
                  
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black">₹{plan.amount}</span>
                    <span className="text-[10px] font-bold opacity-80">Pay</span>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <p className="text-[11px] font-bold flex items-center justify-between">
                      <span>Wallet Credit:</span>
                      <span className="text-sm font-black">₹{plan.amount + plan.bonus}</span>
                    </p>
                    <p className="text-[9px] font-medium opacity-75 mt-0.5 text-right">
                      Incl. ₹{plan.bonus} bonus
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}

      <Card>
        {loading ? <Spinner /> : <Table columns={columns} data={transactions} emptyMessage="No wallet transactions found." />}
      </Card>

      {/* Add Transaction Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Wallet Transaction" size="lg">
        <div className="space-y-4">
          {/* Customer Dropdown with Search */}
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
                  filteredCustomers.map(customer => (
                    <button
                      key={customer.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault(); // Prevent input from losing focus immediately
                        handleCustomerSelect(customer);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm border-b border-gray-100 last:border-b-0 cursor-pointer"
                    >
                      <div className="font-medium text-gray-800">{customer.fullName || customer.name}</div>
                      <div className="text-xs text-gray-500">{customer.mobileNumber || customer.mobile}</div>
                    </button>
                  ))
                )}
              </div>
            )}
            {form.customerName && !customerSearch && (
              <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
                <div className="font-medium">{form.customerName}</div>
                <div className="text-xs text-blue-600">{form.customerMobile}</div>
              </div>
            )}
          </div>

          <Input label="Amount (₹)" type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="e.g. 500" />
          <Input label="Description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="e.g. Wallet Recharge" />
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!form.userId || !form.amount || !form.description || saving}>
              {saving ? 'Saving...' : 'Add Transaction'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Transaction" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete transaction of <strong>₹{deleteTarget?.amount}</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Wallet;
