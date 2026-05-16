import React from 'react';
import { Users, Car, CreditCard, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Card from '../components/ui/Card';
import Badge, { getStatusVariant } from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import { useFirestore } from '../hooks/useFirestore';
import { getUsers, getServiceRequests, getEmployeeSummaries } from '../firebase/services';
import { monthlyRevenue, serviceStats } from '../data/dummyData';
import { User } from '../types/user';
import { ServiceRequest } from '../types/serviceRequest';
import { EmployeeSummary } from '../types/employeeSummary';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode; color: string; sub: string }> = ({ title, value, icon, color, sub }) => (
  <div className="premium-card p-6 relative overflow-hidden group">
    <div className="flex items-center justify-between mb-4 relative z-10">
      <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">{title}</span>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-500 group-hover:rotate-12 ${color}`}>{icon}</div>
    </div>
    <div className="relative z-10">
      <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
      <p className="text-xs font-semibold text-slate-400 mt-2 flex items-center gap-1">
        <TrendingUp size={12} className="text-emerald-500" />
        {sub}
      </p>
    </div>
    <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-slate-50 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700" />
  </div>
);

const Dashboard: React.FC = () => {
  const { data: users, loading: l1 } = useFirestore<User>(getUsers);
  const { data: requests, loading: l2 } = useFirestore<ServiceRequest>(getServiceRequests);
  const { data: summaries, loading: l4 } = useFirestore<EmployeeSummary>(getEmployeeSummaries);

  const isLoading = l1 || l2 || l4;
  const totalRevenue = requests.reduce((s, r) => s + (r.amount ?? 0), 0);
  const completedCount = requests.filter(r => r.status === 'COMPLETED').length;

  const topEmployees = Object.values(
    summaries
      .filter(s => s.periodType === 'MONTHLY')
      .reduce<Record<string, { name: string; totalJobs: number; totalRevenue: number }>>((acc, s) => {
        const key = s.employeeId;
        if (!acc[key]) acc[key] = { name: s.employeeName, totalJobs: 0, totalRevenue: 0 };
        acc[key].totalJobs += s.totalJobs ?? 0;
        acc[key].totalRevenue += s.totalRevenue ?? 0;
        return acc;
      }, {})
  ).sort((a, b) => b.totalJobs - a.totalJobs).slice(0, 5);

  if (isLoading) return <Spinner text="Fetching data from Firestore..." />;

  return (
    <div className="space-y-8 p-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Customers" value={String(users.length)} icon={<Users size={24} className="text-indigo-600" />} color="bg-indigo-50 shadow-inner" sub={`${users.filter(u => u.profileCompleted).length} active members`} />
        <StatCard title="Total Requests" value={String(requests.length)} icon={<Car size={24} className="text-emerald-600" />} color="bg-emerald-50 shadow-inner" sub={`${completedCount} orders completed`} />
        <StatCard title="Total Revenue" value={`₹${totalRevenue.toLocaleString()}`} icon={<CreditCard size={24} className="text-violet-600" />} color="bg-violet-50 shadow-inner" sub="Lifetime earnings" />
        <StatCard title="Pending" value={String(requests.filter(r => r.status === 'PENDING').length)} icon={<TrendingUp size={24} className="text-rose-600" />} color="bg-rose-50 shadow-inner" sub="Needs attention" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <Card title="Revenue Growth" className="xl:col-span-2">
          <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 600 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px' }}
                  itemStyle={{ fontWeight: 700, color: '#1e293b' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#colorRevenue)" strokeWidth={4} dot={{ r: 4, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Service Distribution">
          <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={serviceStats} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={8} dataKey="value" stroke="none">
                  {serviceStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} cornerRadius={8} />)}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Legend verticalAlign="bottom" iconType="circle" iconSize={8} wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 600, color: '#64748b' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <Card title="Recent Activity">
          {requests.length === 0
            ? <p className="text-sm text-slate-400 text-center py-10 font-medium italic">No activity yet.</p>
            : <div className="space-y-4">
                {requests.slice(0, 5).map(r => (
                  <div key={r.id} className="group flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 border border-transparent hover:border-slate-100">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 transition-transform duration-300 group-hover:scale-110">
                        <Car size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{r.customerName ?? 'Guest'}</p>
                        <p className="text-xs font-semibold text-slate-400">{r.serviceType ?? 'General Checkup'} · {typeof r.createdAt === 'string' ? r.createdAt : 'Just now'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-500 mb-1.5">{r.assignedEmployeeName ?? 'Waiting...'}</p>
                      <Badge label={r.status ?? 'PENDING'} variant={getStatusVariant(r.status ?? '')} />
                    </div>
                  </div>
                ))}
              </div>
          }
        </Card>

        <Card title="Performance Leaders">
          {topEmployees.length === 0
            ? <p className="text-sm text-slate-400 text-center py-10 font-medium italic">Establishing leaderboard...</p>
            : <div className="space-y-4">
                {topEmployees.map((e, i) => (
                  <div key={i} className="group flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-50 transition-all duration-300 border border-transparent hover:border-slate-100">
                    <div className={`w-12 h-12 ${i === 0 ? 'bg-amber-100 text-amber-600 shadow-amber-100' : 'bg-slate-100 text-slate-600'} rounded-2xl flex items-center justify-center font-bold text-lg shadow-lg transition-transform duration-300 group-hover:rotate-6`}>
                      {e.name?.charAt(0) ?? '?'}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800">{e.name ?? 'Staff'}</p>
                      <p className="text-xs font-semibold text-slate-400">{e.totalJobs} tasks completed</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-indigo-600">₹{e.totalRevenue.toLocaleString()}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">earnings</p>
                    </div>
                  </div>
                ))}
              </div>
          }
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
