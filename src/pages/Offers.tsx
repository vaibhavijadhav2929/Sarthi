import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getOffers, addOffer, deleteOffer, FirestoreOffer } from '../firebase/services';

interface OfferForm {
  title: string;
  code: string;
  discount: string;
  type: 'PERCENT' | 'FLAT';
  validTill: string;
}

const emptyForm: OfferForm = { title: '', code: '', discount: '', type: 'PERCENT', validTill: '' };

const Offers: React.FC = () => {
  const { data: offers, loading, error, refetch } = useFirestore<FirestoreOffer>(getOffers);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FirestoreOffer | null>(null);
  const [form, setForm] = useState<OfferForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAdd = async () => {
    setValidationError(null);
    
    if (!form.title.trim()) {
      setValidationError("Offer title is required");
      return;
    }
    if (!form.code.trim()) {
      setValidationError("Coupon code is required");
      return;
    }
    const discountNum = Number(form.discount);
    if (isNaN(discountNum) || discountNum <= 0) {
      setValidationError("Please enter a valid discount value greater than 0");
      return;
    }
    if (!form.validTill) {
      setValidationError("Please select an expiry date");
      return;
    }

    setSaving(true);
    try {
      await addOffer({
        title: form.title.trim(),
        code: form.code.trim().toUpperCase(),
        discount: discountNum,
        type: form.type,
        validTill: form.validTill,
        status: 'ACTIVE',
        createdAt: new Date().toLocaleString('en-IN'),
      });
      setModalOpen(false);
      setForm(emptyForm);
      refetch();
    } catch (err: any) {
      setValidationError(err.message || "Failed to create offer. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteOffer(deleteTarget.id);
    setSaving(false);
    setDeleteTarget(null);
    refetch();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => { setForm(emptyForm); setModalOpen(true); }}><Plus size={16} /> Create Offer</Button>
      </div>

      {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">⚠ {error}</p>}

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {offers.map(offer => (
            <Card key={offer.id}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{offer.title}</h3>
                  <span className="inline-block mt-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs font-mono rounded">{offer.code}</span>
                </div>
                <Badge label={offer.status} variant={offer.status === 'ACTIVE' ? 'success' : 'danger'} />
              </div>
              <p className="text-2xl font-bold text-gray-800">
                {offer.type === 'PERCENT' ? `${offer.discount}% OFF` : `₹${offer.discount} OFF`}
              </p>
              <p className="text-xs text-gray-400 mt-1">Valid till: {offer.validTill}</p>
              <div className="flex justify-end mt-4">
                <Button size="sm" variant="danger" onClick={() => setDeleteTarget(offer)}>
                  <Trash2 size={14} /> Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New Offer">
        <div className="space-y-4">
          {validationError && (
            <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm border border-red-100 animate-pulse">
              {validationError}
            </div>
          )}
          <Input label="Offer Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Summer Special" />
          <Input label="Coupon Code" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="e.g. SUMMER20" />
          <div className="flex gap-3">
            <div className="flex-1">
              <Input label="Discount Value" type="number" value={form.discount} onChange={e => setForm(p => ({ ...p, discount: e.target.value }))} placeholder="e.g. 20" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Type</label>
              <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as 'PERCENT' | 'FLAT' }))}>
                <option value="PERCENT">Percent %</option>
                <option value="FLAT">Flat ₹</option>
              </select>
            </div>
          </div>
          <Input label="Valid Till" type="date" value={form.validTill} onChange={e => setForm(p => ({ ...p, validTill: e.target.value }))} />
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving}>
              {saving ? 'Creating...' : 'Create Offer'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Offer" size="sm">
        <p className="text-sm text-gray-600 mb-6">
          Delete offer <strong>"{deleteTarget?.title}"</strong>? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>{saving ? 'Deleting...' : 'Delete'}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default Offers;
