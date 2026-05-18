const db = require('../db/queries');

class OrderService {
    async createOrder(customer, items, deliveryAddress, paymentMethod = null, notes = null) {
        try {
            // Generate order number
            const orderNumber = await db.getNextOrderNumber();

            // Calculate total
            const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

            // Create order
            const order = await db.createOrder({
                order_number: orderNumber,
                customer_id: customer.id,
                customer_name: customer.name,
                customer_phone: customer.phone,
                delivery_address: deliveryAddress,
                items: items,
                total_amount: totalAmount,
                notes: notes
            });

            // Update customer stats
            await db.updateCustomerStats(customer.id);

            // Track event
            await db.trackEvent(customer.phone, 'order.created', {
                order_number: orderNumber,
                amount: totalAmount
            });

            return {
                success: true,
                order: order
            };
        } catch (error) {
            console.error('Order creation error:', error);
            return {
                success: false,
                message: 'Sorry, I had trouble creating that order. Please try again.'
            };
        }
    }

    async getOrders(status = null, limit = 20) {
        return await db.getOrders(status, limit);
    }

    async getOrderByNumber(orderNumber) {
        return await db.getOrderByNumber(orderNumber);
    }

    async confirmOrder(orderId) {
        try {
            const order = await db.updateOrderStatus(orderId, 'confirmed', new Date());

            await db.trackEvent(order.customer_phone, 'order.confirmed', {
                order_number: order.order_number
            });

            return {
                success: true,
                order: order
            };
        } catch (error) {
            console.error('Order confirmation error:', error);
            return {
                success: false,
                message: 'Error confirming order'
            };
        }
    }

    async cancelOrder(orderId, reason = null) {
        try {
            const order = await db.updateOrderStatus(orderId, 'cancelled');

            await db.trackEvent(order.customer_phone, 'order.cancelled', {
                order_number: order.order_number,
                reason: reason
            });

            return {
                success: true,
                order: order
            };
        } catch (error) {
            console.error('Order cancellation error:', error);
            return {
                success: false,
                message: 'Error canceling order'
            };
        }
    }

    async markAsDelivered(orderId) {
        try {
            const order = await db.updateOrderStatus(orderId, 'delivered', new Date());

            await db.trackEvent(order.customer_phone, 'order.delivered', {
                order_number: order.order_number
            });

            return {
                success: true,
                order: order
            };
        } catch (error) {
            console.error('Order delivery update error:', error);
            return {
                success: false,
                message: 'Error updating delivery status'
            };
        }
    }

    async markAsPaid(orderId, paymentMethod) {
        try {
            const order = await db.markOrderPaid(orderId, paymentMethod);

            await db.trackEvent(order.customer_phone, 'payment.received', {
                order_number: order.order_number,
                amount: order.total_amount
            });

            return {
                success: true,
                order: order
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

module.exports = new OrderService();