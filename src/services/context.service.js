const db = require('../db/queries');

class ContextService {
    async buildCustomerContext(customer) {
        try {
            // Get business config
            const businessInfo = await db.getBusinessConfig();

            // Get available products
            const products = await db.getProducts(true);

            // Get FAQs
            const faqs = await db.getFAQs();

            // Get conversation history
            const conversationHistory = await db.getConversationHistory(customer.phone, 10);

            // Get customer order history
            const customerHistory = await db.getCustomerHistory(customer.id);

            return {
                businessInfo,
                products,
                faqs,
                conversationHistory,
                customerHistory
            };
        } catch (error) {
            console.error('Context building error:', error);
            return {
                businessInfo: {},
                products: [],
                faqs: [],
                conversationHistory: [],
                customerHistory: []
            };
        }
    }

    async buildOwnerContext() {
        try {
            const businessInfo = await db.getBusinessConfig();
            const products = await db.getProducts(false);
            const stats = await db.getDailyStats();

            return {
                businessInfo,
                products,
                stats
            };
        } catch (error) {
            console.error('Owner context building error:', error);
            return {
                businessInfo: {},
                products: [],
                stats: {}
            };
        }
    }
}

module.exports = new ContextService();