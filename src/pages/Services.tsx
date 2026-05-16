import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Package, Tag, Calculator, ShieldCheck, Info, Wrench } from 'lucide-react';
import Card from '../components/ui/Card';
import Table, { Column } from '../components/ui/Table';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Spinner from '../components/ui/Spinner';
import { getServicePricingData, updateServicePrice, deleteService, ServicePricingData } from '../firebase/services';

interface ServiceForm {
  serviceName: string;
  price: string;
  partNumber: string;
  description: string;
  openingQty: string;
  hsnSac: string;
  taxRate: string;
  integratedTax: string;
  centralTax: string;
  stateTax: string;
  cess: string;
  type: 'service' | 'pos';
}

const emptyForm: ServiceForm = {
  serviceName: '',
  price: '',
  partNumber: '',
  description: '',
  openingQty: '0',
  hsnSac: '',
  taxRate: 'None',
  integratedTax: '0',
  centralTax: '0',
  stateTax: '0',
  cess: '0',
  type: 'service'
};

const Services: React.FC = () => {
  const [services, setServices] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editService, setEditService] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [activeTab, setActiveTab] = useState<'service' | 'pos'>('service');

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    setLoading(true);
    const data = await getServicePricingData();
    setServices(data);
    setLoading(false);
  };

  const handleAdd = async () => {
    if (!form.serviceName || !form.price) return;
    setSaving(true);

    try {
      if (editService && editService.serviceName !== form.serviceName) {
        await deleteService(editService.serviceName, editService.type);
      }

      // Store full object for rich services
      await updateServicePrice(form.serviceName, {
        ...form,
        price: Number(form.price),
        openingQty: Number(form.openingQty),
        updatedAt: new Date().toLocaleString('en-IN')
      } as any);

      setAddOpen(false);
      setEditService(null);
      setActiveTab(form.type); // Switch tab to the type just added
      setForm(emptyForm);
      fetchServices();
    } catch (e) {
      console.error(e);
      alert("Error saving service");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteService(deleteTarget.name, deleteTarget.type);
    setSaving(false);
    setDeleteTarget(null);
    fetchServices();
  };

  const openEdit = (item: any) => {
    setEditService(item);
    setForm({
      ...emptyForm,
      ...item,
      serviceName: item.name,
      price: String(item.price || 0),
      openingQty: String(item.openingQty || 0)
    });
    setAddOpen(true);
  };

  const serviceColumns: Column<any>[] = [
    {
      key: 'srno',
      header: 'SR. NO',
      render: (_, __, index) => <span className="font-bold text-slate-400 text-[10px]">{index + 1}</span>
    },
    {
      key: 'name',
      header: 'ITEM / SERVICE NAME',
      render: (v, row) => (
        <div className="flex flex-col">
          <span className="font-bold text-slate-800 text-sm tracking-tight">{String(v)}</span>
          {row.partNumber && <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">PN: {row.partNumber}</span>}
        </div>
      )
    },
    {
      key: 'qty',
      header: 'STOCK',
      render: (_, row) => (
        <span className={`font-bold text-xs ${row.type === 'pos' ? 'text-emerald-600' : 'text-slate-300'}`}>
          {row.type === 'pos' ? (row.openingQty || '0') : '—'}
        </span>
      )
    },
    { key: 'price', header: 'PRICE', render: (v) => <span className="font-black text-indigo-600 text-sm">₹{typeof v === 'object' ? v.price : v}</span> },
    {
      key: 'actions',
      header: 'ACTIONS',
      render: (_, row) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-all"><Pencil size={14} /></button>
          <button onClick={() => setDeleteTarget(row)} className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-all"><Trash2 size={14} /></button>
        </div>
      )
    },
  ];

  if (loading) return <Spinner />;

  const allItems = Object.entries(services).map(([name, data]: [string, any]) => ({
    id: name,
    name,
    ...(typeof data === 'object' ? data : { price: data, type: 'service' })
  }));

  const filteredItems = allItems.filter(item => item.type === activeTab);
  const serviceCount = allItems.filter(i => i.type === 'service').length;
  const posCount = allItems.filter(i => i.type === 'pos').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Management</h2>
          <p className="text-sm text-slate-500 font-medium">Control your labor services and POS stock</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            className="border-2 border-amber-100 text-amber-700 font-bold hover:bg-amber-50"
            onClick={() => { setForm({ ...emptyForm, type: 'pos' }); setEditService(null); setAddOpen(true); setActiveTab('pos'); }}
          >
            <Package size={16} /> Add POS Service
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-100 font-bold"
            onClick={() => { setForm({ ...emptyForm, type: 'service' }); setEditService(null); setAddOpen(true); setActiveTab('service'); }}
          >
            <Plus size={16} /> Add Service
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-[18px] w-fit">
        <button
          onClick={() => setActiveTab('service')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-[14px] text-xs font-black transition-all duration-300 ${activeTab === 'service' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Wrench size={14} /> Services
          <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${activeTab === 'service' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-200 text-slate-500'}`}>{serviceCount}</span>
        </button>
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-[14px] text-xs font-black transition-all duration-300 ${activeTab === 'pos' ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Package size={14} /> POS Inventory
          <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${activeTab === 'pos' ? 'bg-amber-50 text-amber-600' : 'bg-slate-200 text-slate-500'}`}>{posCount}</span>
        </button>
      </div>

      <Card className="border-none shadow-xl shadow-slate-200/50 overflow-hidden rounded-[24px]">
        <Table
          columns={serviceColumns}
          data={filteredItems}
          emptyMessage={`No ${activeTab === 'pos' ? 'inventory items' : 'labor services'} found.`}
        />
      </Card>

      {/* Add/Edit Rich Service Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title={editService ? 'Modify Details' : `Register ${form.type === 'pos' ? 'POS Item' : 'Service'}`}
        size={form.type === 'pos' ? 'md' : 'lg'}
      >
        <div className="space-y-6 py-1">

          {form.type === 'pos' ? (
            /* Simplified POS Form */
            <div className="space-y-5">
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 mb-2">
                <Tag size={20} className="text-amber-500 shrink-0 mt-1" />
                <div>
                  <h4 className="text-sm font-bold text-amber-900 tracking-tight">Quick POS Entry</h4>
                  <p className="text-[11px] font-medium text-amber-700/80 leading-relaxed">
                    Create a simple item for your POS billing. Only name and price are required.
                  </p>
                </div>
              </div>
              <Input
                label="Service Name *"
                value={form.serviceName}
                onChange={e => setForm(p => ({ ...p, serviceName: e.target.value }))}
                placeholder="e.g. Engine Oil"
              />
              <Input
                label="Service Price (₹) *"
                type="number"
                value={form.price}
                onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                placeholder="0.00"
              />
            </div>
          ) : (
            /* Advanced Service Form */
            <>
              {/* Section 1: Item Identification & Inventory */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-indigo-600 border-b border-slate-100 pb-2">
                    <Tag size={16} />
                    <h4 className="text-[10px] font-black uppercase tracking-widest">Item Details</h4>
                  </div>
                  <Input
                    label="Item Name *"
                    value={form.serviceName}
                    onChange={e => setForm(p => ({ ...p, serviceName: e.target.value }))}
                    placeholder="e.g. Synthetic Engine Oil"
                  />
                  <Input
                    label="Item Part Number"
                    value={form.partNumber}
                    onChange={e => setForm(p => ({ ...p, partNumber: e.target.value }))}
                    placeholder="PN-9920-X"
                  />
                  <div className="space-y-1">
                    <label className="text-[12px] font-bold text-slate-500 ml-1">Item Description</label>
                    <textarea
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all min-h-[70px] resize-none"
                      value={form.description}
                      onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                      placeholder="Detailed specifications..."
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-emerald-600 border-b border-slate-100 pb-2">
                    <Package size={16} />
                    <h4 className="text-[10px] font-black uppercase tracking-widest">Inventory & Pricing</h4>
                  </div>
                  <Input
                    label="Sales Price (₹) *"
                    type="number"
                    value={form.price}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                    placeholder="0.00"
                  />
                  <Input
                    label="Opening Quantity"
                    type="number"
                    value={form.openingQty}
                    onChange={e => setForm(p => ({ ...p, openingQty: e.target.value }))}
                    placeholder="Current stock level"
                  />
                  <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex gap-3">
                    <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-[10px] font-medium text-blue-700 leading-normal">
                      Opening quantity tracks inventory for POS items. For labor services, leave at 0.
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 2: GST Details */}
              <div className="space-y-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-2 text-amber-600 border-b border-slate-100 pb-2">
                  <Calculator size={16} />
                  <h4 className="text-[10px] font-black uppercase tracking-widest">GST & Tax Details</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input label="HSN/SAC" value={form.hsnSac} onChange={e => setForm(p => ({ ...p, hsnSac: e.target.value }))} placeholder="9987" />
                  <div>
                    <label className="text-[12px] font-bold text-slate-500 ml-1">Tax Rate</label>
                    <select
                      className="w-full mt-1 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-indigo-500 transition-all"
                      value={form.taxRate}
                      onChange={e => setForm(p => ({ ...p, taxRate: e.target.value }))}
                    >
                      <option>None</option>
                      <option>5%</option>
                      <option>12%</option>
                      <option>18%</option>
                      <option>28%</option>
                    </select>
                  </div>
                  <Input label="Integrated Tax" type="number" value={form.integratedTax} onChange={e => setForm(p => ({ ...p, integratedTax: e.target.value }))} />
                  <Input label="Central Tax" type="number" value={form.centralTax} onChange={e => setForm(p => ({ ...p, centralTax: e.target.value }))} />
                  <Input label="State Tax" type="number" value={form.stateTax} onChange={e => setForm(p => ({ ...p, stateTax: e.target.value }))} />
                  <Input label="Cess" type="number" value={form.cess} onChange={e => setForm(p => ({ ...p, cess: e.target.value }))} />
                </div>
              </div>
            </>
          )}

          <div className="flex gap-4 justify-end pt-4 border-t border-slate-100">
            <Button variant="secondary" className="px-6 font-bold text-sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              className={`px-10 font-black shadow-lg text-sm ${form.type === 'pos' ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-100' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'}`}
              onClick={handleAdd}
              disabled={!form.serviceName || !form.price || saving}
            >
              {saving ? 'Processing...' : editService ? 'Update' : `Create ${form.type === 'pos' ? 'POS Item' : 'Service'}`}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Confirmation" size="sm">
        <div className="text-center space-y-4 py-2">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto">
            <Trash2 size={32} />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-lg">Are you sure?</h3>
            <p className="text-sm text-slate-500 font-medium px-4">
              You are about to delete <strong>"{deleteTarget?.name}"</strong>. This action will remove it from your billing catalog.
            </p>
          </div>
          <div className="flex gap-3 justify-center pt-2">
            <Button variant="secondary" className="font-bold px-6" onClick={() => setDeleteTarget(null)}>No, Keep it</Button>
            <Button variant="danger" className="font-bold px-8" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Yes, Delete'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Services;
