'use client';

import { useEffect, useState } from 'react';
import { projectsAPI } from '@/lib/api';
import { Filter, CheckCircle, XCircle, DollarSign, Eye, Clock } from 'lucide-react';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [statusFilter]);

  const fetchProjects = async () => {
    try {
      const response = await projectsAPI.getAll(statusFilter);
      setProjects(response.data.data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (projectNumber) => {
    if (confirm('Start this project?')) {
      try {
        await projectsAPI.confirm(projectNumber);
        fetchProjects();
        alert('Project started successfully');
      } catch (error) {
        console.error('Failed to confirm project:', error);
        alert('Failed to start project');
      }
    }
  };

  const handleCancel = async (projectNumber) => {
    const reason = prompt('Reason for cancellation:');
    if (reason) {
      try {
        await projectsAPI.cancel(projectNumber, reason);
        fetchProjects();
        alert('Project cancelled');
      } catch (error) {
        console.error('Failed to cancel project:', error);
        alert('Failed to cancel project');
      }
    }
  };

  const handleMarkDepositPaid = async (projectNumber) => {
    if (confirm('Mark deposit as received?')) {
      try {
        await projectsAPI.markDepositPaid(projectNumber);
        fetchProjects();
        alert('Deposit payment recorded');
      } catch (error) {
        console.error('Failed to mark deposit as paid:', error);
        alert('Failed to record deposit payment');
      }
    }
  };

  const handleMarkPaid = async (projectNumber) => {
    if (confirm('Mark full payment as received?')) {
      try {
        await projectsAPI.markPaid(projectNumber);
        fetchProjects();
        alert('Payment recorded');
      } catch (error) {
        console.error('Failed to mark as paid:', error);
        alert('Failed to record payment');
      }
    }
  };

  const handleComplete = async (projectNumber) => {
    if (confirm('Mark this project as completed?')) {
      try {
        await projectsAPI.complete(projectNumber);
        fetchProjects();
        alert('Project marked as completed');
      } catch (error) {
        console.error('Failed to complete project:', error);
        alert('Failed to complete project');
      }
    }
  };

  const viewDetails = async (projectNumber) => {
    try {
      const response = await projectsAPI.getByNumber(projectNumber);
      setSelectedProject(response.data.data);
      setShowDetails(true);
    } catch (error) {
      console.error('Failed to fetch project details:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-blue-100 text-blue-800',
      review: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600 mt-1">Manage client projects</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center space-x-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          >
            <option value="">All Projects</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="review">In Review</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <span className="text-sm text-gray-600">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Projects Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Project ID</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Client</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Service</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Amount</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Deposit</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Status</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Payment</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Date</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {projects.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50">
                  <td className="py-4 px-6">
                    <span className="font-medium text-gray-900">{project.project_number}</span>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className="font-medium text-gray-900">{project.customer_name}</p>
                      <p className="text-sm text-gray-500">{project.customer_phone}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{project.service_name}</p>
                      {project.package_name && (
                        <p className="text-xs text-gray-500">{project.package_name}</p>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <p className="font-semibold text-gray-900">₦{parseFloat(project.total_amount).toLocaleString()}</p>
                  </td>
                  <td className="py-4 px-6">
                    <div>
                      <p className="text-sm text-gray-900">₦{parseFloat(project.deposit_amount || 0).toLocaleString()}</p>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        project.deposit_paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {project.deposit_paid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                      project.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                      project.payment_status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {project.payment_status}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-sm text-gray-600">{new Date(project.created_at).toLocaleDateString()}</p>
                    {project.deadline && (
                      <p className="text-xs text-gray-500">Due: {new Date(project.deadline).toLocaleDateString()}</p>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => viewDetails(project.project_number)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {project.status === 'pending' && (
                        <button
                          onClick={() => handleConfirm(project.project_number)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                          title="Start Project"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {!project.deposit_paid && (
                        <button
                          onClick={() => handleMarkDepositPaid(project.project_number)}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition"
                          title="Mark Deposit Paid"
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      )}
                      {project.deposit_paid && project.payment_status !== 'paid' && (
                        <button
                          onClick={() => handleMarkPaid(project.project_number)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                          title="Mark Fully Paid"
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      )}
                      {project.status === 'in_progress' && (
                        <button
                          onClick={() => handleComplete(project.project_number)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                          title="Mark Completed"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                      )}
                      {project.status !== 'cancelled' && project.status !== 'completed' && (
                        <button
                          onClick={() => handleCancel(project.project_number)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Cancel Project"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {projects.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No projects found</p>
            </div>
          )}
        </div>
      </div>

      {/* Project Details Modal */}
      {showDetails && selectedProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Project Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Project Info */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Project Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Project Number</p>
                    <p className="font-medium text-gray-900">{selectedProject.project_number}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Service</p>
                    <p className="font-medium text-gray-900">{selectedProject.service_name}</p>
                  </div>
                  {selectedProject.package_name && (
                    <div>
                      <p className="text-sm text-gray-600">Package</p>
                      <p className="font-medium text-gray-900">{selectedProject.package_name}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedProject.status)}`}>
                      {selectedProject.status.replace('_', ' ')}
                    </span>
                  </div>
                  {selectedProject.deadline && (
                    <div>
                      <p className="text-sm text-gray-600">Deadline</p>
                      <p className="font-medium text-gray-900">{new Date(selectedProject.deadline).toLocaleDateString()}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-600">Created</p>
                    <p className="font-medium text-gray-900">{new Date(selectedProject.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Client Info */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Client Information</h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium text-gray-900">{selectedProject.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <p className="font-medium text-gray-900">{selectedProject.customer_phone}</p>
                  </div>
                </div>
              </div>

              {/* Payment Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment Details</h3>
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Total Amount</span>
                    <span className="font-semibold text-gray-900">₦{parseFloat(selectedProject.total_amount).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Deposit (50%)</span>
                    <div className="text-right">
                      <span className="font-semibold text-gray-900">₦{parseFloat(selectedProject.deposit_amount || 0).toLocaleString()}</span>
                      <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        selectedProject.deposit_paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {selectedProject.deposit_paid ? 'Paid' : 'Pending'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                    <span className="text-gray-600">Payment Status</span>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                      selectedProject.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                      selectedProject.payment_status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {selectedProject.payment_status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Requirements */}
              {selectedProject.requirements && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Requirements</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-700 whitespace-pre-wrap">{selectedProject.requirements}</p>
                  </div>
                </div>
              )}

              {/* Milestones */}
              {selectedProject.milestones && selectedProject.milestones.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Milestones</h3>
                  <div className="space-y-3">
                    {selectedProject.milestones.map((milestone) => (
                      <div key={milestone.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          milestone.status === 'completed' ? 'bg-green-500' : 'bg-gray-300'
                        }`}>
                          {milestone.status === 'completed' && (
                            <CheckCircle className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{milestone.name}</p>
                          {milestone.description && (
                            <p className="text-sm text-gray-600 mt-1">{milestone.description}</p>
                          )}
                        </div>
                        {milestone.completed_at && (
                          <span className="text-xs text-gray-500">
                            {new Date(milestone.completed_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedProject.notes && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Notes</h3>
                  <p className="text-gray-600 bg-gray-50 p-3 rounded-lg">{selectedProject.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}