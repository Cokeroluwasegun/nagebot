const db = require('../db/queries');

class AnalyticsService {
    async getDailyStats() {
        return await db.getDailyStats();
    }

    async getTopCustomers(limit = 5) {
        return await db.getTopCustomers(limit);
    }

    async formatDailyReport() {
        const stats = await db.getDailyStats();

        const report = `📊 *TODAY'S PERFORMANCE*

📦 Orders: ${stats.total_orders}
  • Pending: ${stats.pending_orders}
  • Confirmed: ${stats.confirmed_orders}
  • Delivered: ${stats.delivered_orders}

💰 Revenue: ₦${parseFloat(stats.total_revenue).toLocaleString()}
  • Paid: ₦${parseFloat(stats.paid_revenue).toLocaleString()}
  • Outstanding: ₦${parseFloat(stats.total_revenue - stats.paid_revenue).toLocaleString()}`;

        return report;
    }

    async formatTopCustomers() {
        const customers = await db.getTopCustomers(5);

        if (customers.length === 0) {
            return "No customer data yet.";
        }

        let report = `👥 *TOP 5 CUSTOMERS*\n\n`;
        customers.forEach((customer, index) => {
            report += `${index + 1}. ${customer.name || 'Unknown'}\n`;
            report += `   📞 ${customer.phone}\n`;
            report += `   📦 ${customer.total_orders} orders\n`;
            report += `   💰 ₦${parseFloat(customer.total_spent).toLocaleString()}\n\n`;
        });

        return report;
    }
}

module.exports = new AnalyticsService();