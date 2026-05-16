import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { getWalletRechargeConfigForEdit, updateWalletRechargeConfig, RechargePlan, WalletRechargeConfig as IWalletRechargeConfig } from '../firebase/services';

interface PlanForm {
  amount: string;
  bonus: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeTextColor: string;
  backgroundColor: string;
  primaryTextColor: string;
}

const emptyPlanForm: PlanForm = {
  amount: '', bonus: '', title: '', subtitle: '', badge: '',
  badgeTextColor: '#FFFFFF', backgroundColor: '#E8F5E9', primaryTextColor: '#2E7D32'
};

const WalletRechargeConfig: React.FC = () => {
  const [config, setConfig] = useState<IWalletRechargeConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [form, setForm] = useState<PlanForm>(emptyPlanForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    const data = await getWalletRechargeConfigForEdit();
    setConfig(data);
    setLoading(false);
  };

  const handleAddPlan = async () => {
    if (!form.amount || !form.bonus || !form.title) return;
    setSaving(true);

    const newPlan: RechargePlan = {
      amount: Number(form.amount),
      bonus: Number(form.bonus),
      title: form.title,
      subtitle: form.subtitle,
      badge: form.badge,
      badgeTextColor: form.badgeTextColor,
      backgroundColor: form.backgroundColor,
      primaryTextColor: form.primaryTextColor,
      active: true,
    };

    if (editIndex !== null && config) {
      // Update existing plan
      const updatedPlans = [...config.plans];
      updatedPlans[editIndex] = newPlan;
      await updateWalletRechargeConfig({ ...config, plans: updatedPlans });
      setEditIndex(null);
    } else if (config) {
      // Add new plan
      const updatedPlans = [...config.plans, newPlan];
      await updateWalletRechargeConfig({ ...config, plans: updatedPlans });
    }

    setSaving(false);
    setAddOpen(false);
    setForm(emptyPlanForm);
    fetchConfig();
  };

  const handleDeletePlan = async () => {
    if (deleteIndex === null || !config) return;
    setSaving(true);

    const updatedPlans = config.plans.filter((_, idx) => idx !== deleteIndex);
    await updateWalletRechargeConfig({ ...config, plans: updatedPlans });

    setSaving(false);
    setDeleteIndex(null);
    fetchConfig();
  };

  const openEditPlan = (index: number) => {
    if (!config) return;
    const plan = config.plans[index];
    setForm({
      amount: String(plan.amount),
      bonus: String(plan.bonus),
      title: plan.title,
      subtitle: plan.subtitle,
      badge: plan.badge,
      badgeTextColor: plan.badgeTextColor,
      backgroundColor: plan.backgroundColor,
      primaryTextColor: plan.primaryTextColor,
    });
    setEditIndex(index);
    setAddOpen(true);
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Wallet Recharge Plans</h2>
        <Button onClick={() => { setForm(emptyPlanForm); setEditIndex(null); setAddOpen(true); }}>
          <Plus size={16} /> Add Plan
        </Button>
      </div>

      {config && config.plans.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {config.plans.map((plan, idx) => (
            <div
              key={idx}
              className="rounded-lg p-4 text-white relative overflow-hidden"
              style={{ backgroundColor: plan.backgroundColor }}
            >
              <div className="absolute top-2 right-2 flex gap-1">
                <button
                  onClick={() => openEditPlan(idx)}
                  className="p-1 bg-white/20 hover:bg-white/30 rounded transition-colors"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => setDeleteIndex(idx)}
                  className="p-1 bg-white/20 hover:bg-white/30 rounded transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="relative z-10">
                <div className="mb-3">
                  <h4 className="font-bold text-lg">{plan.title}</h4>
                  <p className="text-xs opacity-90">{plan.subtitle}</p>
                </div>
                <span
                  className="inline-block px-2 py-1 rounded text-xs font-semibold mb-3"
                  style={{ backgroundColor: plan.badgeTextColor, color: plan.backgroundColor }}
                >
                  {plan.badge}
                </span>
                <div className="mt-4">
                  <p className="text-3xl font-bold">₹{plan.amount}</p>
                  <p className="text-sm opacity-90 mt-1">Get ₹{plan.amount + plan.bonus} in wallet</p>
                  <p className="text-xs opacity-75 mt-2">+₹{plan.bonus} bonus</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <p className="text-center text-gray-500 py-8">No recharge plans configured. Add one to get started.</p>
        </Card>
      )}

      {/* Add/Edit Plan Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title={editIndex !== null ? 'Edit Recharge Plan' : 'Add Recharge Plan'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (₹)" type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="e.g. 500" />
            <Input label="Bonus (₹)" type="number" value={form.bonus} onChange={e => setForm(p => ({ ...p, bonus: e.target.value }))} placeholder="e.g. 100" />
          </div>
          <Input label="Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Pay Rs 500" />
          <Input label="Subtitle" value={form.subtitle} onChange={e => setForm(p => ({ ...p, subtitle: e.target.value }))} placeholder="e.g. Get Rs 600 in wallet" />
          <Input label="Badge Text" value={form.badge} onChange={e => setForm(p => ({ ...p, badge: e.target.value }))} placeholder="e.g. Rs 100 FREE" />
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Background Color</label>
              <input type="color" value={form.backgroundColor} onChange={e => setForm(p => ({ ...p, backgroundColor: e.target.value }))} className="h-10 rounded border border-gray-300" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Badge Color</label>
              <input type="color" value={form.badgeTextColor} onChange={e => setForm(p => ({ ...p, badgeTextColor: e.target.value }))} className="h-10 rounded border border-gray-300" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Text Color</label>
              <input type="color" value={form.primaryTextColor} onChange={e => setForm(p => ({ ...p, primaryTextColor: e.target.value }))} className="h-10 rounded border border-gray-300" />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAddPlan} disabled={!form.amount || !form.bonus || !form.title || saving}>
              {saving ? 'Saving...' : editIndex !== null ? 'Update Plan' : 'Add Plan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={deleteIndex !== null} onClose={() => setDeleteIndex(null)} title="Delete Plan" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete this recharge plan? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteIndex(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeletePlan} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default WalletRechargeConfig;
