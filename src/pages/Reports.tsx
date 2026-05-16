import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import Card from '../components/ui/Card';
import { monthlyRevenue, serviceStats, transactions } from '../data/dummyData';

const Reports: React.FC = () => {
  const totalRevenue = transactions.filter(t => t.status === 'SUCCESS').reduce((s, t) => s + t.amount, 0);
  const totalBookings = monthlyRevenue.reduce((s, m) => s + m.bookings, 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><p className="text-sm text-gray-500">Total Revenue</p><p className="text-2xl font-bold text-gray-800 mt-1">₹{totalRevenue.toLocaleString()}</p></Card>
        <Card><p className="text-sm text-gray-500">Total Bookings</p><p className="text-2xl font-bold text-gray-800 mt-1">{totalBookings}</p></Card>
        <Card><p className="text-sm text-gray-500">Avg. Monthly Revenue</p><p className="text-2xl font-bold text-gray-800 mt-1">₹{Math.round(totalRevenue / 7).toLocaleString()}</p></Card>
      </div>

      {/* Monthly Revenue Bar Chart */}
      <Card title="Monthly Revenue & Bookings">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyRevenue}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar yAxisId="left" dataKey="revenue" fill="#3b82f6" name="Revenue (₹)" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="right" dataKey="bookings" fill="#10b981" name="Bookings" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Trend Line */}
      <Card title="Revenue Trend">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={monthlyRevenue}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => [`₹${v}`, 'Revenue']} />
            <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Top Services */}
      <Card title="Top Services by Volume">
        <div className="space-y-3">
          {serviceStats.map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-sm text-gray-600 w-36">{s.name}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${s.value}%` }} />
              </div>
              <span className="text-sm font-medium text-gray-700 w-10 text-right">{s.value}%</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default Reports;
