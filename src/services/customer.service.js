const db = require('../db/queries');

class CustomerService {
    async getOrCreateCustomer(phone, name = null, address = null) {
        try {
            let customer = await db.getCustomer(phone);

            if (!customer) {
                customer = await db.createCustomer(phone, name, address);
                await db.trackEvent(phone, 'customer.created', { name });
            }

            return customer;
        } catch (error) {
            console.error('Customer retrieval error:', error);
            return null;
        }
    }

    async updateCustomer(customerId, data) {
        try {
            const customer = await db.updateCustomer(customerId, data);
            return {
                success: true,
                customer: customer
            };
        } catch (error) {
            console.error('Customer update error:', error);
            return {
                success: false,
                message: 'Error updating customer information'
            };
        }
    }

    async getCustomerHistory(customerId) {
        return await db.getCustomerHistory(customerId);
    }

    async getTopCustomers(limit = 5) {
        return await db.getTopCustomers(limit);
    }
}

module.exports = new CustomerService();