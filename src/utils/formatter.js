class Formatter {
    // ==================== ORDERS (Product Business) ====================

    formatOrder(order) {
        let message = `📋 *ORDER ${order.order_number}*\n\n`;
        message += `👤 Customer: ${order.customer_name || 'N/A'}\n`;
        message += `📞 Phone: ${order.customer_phone}\n`;
        message += `📍 Address: ${order.delivery_address || 'Not provided'}\n\n`;

        message += `📦 *Items:*\n`;
        const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
        items.forEach(item => {
            message += `• ${item.name} (${item.quantity}x) - ₦${parseFloat(item.price).toLocaleString()}\n`;
        });

        message += `\n💰 *Total:* ₦${parseFloat(order.total_amount).toLocaleString()}\n`;
        message += `📊 *Status:* ${order.status.toUpperCase()}\n`;
        message += `💳 *Payment:* ${order.payment_status.toUpperCase()}\n`;

        if (order.notes) {
            message += `\n📝 Notes: ${order.notes}\n`;
        }

        message += `\n🕐 Created: ${new Date(order.created_at).toLocaleString()}`;

        return message;
    }

    formatOrderList(orders) {
        if (orders.length === 0) {
            return "No orders found.";
        }

        let message = `📊 *ORDERS* (${orders.length})\n\n`;
        orders.slice(0, 10).forEach(order => {
            const statusEmoji = {
                'pending': '⏳',
                'confirmed': '✅',
                'preparing': '🔨',
                'in_transit': '🚚',
                'delivered': '📦',
                'cancelled': '❌'
            };

            message += `${statusEmoji[order.status] || '📋'} ${order.order_number}\n`;
            message += `   ${order.customer_name || 'Unknown'} - ₦${parseFloat(order.total_amount).toLocaleString()}\n`;
            message += `   ${order.status} | ${order.payment_status}\n\n`;
        });

        if (orders.length > 10) {
            message += `\n_...and ${orders.length - 10} more_`;
        }

        return message;
    }

    formatOwnerNotification(order) {
        const message = `🔔 *NEW ORDER: ${order.order_number}*\n\n`;
        return message + this.formatOrder(order) + `\n\n*Reply:*\n• "Confirm ${order.order_number}" to approve\n• "Cancel ${order.order_number}" to decline`;
    }

    // ==================== PROJECTS (Service Business) ====================

    formatProject(project) {
        let message = `📋 *PROJECT ${project.project_number}*\n\n`;
        message += `👤 Client: ${project.customer_name || 'N/A'}\n`;
        message += `📞 Phone: ${project.customer_phone}\n`;
        message += `🛠️ Service: ${project.service_name}\n`;

        if (project.package_name) {
            message += `📦 Package: ${project.package_name}\n`;
        }

        message += `\n💰 *Total Amount:* ₦${parseFloat(project.total_amount).toLocaleString()}\n`;
        message += `💵 *Deposit (${process.env.DEPOSIT_PERCENTAGE || 50}%):* ₦${parseFloat(project.deposit_amount || 0).toLocaleString()}\n`;
        message += `💳 *Deposit Status:* ${project.deposit_paid ? '✅ PAID' : '❌ UNPAID'}\n`;
        message += `💳 *Payment Status:* ${project.payment_status.toUpperCase()}\n`;
        message += `📊 *Project Status:* ${project.status.toUpperCase()}\n`;

        if (project.requirements) {
            message += `\n📝 *Requirements:*\n${project.requirements}\n`;
        }

        if (project.deadline) {
            message += `\n⏰ *Deadline:* ${new Date(project.deadline).toLocaleDateString()}\n`;
        }

        if (project.start_date) {
            message += `🚀 *Started:* ${new Date(project.start_date).toLocaleDateString()}\n`;
        }

        if (project.notes) {
            message += `\n📝 Notes: ${project.notes}\n`;
        }

        message += `\n🕐 Created: ${new Date(project.created_at).toLocaleString()}`;

        return message;
    }

    formatProjectList(projects) {
        if (projects.length === 0) {
            return "No projects found.";
        }

        let message = `📊 *PROJECTS* (${projects.length})\n\n`;
        projects.slice(0, 10).forEach(project => {
            const statusEmoji = {
                'pending': '⏳',
                'in_progress': '🔨',
                'review': '👀',
                'completed': '✅',
                'cancelled': '❌'
            };

            message += `${statusEmoji[project.status] || '📋'} ${project.project_number}\n`;
            message += `   ${project.customer_name || 'Unknown'} - ${project.service_name}\n`;
            message += `   ₦${parseFloat(project.total_amount).toLocaleString()} | ${project.status}\n`;
            message += `   Deposit: ${project.deposit_paid ? '✅' : '❌'}\n\n`;
        });

        if (projects.length > 10) {
            message += `\n_...and ${projects.length - 10} more_`;
        }

        return message;
    }

    formatOwnerProjectNotification(project) {
        const message = `🔔 *NEW PROJECT: ${project.project_number}*\n\n`;
        return message + this.formatProject(project) + `\n\n*Reply:*\n• "Confirm ${project.project_number}" to start\n• "Cancel ${project.project_number}" to decline`;
    }

    // ==================== PRODUCTS ====================

    formatProductList(products) {
        if (products.length === 0) {
            return "No products available.";
        }

        let message = `🛍️ *AVAILABLE PRODUCTS*\n\n`;
        products.forEach((product, index) => {
            message += `${index + 1}. *${product.name}*\n`;
            message += `   💰 ₦${parseFloat(product.price).toLocaleString()}\n`;
            message += `   📦 Stock: ${product.stock_quantity}\n`;
            if (product.description) {
                message += `   📝 ${product.description}\n`;
            }
            message += `\n`;
        });

        return message;
    }

    formatProduct(product) {
        let message = `🛍️ *${product.name}*\n\n`;
        if (product.description) {
            message += `${product.description}\n\n`;
        }
        message += `💰 Price: ₦${parseFloat(product.price).toLocaleString()}\n`;
        message += `📦 In Stock: ${product.stock_quantity}\n`;

        if (product.category) {
            message += `🏷️ Category: ${product.category}\n`;
        }

        return message;
    }

    // ==================== SERVICES ====================

    formatServiceList(services) {
        if (services.length === 0) {
            return "No services available.";
        }

        let message = `💼 *OUR SERVICES*\n\n`;
        services.forEach((service, index) => {
            message += `${index + 1}. *${service.name}*\n`;
            if (service.description) {
                message += `   ${service.description}\n`;
            }
            message += `   💰 Starting from: ₦${parseFloat(service.base_price).toLocaleString()}\n`;
            message += `   ⏰ Delivery: ${service.delivery_time}\n`;

            const features = typeof service.features === 'string' ? JSON.parse(service.features) : service.features;
            if (features && features.length > 0) {
                message += `   ✨ Includes: ${features.slice(0, 3).join(', ')}\n`;
            }
            message += `\n`;
        });

        return message;
    }

    formatService(service) {
        let message = `💼 *${service.name}*\n\n`;
        if (service.description) {
            message += `${service.description}\n\n`;
        }
        message += `💰 Starting Price: ₦${parseFloat(service.base_price).toLocaleString()}\n`;
        message += `⏰ Delivery Time: ${service.delivery_time}\n`;

        const features = typeof service.features === 'string' ? JSON.parse(service.features) : service.features;
        if (features && features.length > 0) {
            message += `\n✨ *Features:*\n`;
            features.forEach(feature => {
                message += `• ${feature}\n`;
            });
        }

        if (service.category) {
            message += `\n🏷️ Category: ${service.category}\n`;
        }

        return message;
    }

    // ==================== ANALYTICS ====================

    formatDailyStatsProduct(stats) {
        return `📊 *TODAY'S PERFORMANCE*

📦 Orders: ${stats.total_orders || 0}
  • Pending: ${stats.pending_orders || 0}
  • Confirmed: ${stats.confirmed_orders || 0}
  • Delivered: ${stats.delivered_orders || 0}

💰 Revenue: ₦${parseFloat(stats.total_revenue || 0).toLocaleString()}
  • Paid: ₦${parseFloat(stats.paid_revenue || 0).toLocaleString()}
  • Outstanding: ₦${parseFloat((stats.total_revenue || 0) - (stats.paid_revenue || 0)).toLocaleString()}`;
    }

    formatDailyStatsService(stats) {
        return `📊 *TODAY'S PERFORMANCE*

💼 Projects: ${stats.total_projects || 0}
  • Pending: ${stats.pending_projects || 0}
  • Active: ${stats.active_projects || 0}
  • Completed: ${stats.completed_projects || 0}

💰 Total Revenue: ₦${parseFloat(stats.total_revenue || 0).toLocaleString()}
  • Deposits Received: ₦${parseFloat(stats.deposits_received || 0).toLocaleString()}
  • Fully Paid: ₦${parseFloat(stats.paid_revenue || 0).toLocaleString()}`;
    }

    formatTopCustomers(customers) {
        if (customers.length === 0) {
            return "No customer data yet.";
        }

        let message = `👥 *TOP 5 CUSTOMERS*\n\n`;
        customers.forEach((customer, index) => {
            message += `${index + 1}. ${customer.name || 'Unknown'}\n`;
            message += `   📞 ${customer.phone}\n`;
            message += `   📦 ${customer.total_orders} orders/projects\n`;
            message += `   💰 ₦${parseFloat(customer.total_spent).toLocaleString()}\n\n`;
        });

        return message;
    }
}

module.exports = new Formatter();