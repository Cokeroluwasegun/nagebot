'use client';

import { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '@/lib/api';
import {
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  Wifi,
  WifiOff,
  Server,
  Database,
  Cpu,
  HardDrive,
  Clock,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

export default function MonitoringPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [systemHealth, setSystemHealth] = useState(null);
  const [whatsappBots, setWhatsappBots] = useState([]);
  const [errorLogs, setErrorLogs] = useState([]);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const res = await adminAPI.getMonitoring();
      setSystemHealth(res.data.data.systemHealth);
      setWhatsappBots(res.data.data.whatsappBots);
      setErrorLogs(res.data.data.errorLogs);
      setLastRefresh(new Date());
      setError('');
    } catch {
      setError('Failed to load monitoring data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const connectedBots = whatsappBots.filter((b) => b.status === 'connected').length;
  const disconnectedBots = whatsappBots.filter((b) => b.status === 'disconnected').length;
  const errorBots = whatsappBots.filter((b) => b.status === 'error').length;

  const getStatusIcon = (status) => {
    if (status === 'online' || status === 'connected') return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (status === 'offline' || status === 'disconnected' || status === 'error') return <XCircle className="w-5 h-5 text-red-600" />;
    return <AlertCircle className="w-5 h-5 text-yellow-600" />;
  };

  const getStatusColor = (status) => {
    if (status === 'online' || status === 'connected') return 'bg-green-100 text-green-800';
    if (status === 'offline' || status === 'disconnected' || status === 'error') return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const getLogColor = (level) => {
    if (level === 'error') return 'bg-red-50 border-red-200 text-red-800';
    if (level === 'warning') return 'bg-yellow-50 border-yellow-200 text-yellow-800';
    return 'bg-blue-50 border-blue-200 text-blue-800';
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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Monitoring</h1>
          <p className="text-gray-600 mt-1">Real-time system health and WhatsApp bot status</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center space-x-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg">{error}</div>}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-blue-900">Last updated: {lastRefresh.toLocaleTimeString()}</span>
        </div>
        <span className="text-sm text-blue-700">Auto-refresh every 30 seconds</span>
      </div>

      {systemHealth && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {[
            { icon: Server, label: 'API Server', key: 'api', color: 'text-blue-600', sub: `${systemHealth.api.response_time}ms avg` },
            { icon: Database, label: 'Database', key: 'database', color: 'text-green-600', sub: `${systemHealth.database.connections} connections` },
            { icon: Activity, label: 'WhatsApp', key: 'whatsapp_service', color: 'text-purple-600', sub: `${systemHealth.whatsapp_service.messages} msgs today` },
            { icon: HardDrive, label: 'Storage', key: 'storage', color: 'text-orange-600', sub: `${systemHealth.storage.total}GB total` },
            { icon: Cpu, label: 'CPU Usage', key: 'cpu', color: 'text-red-600', sub: 'Node process' },
            { icon: TrendingUp, label: 'Memory', key: 'memory', color: 'text-indigo-600', sub: `${systemHealth.memory.total}GB heap` }
          ].map(({ icon: Icon, label, key, color, sub }) => (
            <div key={key} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <Icon className={`w-8 h-8 ${color}`} />
                {getStatusIcon(systemHealth[key].status)}
              </div>
              <p className="text-sm text-gray-600 mb-1">{label}</p>
              <p className="text-lg font-bold text-gray-900">
                {key === 'cpu' ? `${systemHealth[key].usage}%` :
                 key === 'memory' ? `${systemHealth[key].used}GB` :
                 key === 'storage' ? `${systemHealth[key].used}GB` :
                 `${systemHealth[key].uptime}%`}
              </p>
              <p className="text-xs text-gray-500">{sub}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-sm text-gray-600 mb-1">Connected Bots</p>
          <p className="text-3xl font-bold text-green-600">{connectedBots}</p>
          <Wifi className="w-6 h-6 text-green-600 mt-2" />
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-sm text-gray-600 mb-1">Disconnected</p>
          <p className="text-3xl font-bold text-red-600">{disconnectedBots}</p>
          <WifiOff className="w-6 h-6 text-red-600 mt-2" />
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-sm text-gray-600 mb-1">Error State</p>
          <p className="text-3xl font-bold text-red-600">{errorBots}</p>
          <AlertCircle className="w-6 h-6 text-red-600 mt-2" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border mb-8 overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">WhatsApp Bot Status</h3>
        </div>
        {whatsappBots.length === 0 ? (
          <p className="p-6 text-gray-500">No clients configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {['Client', 'Phone', 'Status', 'Last Message', 'Messages Today', 'Uptime'].map((h) => (
                    <th key={h} className="text-left py-3 px-6 text-sm font-semibold text-gray-900">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {whatsappBots.map((bot) => (
                  <tr key={bot.id} className="hover:bg-gray-50">
                    <td className="py-3 px-6 font-medium">{bot.client}</td>
                    <td className="py-3 px-6 text-sm text-gray-600">{bot.phone}</td>
                    <td className="py-3 px-6">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(bot.status)}`}>
                        {bot.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-sm text-gray-600">{bot.last_message}</td>
                    <td className="py-3 px-6 font-semibold">{bot.messages_today}</td>
                    <td className="py-3 px-6">{bot.uptime}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Event Logs</h3>
        </div>
        <div className="p-6 space-y-3">
          {errorLogs.map((log) => (
            <div key={log.id} className={`p-4 border rounded-lg ${getLogColor(log.level)}`}>
              <div className="flex justify-between mb-2">
                <span className="text-xs font-semibold uppercase">{log.level} · {log.client}</span>
                <span className="text-xs">{log.timestamp}</span>
              </div>
              <p className="font-medium">{log.message}</p>
              <p className="text-sm mt-1">{log.details}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
