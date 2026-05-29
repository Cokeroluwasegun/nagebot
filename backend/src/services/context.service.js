const db = require('../db/queries');

class ContextService {
    async buildCustomerContext(customer, businessType = 'product') {
        try {
            const businessInfo = await db.getBusinessConfig();


            let products = [];
            let services = [];

            if (
                businessType === 'service' ||
                businessInfo.business_type === 'service'
            ) {
                services = await db.getServices(true);
            } else {
                products = await db.getProducts(true);
            }

            const faqs = await db.getFAQs();

            const conversationHistory =
                await db.getConversationHistory(
                    customer.phone,
                    10
                );

            const customerHistory =
                await db.getCustomerHistory(
                    customer.id,
                    businessInfo.business_type
                );

            return {
                businessInfo,
                products,
                services,
                faqs,
                conversationHistory,
                customerHistory
            };

        } catch (error) {
            console.error(
                'Context building error:',
                error
            );

            return {
                businessInfo: {},
                products: [],
                services: [],
                faqs: [],
                conversationHistory: [],
                customerHistory: []
            };
        }
    }

    async buildOwnerContext() {
        try {
            const businessInfo =
                await db.getBusinessConfig();

            const businessType =
                businessInfo.business_type ||
                process.env.BUSINESS_TYPE ||
                'product';

            let products = [];
            let services = [];

            if (businessType === 'service') {
                services = await db.getServices(false);
            } else {
                products = await db.getProducts(false);
            }

            const stats =
                await db.getDailyStats(businessType);

            return {
                businessInfo,
                businessType,
                products,
                services,
                stats
            };

        } catch (error) {
            console.error(
                'Owner context building error:',
                error
            );

            return {
                businessInfo: {},
                businessType: 'product',
                products: [],
                services: [],
                stats: {}
            };
        }
    }


}

module.exports = new ContextService();