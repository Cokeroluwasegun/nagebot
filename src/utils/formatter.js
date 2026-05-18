class Formatter {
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

    formatOwnerNotification(order) {
        const message = `🔔 *NEW ORDER: ${order.order_number}*\n\n`;
        return message + this.formatOrder(order) + `\n\nReply:\n• "Confirm ${order.order_number}" to approve\n• "Cancel ${order.order_number}" to decline`;
    }
}

module.exports = new Formatter();