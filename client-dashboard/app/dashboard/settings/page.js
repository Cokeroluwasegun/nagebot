'use client';

import { useEffect, useState } from 'react';
import { businessAPI } from '@/lib/api';
import { Save, Building, Phone, Mail, MapPin, Clock, Globe, AlertCircle, CheckCircle } from 'lucide-react';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  
  const [formData, setFormData] = useState({
    business_name: '',
    business_type: 'product',
    business_phone: '',
    business_email: '',
    business_address: '',
    business_hours: '',
    portfolio_url: ''
  });

  useEffect(() => {
    fetchBusinessConfig();
    fetchWhatsAppStatus();
  }, []);

  const fetchBusinessConfig = async () => {
    try {
      const response = await businessAPI.getConfig();
      setFormData(response.data.data);
    } catch (error) {
      console.error('Failed to fetch business config:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWhatsAppStatus = async () => {
    try {
      const response = await businessAPI.getWhatsAppStatus();
      setWhatsappStatus(response.data.data);
    } catch (error) {
      console.error('Failed to fetch WhatsApp status:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await businessAPI.updateConfig(formData);
      
      // Update localStorage user data
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      user.business_name = formData.business_name;
      user.business_type = formData.business_type;
      user.phone = formData.business_phone;
      localStorage.setItem('user', JSON.stringify(user));

      setMessage({ type: 'success', text: 'Settings saved successfully!' });
      
      // Reload page after 1 second to update sidebar
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Manage your business information and preferences</p>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center space-x-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* WhatsApp Status */}
      {whatsappStatus && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">WhatsApp Bot Status</h2>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-3 h-3 rounded-full ${whatsappStatus.connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <div>
                <p className="font-medium text-gray-900">
                  {whatsappStatus.connected ? 'Connected' : 'Disconnected'}
                </p>
                <p className="text-sm text-gray-600">
                  {whatsappStatus.phone || 'No phone connected'}
                </p>
              </div>
            </div>
            {whatsappStatus.last_message && (
              <div className="text-right">
                <p className="text-sm text-gray-600">Last activity</p>
                <p className="text-sm font-medium text-gray-900">
                  {new Date(whatsappStatus.last_message).toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Business Information */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Business Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Building className="w-4 h-4" />
                <span>Business Name</span>
              </label>
              <input
                type="text"
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <span>Business Type</span>
              </label>
              <select
                value={formData.business_type}
                onChange={(e) => setFormData({ ...formData, business_type: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                required
              >
                <option value="product">Product-based (Shop, Retail, Electronics)</option>
                <option value="service">Service-based (Agency, Consulting, Design)</option>
              </select>
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Phone className="w-4 h-4" />
                <span>Business Phone</span>
              </label>
              <input
                type="tel"
                value={formData.business_phone}
                onChange={(e) => setFormData({ ...formData, business_phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="+234801XXXXXXX"
                required
              />
              <p className="text-sm text-gray-500 mt-1">This is your WhatsApp Business number</p>
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Mail className="w-4 h-4" />
                <span>Business Email</span>
              </label>
              <input
                type="email"
                value={formData.business_email}
                onChange={(e) => setFormData({ ...formData, business_email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="contact@business.com"
              />
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <MapPin className="w-4 h-4" />
                <span>Business Address</span>
              </label>
              <textarea
                value={formData.business_address}
                onChange={(e) => setFormData({ ...formData, business_address: e.target.value })}
                rows="2"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="45 Allen Avenue, Ikeja, Lagos"
              />
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Clock className="w-4 h-4" />
                <span>Business Hours</span>
              </label>
              <input
                type="text"
                value={formData.business_hours}
                onChange={(e) => setFormData({ ...formData, business_hours: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="Mon-Sat: 9AM-7PM, Sun: Closed"
              />
            </div>

            {formData.business_type === 'service' && (
              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                  <Globe className="w-4 h-4" />
                  <span>Portfolio URL (Optional)</span>
                </label>
                <input
                  type="url"
                  value={formData.portfolio_url || ''}
                  onChange={(e) => setFormData({ ...formData, portfolio_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="https://yourportfolio.com"
                />
                <p className="text-sm text-gray-500 mt-1">Share your portfolio with potential clients</p>
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>

      {/* Additional Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mt-6">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">Important Notes</h3>
            <ul className="space-y-1 text-sm text-blue-800">
              <li>• Changes to business phone will affect WhatsApp bot connection</li>
              <li>• Business type changes may affect available features</li>
              <li>• Your WhatsApp bot will automatically reflect these changes</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}