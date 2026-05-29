'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import {
  DollarSign,
  CreditCard,
  Calendar,
  Download,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  Filter
} from 'lucide-react';

export default function BillingPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBilling = () => {
    adminAPI.getBilling()
      .then((res) => setInvoices(res.data.data.invoices))
      .catch(() => setError('Failed to load billing data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBilling(); }, []);

  const totalRevenue = invoices.filter((i) => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
  const pendingAmount = invoices.filter((i) => i.status === 'pending').reduce((s, i) => s + i.amount, 0);
  const overdueAmount = invoices.filter((i) => i.status === 'overdue').reduce((s, i) => s + i.amount, 0);

  const filteredInvoices = invoices.filter(
    (i) => statusFilter === 'all' || i.status === statusFilter
  );

  const handleMarkPaid = async (invoice) => {
    try {
      const res = await adminAPI.markInvoicePaid(invoice.dbId || invoice.id);
      setInvoices(res.data.data.invoices);
    } catch {
      alert('Failed to mark invoice as paid');
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'paid') return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (status === 'pending') return <Clock className="w-5 h-5 text-yellow-600" />;
    return <XCircle className="w-5 h-5 text-red-600" />;
  };

  const getStatusColor = (status) => {
    if (status === 'paid') return 'bg-green-100 text-green-800';
    if (status === 'pending') return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Billing & Invoices</h1>
        <p className="text-gray-600 mt-1">Subscription invoices generated from your clients</p>
      </div>

      {error && <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <DollarSign className="w-6 h-6 text-green-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Paid Revenue</h3>
          <p className="text-3xl font-bold">₦{totalRevenue.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <Clock className="w-6 h-6 text-yellow-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Pending</h3>
          <p className="text-3xl font-bold">₦{pendingAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <XCircle className="w-6 h-6 text-red-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Overdue</h3>
          <p className="text-3xl font-bold text-red-600">₦{overdueAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <CreditCard className="w-6 h-6 text-blue-600 mb-3" />
          <h3 className="text-gray-600 text-sm mb-1">Total Invoices</h3>
          <p className="text-3xl font-bold">{invoices.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border p-4 mb-6">
        <div className="flex items-center space-x-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg outline-none"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <p className="text-center py-12 text-gray-500">No invoices yet. Add clients first.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Invoice', 'Client', 'Plan', 'Period', 'Amount', 'Due', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="text-left py-4 px-6 text-sm font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredInvoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="py-4 px-6 font-mono text-sm">{invoice.id}</td>
                    <td className="py-4 px-6 font-medium">{invoice.client}</td>
                    <td className="py-4 px-6">{invoice.plan}</td>
                    <td className="py-4 px-6 text-sm text-gray-600">{invoice.period}</td>
                    <td className="py-4 px-6 font-semibold">₦{invoice.amount.toLocaleString()}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        {new Date(invoice.due_date).toLocaleDateString()}
                      </div>
                      {invoice.paid_date && (
                        <p className="text-xs text-green-600">Paid: {new Date(invoice.paid_date).toLocaleDateString()}</p>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(invoice.status)}
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                          {invoice.status}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex space-x-2">
                        {invoice.status !== 'paid' && (
                          <button
                            onClick={() => handleMarkPaid(invoice)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                            title="Mark as paid"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg opacity-50 cursor-not-allowed"
                          title="PDF export coming soon"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        {invoice.status !== 'paid' && (
                          <button
                            className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg opacity-50 cursor-not-allowed"
                            title="Email reminders coming soon"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
