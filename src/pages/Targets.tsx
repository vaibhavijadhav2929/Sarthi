import React, { useState } from 'react';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { employees } from '../data/dummyData';

interface Target {
  employeeId: string;
  monthlyTarget: number;
  incentivePercent: number;
}

const Targets: React.FC = () => {
  const [targets, setTargets] = useState<Target[]>(
    employees.map(e => ({ employeeId: e.id, monthlyTarget: 50, incentivePercent: 10 }))
  );

  const updateTarget = (id: string, field: keyof Omit<Target, 'employeeId'>, value: number) => {
    setTargets(prev => prev.map(t => t.employeeId === id ? { ...t, [field]: value } : t));
  };

  const [saved, setSaved] = useState(false);
  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="space-y-6">
      <Card title="Monthly Targets & Incentives">
        <div className="space-y-4">
          {employees.map(emp => {
            const target = targets.find(t => t.employeeId === emp.id)!;
            return (
              <div key={emp.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-700">{emp.name}</p>
                  <p className="text-xs text-gray-400">{emp.role}</p>
                </div>
                <Input
                  label="Monthly Target (services)"
                  type="number"
                  value={String(target.monthlyTarget)}
                  onChange={e => updateTarget(emp.id, 'monthlyTarget', Number(e.target.value))}
                />
                <Input
                  label="Incentive %"
                  type="number"
                  value={String(target.incentivePercent)}
                  onChange={e => updateTarget(emp.id, 'incentivePercent', Number(e.target.value))}
                />
                <div className="text-sm text-gray-600">
                  <p>Current: <span className="font-semibold">{emp.totalServices ?? 0} services</span></p>
                  <p className={(emp.totalServices ?? 0) >= target.monthlyTarget ? 'text-green-600 font-medium' : 'text-orange-500'}>
                    {(emp.totalServices ?? 0) >= target.monthlyTarget ? '✓ Target Met' : `${target.monthlyTarget - (emp.totalServices ?? 0)} remaining`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-end mt-6">
          <Button onClick={handleSave}>{saved ? '✓ Saved!' : 'Save Targets'}</Button>
        </div>
      </Card>
    </div>
  );
};

export default Targets;
