import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, TrendingUp, Wrench, CreditCard, Star } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Table, { Column } from '../components/ui/Table';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getEmployees, getEmployeeSummariesByEmployee, getPerformanceLogs, getAssignedJobs, PerformanceLog, AssignedJob } from '../firebase/services';
import { Employee } from '../types/employee';
import { EmployeeSummary } from '../types/employeeSummary';

const EmployeeDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: employees, loading: loadingEmp } = useFirestore<Employee>(getEmployees);
  const { data: summaries, loading: loadingSum } = useFirestore<EmployeeSummary>(
    () => getEmployeeSummariesByEmployee(id!)
  );
  const { data: perfLogs, loading: loadingLogs } = useFirestore<PerformanceLog>(
    () => getPerformanceLogs(id!)
  );
  const { data: assignedJobs, loading: loadingJobs } = useFirestore<AssignedJob>(
    () => getAssignedJobs(id!)
  );

  const employee = employees.find(e => e.id === id);

  if (loadingEmp) return <Spinner />;

  if (!employee) return (
    <div className="text-center py-20 text-gray-400">
      <p>Employee not found in Firestore.</p>
      <Button variant="ghost" onClick={() => navigate('/employees')} className="mt-4">Go back</Button>
    </div>
  );

  const displayName = employee.fullName || '—';

  // Aggregate from summaries
  const monthly = summaries.filter(s => s.periodType === 'MONTHLY');
  const totalJobs = monthly.reduce((s, r) => s + (r.totalJobs || 0), 0);
  const totalIncentive = monthly.reduce((s, r) => s + (r.totalIncentive || 0), 0);

  // Service breakdown from performanceLogs
  const serviceBreakdown: Record<string, { count: number; revenue: number }> = {};
  for (const log of perfLogs) {
    const key = log.serviceType || 'Other';
    if (!serviceBreakdown[key]) serviceBreakdown[key] = { count: 0, revenue: 0 };
    serviceBreakdown[key].count += log.jobCount || 1;
    serviceBreakdown[key].revenue += log.amount || 0;
  }

  const totalEarned = perfLogs.reduce((s, l) => s + (l.amount || 0), 0);
  const totalPoints = perfLogs.reduce((s, l) => s + (l.pointsGeneratedForCustomer || 0), 0);

  const logColumns: Column<PerformanceLog>[] = [
    { key: 'createdAt', header: 'Date', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
    { key: 'serviceType', header: 'Service', render: (v) => String(v || '—') },
    { key: 'vehicleNumber', header: 'Vehicle', render: (v) => String(v || '—') },
    { key: 'amount', header: 'Amount', render: (v) => `₹${v ?? 0}` },
    { key: 'paymentMode', header: 'Payment', render: (v) => String(v || '—') },
    { key: 'jobCount', header: 'Jobs', render: (v) => String(v ?? 1) },
    { key: 'pointsGeneratedForCustomer', header: 'Points', render: (v) => String(v ?? 0) },
    {
      key: 'isFieldJob', header: 'Field Job',
      render: (v) => <Badge label={v ? 'Yes' : 'No'} variant={v ? 'info' : 'default'} />
    },
  ];

  const summaryColumns: Column<EmployeeSummary>[] = [
    { key: 'periodKey', header: 'Period' },
    { key: 'periodType', header: 'Type', render: (v) => <Badge label={String(v)} variant={v === 'MONTHLY' ? 'info' : 'default'} /> },
    { key: 'totalJobs', header: 'Jobs' },
    { key: 'totalRevenue', header: 'Revenue', render: (v) => `₹${v}` },
    { key: 'totalIncentive', header: 'Incentive', render: (v) => `₹${v}` },
    { key: 'updatedAt', header: 'Updated At', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate('/employees')}>
        <ArrowLeft size={16} /> Back to Employees
      </Button>

      {/* Profile */}
      <Card>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 text-2xl font-bold">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-gray-800">{displayName}</h2>
              <Badge label={employee.active ? 'Active' : 'Inactive'} variant={employee.active ? 'success' : 'danger'} />
              {employee.incentiveEligible && <Badge label="Incentive Eligible" variant="info" />}
            </div>
            <p className="text-sm text-gray-500 mb-4">
              {employee.role || '—'} · Code: {employee.employeeCode || '—'} · Joined: {employee.joiningDate || '—'}
            </p>
            <div className="flex flex-wrap gap-4">
              {employee.mobileNumber && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={14} className="text-gray-400" />{employee.mobileNumber}
                </div>
              )}
              {(employee.baseSalary ?? 0) > 0 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CreditCard size={14} className="text-gray-400" />Base Salary: ₹{employee.baseSalary}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <Wrench size={16} className="text-blue-500" />
            <p className="text-xs text-gray-500">Total Tasks Done</p>
          </div>
          <p className="text-2xl font-bold text-gray-800">{perfLogs.length}</p>
          <p className="text-xs text-gray-400 mt-1">from performanceLogs</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <CreditCard size={16} className="text-green-500" />
            <p className="text-xs text-gray-500">Total Earned</p>
          </div>
          <p className="text-2xl font-bold text-gray-800">₹{totalEarned}</p>
          <p className="text-xs text-gray-400 mt-1">all time</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-purple-500" />
            <p className="text-xs text-gray-500">Monthly Incentive</p>
          </div>
          <p className="text-2xl font-bold text-green-600">₹{totalIncentive}</p>
          <p className="text-xs text-gray-400 mt-1">{totalJobs} jobs this month</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <Star size={16} className="text-yellow-500" />
            <p className="text-xs text-gray-500">Points Generated</p>
          </div>
          <p className="text-2xl font-bold text-yellow-600">{totalPoints}</p>
          <p className="text-xs text-gray-400 mt-1">for customers</p>
        </Card>
      </div>

      {/* Service Breakdown */}
      {Object.keys(serviceBreakdown).length > 0 && (
        <Card title="Service Breakdown">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {Object.entries(serviceBreakdown).map(([service, data]) => (
              <div key={service} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">{service}</p>
                <p className="text-lg font-bold text-blue-600">{data.count} jobs</p>
                <p className="text-xs text-gray-400">₹{data.revenue} earned</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Assigned Jobs — from admin bookings */}
      <Card title={`Assigned Jobs (${assignedJobs.length})`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm text-gray-500">
            {loadingJobs ? 'Fetching...' : `${assignedJobs.length} jobs assigned from admin`}
          </span>
        </div>
        {loadingJobs ? <Spinner /> : (
          <Table
            columns={[
              { key: 'assignedAt', header: 'Assigned At', render: (v) => typeof v === 'string' ? v : (typeof v === 'object' && v && 'seconds' in v ? new Date((v as any).seconds * 1000).toLocaleDateString('en-IN') : '—') },
              { key: 'customerName', header: 'Customer', render: (v) => String(v || '—') },
              { key: 'customerMobile', header: 'Mobile', render: (v) => String(v || '—') },
              { key: 'serviceType', header: 'Service', render: (v) => String(v || '—') },
              {
                key: 'status', header: 'Status',
                render: (v) => <Badge label={String(v || '—')} variant={v === 'COMPLETED' ? 'success' : v === 'PENDING' ? 'warning' : 'info'} />
              },
            ] as import('../components/ui/Table').Column<AssignedJob>[]}
            data={assignedJobs}
            emptyMessage="No jobs assigned yet."
          />
        )}
      </Card>

      {/* Performance Logs — actual completed tasks */}
      <Card title={`Completed Tasks (${perfLogs.length})`}>
        <div className="flex items-center gap-2 mb-3">
          <Wrench size={15} className="text-blue-500" />
          <span className="text-sm text-gray-500">
            {loadingLogs ? 'Fetching...' : `${perfLogs.length} tasks from Firestore`}
          </span>
        </div>
        {loadingLogs
          ? <Spinner />
          : <Table columns={logColumns} data={perfLogs} emptyMessage="No performance logs found." />
        }
      </Card>

      {/* Monthly Summaries */}
      <Card title="Monthly Summaries">
        {loadingSum
          ? <Spinner />
          : <Table columns={summaryColumns} data={summaries} emptyMessage="No summaries found." />
        }
      </Card>
    </div>
  );
};

export default EmployeeDetails;
