import React, { useState, useEffect } from 'react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import { seedAllData } from '../firebase/seed';
import {
  getServicePricing, updateServicePricing, ServicePricing,
  getServiceIntervals, updateServiceIntervals, ServiceIntervals,
} from '../firebase/services';

const Settings: React.FC = () => {
  // ── Service Pricing ──────────────────────────────────────────────────────
  const [pricing, setPricing] = useState<ServicePricing>({});
  const [loadingPricing, setLoadingPricing] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingSaved, setPricingSaved] = useState(false);

  useEffect(() => {
    getServicePricing().then(data => { setPricing(data); setLoadingPricing(false); });
  }, []);

  const handleSavePricing = async () => {
    setSavingPricing(true);
    await updateServicePricing({ ...pricing, updatedAt: new Date().toLocaleString('en-IN') });
    setSavingPricing(false);
    setPricingSaved(true);
    setTimeout(() => setPricingSaved(false), 2000);
  };

  // ── Service Intervals ────────────────────────────────────────────────────
  const [intervals, setIntervals] = useState<ServiceIntervals>({});
  const [loadingIntervals, setLoadingIntervals] = useState(true);
  const [savingIntervals, setSavingIntervals] = useState(false);
  const [intervalsSaved, setIntervalsSaved] = useState(false);

  useEffect(() => {
    getServiceIntervals().then(data => { setIntervals(data); setLoadingIntervals(false); });
  }, []);

  const handleSaveIntervals = async () => {
    setSavingIntervals(true);
    await updateServiceIntervals({ ...intervals, updatedAt: new Date().toLocaleString('en-IN') });
    setSavingIntervals(false);
    setIntervalsSaved(true);
    setTimeout(() => setIntervalsSaved(false), 2000);
  };

  // ── Seed ─────────────────────────────────────────────────────────────────
  const [seeding, setSeeding] = useState(false);
  const [seeded, setSeeded] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    await seedAllData();
    setSeeding(false);
    setSeeded(true);
    setTimeout(() => setSeeded(false), 3000);
  };

  const numField = (label: string, key: keyof ServicePricing, state: ServicePricing, setter: React.Dispatch<React.SetStateAction<ServicePricing>>) => (
    <Input
      label={label}
      type="number"
      value={String(state[key] ?? '')}
      onChange={e => setter(p => ({ ...p, [key]: Number(e.target.value) }))}
      placeholder="0"
    />
  );

  const intervalField = (label: string, key: keyof ServiceIntervals, state: ServiceIntervals, setter: React.Dispatch<React.SetStateAction<ServiceIntervals>>) => (
    <Input
      label={label}
      type="number"
      value={String(state[key] ?? '')}
      onChange={e => setter(p => ({ ...p, [key]: Number(e.target.value) }))}
      placeholder="0"
    />
  );

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Service Pricing */}
      <Card title="Service Pricing (servicePricing/active)">
        {loadingPricing ? <Spinner /> : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {numField('Consultation Charge (₹)', 'consultationCharge', pricing, setPricing)}
              {numField('Inspection Charge (₹)', 'inspectionCharge', pricing, setPricing)}
              {numField('Puncture Repair Charge (₹)', 'punctureRepairCharge', pricing, setPricing)}
              {numField('Nitrogen Fill Charge (₹)', 'nitrogenFillCharge', pricing, setPricing)}
              {numField('Tyre Checkup Charge (₹)', 'tyreCheckupCharge', pricing, setPricing)}
              {numField('Tyre Rotation Charge (₹)', 'tyreRotationCharge', pricing, setPricing)}
              {numField('Wheel Alignment Base Charge (₹)', 'wheelAlignmentBaseCharge', pricing, setPricing)}
              {numField('Other Service Charge (₹)', 'otherServiceCharge', pricing, setPricing)}
            </div>
            <div className="grid grid-cols-3 gap-4">
              {numField('Business Start Hour', 'businessStartHour', pricing, setPricing)}
              {numField('Business End Hour', 'businessEndHour', pricing, setPricing)}
              {numField('Slot Interval (min)', 'slotIntervalMinutes', pricing, setPricing)}
              {numField('Max Appointments/Slot', 'maxAppointmentsPerSlot', pricing, setPricing)}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSavePricing} disabled={savingPricing}>
                {savingPricing ? 'Saving...' : pricingSaved ? '✓ Saved!' : 'Save Pricing'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Service Intervals */}
      <Card title="Service Intervals (serviceIntervals/default)">
        {loadingIntervals ? <Spinner /> : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {intervalField('Oil Change (km)', 'oilChangeKm', intervals, setIntervals)}
              {intervalField('Tyre Change (km)', 'tyreChangeKm', intervals, setIntervals)}
              {intervalField('Tyre Rotation (km)', 'tyreRotationKm', intervals, setIntervals)}
              {intervalField('Wheel Alignment (km)', 'wheelAlignmentKm', intervals, setIntervals)}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveIntervals} disabled={savingIntervals}>
                {savingIntervals ? 'Saving...' : intervalsSaved ? '✓ Saved!' : 'Save Intervals'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Seed */}
      <Card title="Firestore Data">
        <p className="text-sm text-gray-500 mb-4">Push dummy data to Firestore once to populate all collections.</p>
        <Button variant="secondary" onClick={handleSeed} disabled={seeding}>
          {seeding ? 'Seeding...' : seeded ? '✓ Data Seeded!' : '🔥 Seed Dummy Data to Firestore'}
        </Button>
      </Card>
    </div>
  );
};

export default Settings;
