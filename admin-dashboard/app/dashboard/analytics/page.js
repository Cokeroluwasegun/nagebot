'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { TrendingUp, Users, DollarSign, ShoppingBag, Activity } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState('30');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    adminAPI.getAnalytics(dateRange)
      .then((res) => setData(res.data.data))
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [dateRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    );
  }

  if (error || !data) {
    return <div className="p-8 text-red-600">{error || 'No data'}</div>;
  }

  const { revenueData, clientActivityData, planDistribution, businessTypeData, topClientsData, kpis } = data;
  const currentMrr = kpis.currentMrr;
  const prevMrr = revenueData.length > 1 ? revenueData[revenueData.length - 2].mrr : currentMrr;
  const mrrGrowth = prevMrr ? (((currentMrr - prevMrr) / prevMrr) * 100).toFixed(1) : '0';

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="text-gray-600 mt-1">Live data from your database</p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">This year</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <DollarSign className="w-6 h-6 text-purple-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Monthly Revenue (MRR)</h3>
          <p className="text-2xl font-bold">₦{currentMrr.toLocaleString()}</p>
          <p className="text-sm text-green-600 mt-1">{mrrGrowth}% vs prior</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <Users className="w-6 h-6 text-blue-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Total Clients</h3>
          <p className="text-2xl font-bold">{kpis.totalClients}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <ShoppingBag className="w-6 h-6 text-green-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Orders ({dateRange}d)</h3>
          <p className="text-2xl font-bold">{kpis.totalOrders.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <Activity className="w-6 h-6 text-orange-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Messages ({dateRange}d)</h3>
          <p className="text-2xl font-bold">{kpis.totalMessages.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">MRR Snapshot</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v) => `₦${v.toLocaleString()}`} />
              <Area type="monotone" dataKey="mrr" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">New Clients by Month</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="new_clients" name="New Clients" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">Platform Activity</h3>
          {clientActivityData.length === 0 ? (
            <p className="text-gray-500">No activity in this period yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={clientActivityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="messages" stroke="#3b82f6" strokeWidth={2} />
                <Line type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="customers" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">Plan Distribution</h3>
          {planDistribution.length === 0 ? (
            <p className="text-gray-500">No clients yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={planDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}>
                    {planDistribution.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {planDistribution.map((plan) => (
                  <div key={plan.name} className="flex justify-between text-sm">
                    <span>{plan.name}</span>
                    <span className="font-semibold">{plan.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">Top Clients by Revenue</h3>
          {topClientsData.length === 0 ? (
            <p className="text-gray-500">No client revenue yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topClientsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" width={130} />
                <Tooltip formatter={(v) => `₦${v.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-6">Business Type</h3>
          {businessTypeData.length === 0 ? (
            <p className="text-gray-500">No clients yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={businessTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90}>
                  {businessTypeData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
