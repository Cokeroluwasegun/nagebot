const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');
const orderService = require('../../services/order.service');

router.use(authMiddleware);

// Get all orders
router.get('/', async (req, res) => {
    try {
        const { status, limit = 50 } = req.query;
        const orders = await db.getOrders(status, parseInt(limit));

        res.json({
            success: true,
            data: orders,
            count: orders.length
        });
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// Get single order
router.get('/:orderNumber', async (req, res) => {
    try {
        const order = await db.getOrderByNumber(req.params.orderNumber);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        res.json({
            success: true,
            data: order
        });
    } catch (error) {
        console.error('Get order error:', error);
        res.status(500).json({ error: 'Failed to fetch order' });
    }
});

// Confirm order
router.post('/:orderNumber/confirm', async (req, res) => {
    try {
        const order = await db.getOrderByNumber(req.params.orderNumber);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const result = await orderService.confirmOrder(order.id);

        if (!result.success) {
            return res.status(500).json({ error: result.message });
        }

        res.json({
            success: true,
            data: result.order,
            message: 'Order confirmed successfully'
        });
    } catch (error) {
        console.error('Confirm order error:', error);
        res.status(500).json({ error: 'Failed to confirm order' });
    }
});

// Cancel order
router.post('/:orderNumber/cancel', async (req, res) => {
    try {
        const { reason } = req.body;
        const order = await db.getOrderByNumber(req.params.orderNumber);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const result = await orderService.cancelOrder(order.id, reason);

        if (!result.success) {
            return res.status(500).json({ error: result.message });
        }

        res.json({
            success: true,
            data: result.order,
            message: 'Order cancelled successfully'
        });
    } catch (error) {
        console.error('Cancel order error:', error);
        res.status(500).json({ error: 'Failed to cancel order' });
    }
});

// Mark as paid
router.post('/:orderNumber/mark-paid', async (req, res) => {
    try {
        const { payment_method = 'cash' } = req.body;
        const order = await db.getOrderByNumber(req.params.orderNumber);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const result = await orderService.markAsPaid(order.id, payment_method);

        if (!result.success) {
            return res.status(500).json({ error: result.message });
        }

        res.json({
            success: true,
            data: result.order,
            message: 'Payment recorded successfully'
        });
    } catch (error) {
        console.error('Mark paid error:', error);
        res.status(500).json({ error: 'Failed to record payment' });
    }
});

// Update order status
router.put('/:orderNumber/status', async (req, res) => {
    try {
        const { status } = req.body;
        const order = await db.getOrderByNumber(req.params.orderNumber);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const updated = await db.updateOrderStatus(order.id, status);

        res.json({
            success: true,
            data: updated,
            message: 'Order status updated successfully'
        });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'Failed to update status' });
    }
});

module.exports = router;