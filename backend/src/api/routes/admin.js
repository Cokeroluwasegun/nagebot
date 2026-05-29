const express = require('express');
const router = express.Router();
const { adminAuthMiddleware } = require('../middleware/adminAuth');
const db = require('../../db/queries');
const { AdminService, formatClient } = require('../../services/admin.service');

router.use(adminAuthMiddleware);

// Clients
router.get('/clients', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getClients() });
    } catch (error) {
        console.error('List clients error:', error);
        res.status(500).json({ error: 'Failed to fetch clients' });
    }
});

router.post('/clients', async (req, res) => {
    try {
        const { business_name, business_phone } = req.body;
        if (!business_name || !business_phone) {
            return res.status(400).json({ error: 'Business name and phone are required' });
        }
        const row = await db.createBusinessClient(req.body);
        const clients = await AdminService.getClients();
        const client = clients.find((c) => c.id === row.id) || formatClient(row);
        res.status(201).json({ success: true, data: client });
    } catch (error) {
        console.error('Create client error:', error);
        res.status(500).json({ error: 'Failed to create client' });
    }
});

router.put('/clients/:id', async (req, res) => {
    try {
        const row = await db.updateBusinessClient(req.params.id, req.body);
        if (!row) return res.status(404).json({ error: 'Client not found' });
        const clients = await AdminService.getClients();
        res.json({ success: true, data: clients.find((c) => c.id === row.id) || formatClient(row) });
    } catch (error) {
        console.error('Update client error:', error);
        res.status(500).json({ error: 'Failed to update client' });
    }
});

router.patch('/clients/:id/status', async (req, res) => {
    try {
        const existing = await db.getBusinessConfigById(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Client not found' });
        const nextStatus = existing.status === 'active' ? 'suspended' : 'active';
        await db.updateBusinessClient(req.params.id, { status: nextStatus });
        const clients = await AdminService.getClients();
        res.json({ success: true, data: clients.find((c) => c.id === req.params.id) });
    } catch (error) {
        console.error('Toggle client status error:', error);
        res.status(500).json({ error: 'Failed to update client status' });
    }
});

router.delete('/clients/:id', async (req, res) => {
    try {
        const deleted = await db.deleteBusinessClient(req.params.id);
        if (!deleted) return res.status(404).json({ error: 'Client not found' });
        res.json({ success: true, message: 'Client deleted' });
    } catch (error) {
        console.error('Delete client error:', error);
        res.status(500).json({ error: 'Failed to delete client' });
    }
});

// Overview
router.get('/overview', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getOverview() });
    } catch (error) {
        console.error('Overview error:', error);
        res.status(500).json({ error: 'Failed to fetch overview' });
    }
});

// Analytics
router.get('/analytics', async (req, res) => {
    try {
        const data = await AdminService.getAnalytics(req.query.days || 30);
        res.json({ success: true, data });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// Monitoring
router.get('/monitoring', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getMonitoring() });
    } catch (error) {
        console.error('Monitoring error:', error);
        res.status(500).json({ error: 'Failed to fetch monitoring data' });
    }
});

// Billing
router.get('/billing', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getBilling() });
    } catch (error) {
        console.error('Billing error:', error);
        res.status(500).json({ error: 'Failed to fetch billing data' });
    }
});

router.patch('/billing/invoices/:id/paid', async (req, res) => {
    try {
        const invoice = await AdminService.markInvoicePaid(req.params.id);
        if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
        res.json({ success: true, data: await AdminService.getBilling() });
    } catch (error) {
        console.error('Mark paid error:', error);
        res.status(500).json({ error: 'Failed to update invoice' });
    }
});

// Support
router.get('/support/tickets', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getSupportTickets() });
    } catch (error) {
        console.error('Support tickets error:', error);
        res.status(500).json({ error: 'Failed to fetch tickets' });
    }
});

router.post('/support/tickets', async (req, res) => {
    try {
        const ticket = await AdminService.createSupportTicket(req.body);
        res.status(201).json({ success: true, data: ticket });
    } catch (error) {
        console.error('Create ticket error:', error);
        res.status(500).json({ error: 'Failed to create ticket' });
    }
});

router.post('/support/tickets/:id/reply', async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ error: 'Message required' });
        const ticket = await AdminService.replyToTicket(req.params.id, message);
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
        res.json({ success: true, data: await AdminService.getSupportTickets() });
    } catch (error) {
        console.error('Reply error:', error);
        res.status(500).json({ error: 'Failed to send reply' });
    }
});

router.patch('/support/tickets/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const ticket = await AdminService.updateTicketStatus(req.params.id, status);
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
        res.json({ success: true, data: await AdminService.getSupportTickets() });
    } catch (error) {
        console.error('Update ticket error:', error);
        res.status(500).json({ error: 'Failed to update ticket' });
    }
});

// Settings
router.get('/settings', async (req, res) => {
    try {
        res.json({ success: true, data: await AdminService.getPlatformSettings() });
    } catch (error) {
        console.error('Settings error:', error);
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});

router.put('/settings/:section', async (req, res) => {
    try {
        const data = await AdminService.savePlatformSettings(req.params.section, req.body);
        res.json({ success: true, data });
    } catch (error) {
        console.error('Save settings error:', error);
        res.status(500).json({ error: 'Failed to save settings' });
    }
});

module.exports = router;
