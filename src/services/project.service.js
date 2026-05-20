const db = require('../db/queries');

class ProjectService {
    async createProject(customer, serviceId, serviceName, packageId, packageName, totalAmount, requirements, deadline = null, notes = null) {
        try {
            const projectNumber = await db.getNextProjectNumber();

            const depositPercentage = parseInt(process.env.DEPOSIT_PERCENTAGE || 50);
            const depositAmount = (totalAmount * depositPercentage) / 100;

            const project = await db.createProject({
                project_number: projectNumber,
                customer_id: customer.id,
                customer_name: customer.name,
                customer_phone: customer.phone,
                service_id: serviceId,
                service_name: serviceName,
                package_id: packageId,
                package_name: packageName,
                total_amount: totalAmount,
                deposit_amount: depositAmount,
                requirements: requirements,
                deadline: deadline,
                notes: notes
            });

            await db.updateCustomerStats(customer.id);

            await db.trackEvent(customer.phone, 'project.created', {
                project_number: projectNumber,
                amount: totalAmount
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Project creation error:', error);
            return {
                success: false,
                message: 'Sorry, I had trouble creating that project. Please try again.'
            };
        }
    }

    async getProjects(status = null, limit = 20) {
        return await db.getProjects(status, limit);
    }

    async getProjectByNumber(projectNumber) {
        return await db.getProjectByNumber(projectNumber);
    }

    async confirmProject(projectId) {
        try {
            const project = await db.updateProjectStatus(projectId, 'in_progress', new Date());

            await db.trackEvent(project.customer_phone, 'project.confirmed', {
                project_number: project.project_number
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Project confirmation error:', error);
            return {
                success: false,
                message: 'Error confirming project'
            };
        }
    }

    async cancelProject(projectId, reason = null) {
        try {
            const project = await db.updateProjectStatus(projectId, 'cancelled');

            await db.trackEvent(project.customer_phone, 'project.cancelled', {
                project_number: project.project_number,
                reason: reason
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Project cancellation error:', error);
            return {
                success: false,
                message: 'Error canceling project'
            };
        }
    }

    async completeProject(projectId) {
        try {
            const project = await db.updateProjectStatus(projectId, 'completed');

            await db.trackEvent(project.customer_phone, 'project.completed', {
                project_number: project.project_number
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Project completion error:', error);
            return {
                success: false,
                message: 'Error completing project'
            };
        }
    }

    async markDepositPaid(projectId) {
        try {
            const project = await db.markProjectPaid(projectId, 'deposit');

            await db.trackEvent(project.customer_phone, 'deposit.received', {
                project_number: project.project_number,
                amount: project.deposit_amount
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Deposit marking error:', error);
            return {
                success: false,
                message: 'Error marking deposit as paid'
            };
        }
    }

    async markFullyPaid(projectId) {
        try {
            const project = await db.markProjectPaid(projectId, 'full');

            await db.trackEvent(project.customer_phone, 'payment.received', {
                project_number: project.project_number,
                amount: project.total_amount
            });

            return {
                success: true,
                project: project
            };
        } catch (error) {
            console.error('Payment marking error:', error);
            return {
                success: false,
                message: 'Error marking as paid'
            };
        }
    }
}

module.exports = new ProjectService();