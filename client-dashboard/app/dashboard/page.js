'use client';

import { useEffect, useState } from 'react';
import { analyticsAPI } from '@/lib/api';
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  DollarSign,
  Package,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [revenueTrend, setRevenueTrend] = useState([]);
  const [businessType, setBusinessType] = useState('product');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, trendRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        analyticsAPI.getRevenueTrend()
      ]);

      setDashboardData(dashboardRes.data.data);
      setBusinessType(dashboardRes.data.data.business_type);
      setRevenueTrend(trendRes.data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const stats = dashboardData?.daily_stats;
  const isService = businessType === 'service';

  const statCards = isService ? [
    {
      name: 'Total Projects',
      value: stats?.total_projects || 0,
      icon: Package,
      color: 'blue',
      change: '+12%'
    },
    {
      name: 'Active Projects',
      value: stats?.active_projects || 0,
      icon: Clock,
      color: 'yellow',
      change: '+5%'
    },
    {
      name: 'Revenue Today',
      value: `₦${parseFloat(stats?.total_revenue || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'green',
      change: '+18%'
    },
    {
      name: 'Deposits Received',
      value: `₦${parseFloat(stats?.deposits_received || 0).toLocaleString()}`,
      icon: CheckCircle,
      color: 'purple',
      change: '+8%'
    },
  ] : [
    {
      name: 'Total Orders',
      value: stats?.total_orders || 0,
      icon: ShoppingBag,
      color: 'blue',
      change: '+12%'
    },
    {
      name: 'Pending Orders',
      value: stats?.pending_orders || 0,
      icon: Clock,
      color: 'yellow',
      change: '+5%'
    },
    {
      name: 'Revenue Today',
      value: `₦${parseFloat(stats?.total_revenue || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'green',
      change: '+18%'
    },
    {
      name: 'Total Customers',
      value: dashboardData?.total_customers || 0,
      icon: Users,
      color: 'purple',
      change: '+8%'
    },
  ];

  const colorMap = {
    blue: 'from-blue-500 to-blue-600',
    yellow: 'from-yellow-500 to-yellow-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${colorMap[stat.color]} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-sm font-medium text-green-600">{stat.change}</span>
              </div>
              <h3 className="text-gray-600 text-sm font-medium mb-1">{stat.name}</h3>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Trend */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend (30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={revenueTrend}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#3b82f6" 
                fillOpacity={1} 
                fill="url(#colorRevenue)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Customers */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Customers</h3>
          <div className="space-y-4">
            {dashboardData?.top_customers?.slice(0, 5).map((customer, index) => (
              <div key={customer.phone} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{customer.name || 'Unknown'}</p>
                    <p className="text-sm text-gray-500">{customer.total_orders} orders</p>
                  </div>
                </div>
                <p className="font-semibold text-gray-900">₦{parseFloat(customer.total_spent).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recent {isService ? 'Projects' : 'Orders'}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">ID</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Customer</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody>
              {dashboardData?.recent_activity?.slice(0, 5).map((item) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">
                    {item.order_number || item.project_number}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-900">{item.customer_name}</td>
                  <td className="py-3 px-4 text-sm font-semibold text-gray-900">
                    ₦{parseFloat(item.total_amount).toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      item.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      item.status === 'confirmed' || item.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                      item.status === 'delivered' || item.status === 'completed' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}