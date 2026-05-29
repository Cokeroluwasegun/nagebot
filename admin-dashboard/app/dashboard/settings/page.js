'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import {
  Save,
  Shield,
  Bell,
  Globe,
  Lock,
  DollarSign,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('general');

  const [generalSettings, setGeneralSettings] = useState({
    platform_name: 'SME Ops AI',
    support_email: 'support@smeops.ai',
    platform_url: 'http://localhost:3001',
    timezone: 'Africa/Lagos',
    currency: 'NGN'
  });

  const [billingSettings, setBillingSettings] = useState({
    starter_price: 10000,
    growth_price: 25000,
    enterprise_price: 100000,
    payment_due_days: 7,
    auto_suspend_days: 14,
    trial_days: 14
  });

  const [notificationSettings, setNotificationSettings] = useState({
    email_new_client: true,
    email_payment_received: true,
    email_payment_overdue: true,
    email_bot_offline: true,
    email_support_ticket: true,
    sms_alerts: false
  });

  const [securitySettings, setSecuritySettings] = useState({
    admin_password: '',
    confirm_password: '',
    session_timeout: '24',
    two_factor: false
  });

  useEffect(() => {
    adminAPI.getSettings()
      .then((res) => {
        const { general, billing, notifications } = res.data.data;
        if (general) setGeneralSettings(general);
        if (billing) setBillingSettings(billing);
        if (notifications) setNotificationSettings(notifications);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const showSuccess = (text) => {
    setMessage({ type: 'success', text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.saveSettings('general', generalSettings);
      showSuccess('General settings saved!');
    } catch {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBilling = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.saveSettings('billing', billingSettings);
      showSuccess('Billing settings saved!');
    } catch {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.saveSettings('notifications', notificationSettings);
      showSuccess('Notification preferences saved!');
    } catch {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSecurity = async (e) => {
    e.preventDefault();
    if (securitySettings.admin_password && securitySettings.admin_password !== securitySettings.confirm_password) {
      setMessage({ type: 'error', text: 'Passwords do not match!' });
      return;
    }
    setMessage({ type: 'info', text: 'Update ADMIN_PASSWORD in backend/.env to change API access.' });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'billing', label: 'Billing', icon: DollarSign },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Settings</h1>
        <p className="text-gray-600 mt-1">Platform settings saved to database</p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center space-x-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' :
          message.type === 'error' ? 'bg-red-50 text-red-800 border border-red-200' :
          'bg-blue-50 text-blue-800 border border-blue-200'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="flex space-x-1 bg-gray-100 rounded-xl p-1 mb-8">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'general' && (
        <form onSubmit={handleSaveGeneral}>
          <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
            <h2 className="text-xl font-semibold flex items-center space-x-2">
              <Globe className="w-5 h-5 text-purple-600" />
              <span>General Settings</span>
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['platform_name', 'Platform Name'],
                ['support_email', 'Support Email'],
                ['platform_url', 'Platform URL'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                  <input
                    type="text"
                    value={generalSettings[key]}
                    onChange={(e) => setGeneralSettings({ ...generalSettings, [key]: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
                <select
                  value={generalSettings.timezone}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                >
                  <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                <select
                  value={generalSettings.currency}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, currency: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                >
                  <option value="NGN">NGN</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" disabled={saving} className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-lg disabled:opacity-50">
                <Save className="w-5 h-5" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'billing' && (
        <form onSubmit={handleSaveBilling}>
          <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
            <h2 className="text-xl font-semibold flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-purple-600" />
              <span>Billing Plans</span>
            </h2>
            <div className="grid grid-cols-3 gap-4">
              {[
                ['starter_price', 'Starter (₦)'],
                ['growth_price', 'Growth (₦)'],
                ['enterprise_price', 'Enterprise (₦)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
                  <input
                    type="number"
                    value={billingSettings[key]}
                    onChange={(e) => setBillingSettings({ ...billingSettings, [key]: parseInt(e.target.value, 10) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" disabled={saving} className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-lg disabled:opacity-50">
                <Save className="w-5 h-5" />
                <span>{saving ? 'Saving...' : 'Save Plans'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'notifications' && (
        <form onSubmit={handleSaveNotifications}>
          <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
            <h2 className="text-xl font-semibold flex items-center space-x-2">
              <Bell className="w-5 h-5 text-purple-600" />
              <span>Notifications</span>
            </h2>
            {Object.entries(notificationSettings).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <p className="font-medium text-gray-900">{key.replace(/_/g, ' ')}</p>
                <button
                  type="button"
                  onClick={() => setNotificationSettings({ ...notificationSettings, [key]: !value })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full ${value ? 'bg-purple-600' : 'bg-gray-300'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${value ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            ))}
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-3 rounded-lg disabled:opacity-50">
                <Save className="w-5 h-5" />
                <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'security' && (
        <form onSubmit={handleSaveSecurity}>
          <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
            <h2 className="text-xl font-semibold flex items-center space-x-2">
              <Shield className="w-5 h-5 text-purple-600" />
              <span>Security</span>
            </h2>
            <p className="text-sm text-gray-600">
              Admin API access uses <code className="bg-gray-100 px-1 rounded">ADMIN_PASSWORD</code> in backend/.env
              (must match <code className="bg-gray-100 px-1 rounded">NEXT_PUBLIC_ADMIN_PASSWORD</code> in admin-dashboard).
            </p>
            <div className="flex justify-end">
              <button type="submit" className="px-8 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">
                View Instructions
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
