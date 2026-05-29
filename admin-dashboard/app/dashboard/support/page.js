'use client';

import { useState, useEffect } from 'react';
import { adminAPI } from '@/lib/api';
import {
  MessageSquare,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Send,
  Tag
} from 'lucide-react';

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState([]);

  const loadTickets = () => {
    adminAPI.getSupportTickets()
      .then((res) => setTickets(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadTickets(); }, []);

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         ticket.client.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || ticket.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleSendReply = async (ticketId) => {
    if (!replyText.trim()) return;
    try {
      const res = await adminAPI.replyToTicket(ticketId, replyText);
      setTickets(res.data.data);
      const updated = res.data.data.find((t) => t.id === ticketId);
      if (updated) setSelectedTicket(updated);
      setReplyText('');
    } catch {
      alert('Failed to send reply');
    }
  };

  const handleCloseTicket = async (ticketId) => {
    try {
      const res = await adminAPI.updateTicketStatus(ticketId, 'resolved');
      setTickets(res.data.data);
      const updated = res.data.data.find((t) => t.id === ticketId);
      if (updated) setSelectedTicket(updated);
    } catch {
      alert('Failed to close ticket');
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-purple-100 text-purple-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <AlertCircle className="w-4 h-4 text-blue-600" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-purple-600" />;
      case 'resolved': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'closed': return <XCircle className="w-4 h-4 text-gray-600" />;
      default: return null;
    }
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
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Support Tickets</h1>
        <p className="text-gray-600 mt-1">Manage and respond to client support requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Tickets', value: tickets.length, color: 'blue' },
          { label: 'Open', value: tickets.filter(t => t.status === 'open').length, color: 'red' },
          { label: 'In Progress', value: tickets.filter(t => t.status === 'in_progress').length, color: 'purple' },
          { label: 'Resolved', value: tickets.filter(t => t.status === 'resolved').length, color: 'green' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
            <p className={`text-3xl font-bold ${
              stat.color === 'red' ? 'text-red-600' :
              stat.color === 'purple' ? 'text-purple-600' :
              stat.color === 'green' ? 'text-green-600' :
              'text-gray-900'
            }`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Main Layout - List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Tickets List */}
        <div className="lg:col-span-2 space-y-4">

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search tickets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-sm"
              />
            </div>
            <div className="flex space-x-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-sm"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-sm"
              >
                <option value="all">All Priority</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Ticket Cards */}
          <div className="space-y-3">
            {filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className={`bg-white rounded-xl shadow-sm border-2 p-4 cursor-pointer transition hover:shadow-md ${
                  selectedTicket?.id === ticket.id
                    ? 'border-purple-500'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <span className="text-xs font-mono text-gray-500">{ticket.id}</span>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                      {ticket.priority}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(ticket.status)}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <p className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">{ticket.subject}</p>
                <p className="text-xs text-gray-500 mb-2">{ticket.client}</p>

                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs">
                    <Tag className="w-3 h-3 mr-1" />
                    {ticket.category}
                  </span>
                  <span className="text-xs text-gray-500">
                    {ticket.messages.length} messages
                  </span>
                </div>

                <p className="text-xs text-gray-400 mt-2">
                  {new Date(ticket.updated_at).toLocaleString()}
                </p>
              </div>
            ))}

            {filteredTickets.length === 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No tickets found</p>
              </div>
            )}
          </div>
        </div>

        {/* Ticket Detail / Chat */}
        <div className="lg:col-span-3">
          {selectedTicket ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full min-h-[600px]">

              {/* Ticket Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-mono text-gray-500">{selectedTicket.id}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(selectedTicket.priority)}`}>
                        {selectedTicket.priority}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(selectedTicket.status)}`}>
                        {selectedTicket.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{selectedTicket.subject}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {selectedTicket.client} · {selectedTicket.category} · Opened {new Date(selectedTicket.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  {selectedTicket.status !== 'resolved' && (
                    <button
                      onClick={() => handleCloseTicket(selectedTicket.id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 p-6 space-y-4 overflow-y-auto">
                {selectedTicket.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[75%] ${message.sender === 'admin' ? 'order-2' : 'order-1'}`}>
                      <div className={`flex items-center space-x-2 mb-1 ${message.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold ${
                          message.sender === 'admin' ? 'bg-purple-600' : 'bg-blue-600'
                        }`}>
                          {message.name.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-gray-600">{message.name}</span>
                        <span className="text-xs text-gray-400">{message.time}</span>
                      </div>
                      <div className={`p-3 rounded-xl text-sm ${
                        message.sender === 'admin'
                          ? 'bg-purple-600 text-white rounded-tr-none'
                          : 'bg-gray-100 text-gray-900 rounded-tl-none'
                      }`}>
                        {message.text}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              {selectedTicket.status !== 'resolved' && (
                <div className="p-4 border-t border-gray-200">
                  <div className="flex items-end space-x-3">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply..."
                      rows="3"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none text-sm"
                    />
                    <button
                      onClick={() => handleSendReply(selectedTicket.id)}
                      disabled={!replyText.trim()}
                      className="p-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {selectedTicket.status === 'resolved' && (
                <div className="p-4 border-t border-gray-200 bg-green-50">
                  <div className="flex items-center justify-center space-x-2 text-green-700">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">This ticket has been resolved</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex items-center justify-center h-full min-h-[600px]">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Ticket</h3>
                <p className="text-gray-500">Click on a ticket to view the conversation</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}