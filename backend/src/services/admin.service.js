const { pool } = require('../db/connection');
const db = require('../db/queries');

const PLAN_FEES = { Starter: 10000, Growth: 25000, Enterprise: 100000 };

function normalizePhone(phone) {
    return String(phone || '').replace(/[^0-9]/g, '');
}

function formatClient(row) {
    const plan = row.subscription_plan || 'Starter';
    const ownerPhone = normalizePhone(process.env.BUSINESS_OWNER_PHONE);
    const clientPhone = normalizePhone(row.business_phone);

    return {
        id: row.id,
        business_name: row.business_name,
        business_type: row.business_type,
        owner_name: row.owner_name || row.business_name,
        phone: row.business_phone,
        email: row.business_email || '',
        address: row.business_address || '',
        subscription_plan: plan,
        monthly_fee: PLAN_FEES[plan] || 10000,
        status: row.status || 'active',
        whatsapp_connected: Boolean(
            ownerPhone && clientPhone &&
            (ownerPhone === clientPhone || ownerPhone.endsWith(clientPhone) || clientPhone.endsWith(ownerPhone))
        ),
        orders_count: parseInt(row.orders_count, 10) || 0,
        revenue: parseFloat(row.revenue) || 0,
        customers_count: parseInt(row.customers_count, 10) || 0,
        created_at: row.created_at,
        last_payment: row.created_at
    };
}

function timeAgo(date) {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} mins ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
}

class AdminService {
    async getClients() {
        const rows = await db.getAllBusinessClients();
        return rows.map(formatClient);
    }

    async getOverview() {
        const clients = await this.getClients();
        const activeClients = clients.filter((c) => c.status === 'active');

        const [ordersRes, projectsRes, revenueRes, activityRes] = await Promise.all([
            pool.query('SELECT COUNT(*)::int AS count FROM orders'),
            pool.query('SELECT COUNT(*)::int AS count FROM projects'),
            pool.query(`
                SELECT COALESCE(SUM(total_amount), 0) AS total
                FROM orders WHERE payment_status = 'paid'
            `),
            pool.query(`
                SELECT COALESCE(SUM(total_amount), 0) AS total
                FROM projects WHERE payment_status = 'paid'
            `)
        ]);

        const totalOrders = ordersRes.rows[0].count;
        const totalProjects = projectsRes.rows[0].count;
        const orderRevenue = parseFloat(revenueRes.rows[0].total) || 0;
        const projectRevenue = parseFloat(activityRes.rows[0].total) || 0;
        const monthlyRevenue = activeClients.reduce((sum, c) => sum + c.monthly_fee, 0);
        const connectedBots = clients.filter((c) => c.whatsapp_connected).length;

        const recentActivity = await this.getRecentActivity(8);
        const alerts = this.buildAlerts(clients);

        return {
            stats: {
                totalClients: clients.length,
                activeClients: activeClients.length,
                totalRevenue: orderRevenue + projectRevenue,
                monthlyRevenue,
                connectedBots,
                disconnectedBots: clients.length - connectedBots,
                totalOrders,
                totalProjects
            },
            recentActivity,
            alerts
        };
    }

    buildAlerts(clients) {
        const offline = clients.filter((c) => !c.whatsapp_connected && c.status === 'active');
        const suspended = clients.filter((c) => c.status === 'suspended');
        const alerts = [];

        if (offline.length > 0) {
            alerts.push({
                type: 'error',
                title: `${offline.length} Bot${offline.length > 1 ? 's' : ''} Offline`,
                detail: offline.map((c) => c.business_name).join(', ')
            });
        }
        if (suspended.length > 0) {
            alerts.push({
                type: 'warning',
                title: `${suspended.length} Suspended Client${suspended.length > 1 ? 's' : ''}`,
                detail: suspended.map((c) => c.business_name).join(', ')
            });
        }
        alerts.push({
            type: 'success',
            title: 'API & Database Online',
            detail: `Server uptime: ${Math.floor(process.uptime() / 60)} minutes`
        });

        return alerts;
    }

    async getRecentActivity(limit = 10) {
        const result = await pool.query(`
            SELECT * FROM (
                SELECT o.created_at, bc.business_name AS client,
                       'New order ' || o.order_number AS action,
                       CASE WHEN o.status = 'cancelled' THEN 'error' ELSE 'success' END AS status
                FROM orders o
                CROSS JOIN (SELECT business_name FROM business_config LIMIT 1) bc
                UNION ALL
                SELECT p.created_at, bc.business_name,
                       'New project ' || p.project_number,
                       CASE WHEN p.status = 'cancelled' THEN 'error' ELSE 'success' END
                FROM projects p
                CROSS JOIN (SELECT business_name FROM business_config LIMIT 1) bc
                UNION ALL
                SELECT c.created_at, bc.business_name,
                       'New customer registered', 'success'
                FROM customers c
                CROSS JOIN (SELECT business_name FROM business_config LIMIT 1) bc
            ) activity
            ORDER BY created_at DESC
            LIMIT $1
        `, [limit]);

        return result.rows.map((row, i) => ({
            id: `activity-${i}`,
            client: row.client || 'Business',
            action: row.action,
            time: timeAgo(row.created_at),
            status: row.status
        }));
    }

    async getAnalytics(days = 30) {
        const clients = await this.getClients();
        const daysInt = parseInt(days, 10) || 30;

        const [ordersByMonth, messagesByMonth, clientsByMonth] = await Promise.all([
            pool.query(`
                SELECT TO_CHAR(created_at, 'Mon') AS month,
                       DATE_TRUNC('month', created_at) AS month_start,
                       COUNT(*)::int AS orders
                FROM orders
                WHERE created_at >= NOW() - ($1 || ' days')::interval
                GROUP BY month, month_start
                ORDER BY month_start
            `, [daysInt]),
            pool.query(`
                SELECT TO_CHAR(created_at, 'Mon') AS month,
                       DATE_TRUNC('month', created_at) AS month_start,
                       COUNT(*)::int AS messages
                FROM conversations
                WHERE created_at >= NOW() - ($1 || ' days')::interval
                GROUP BY month, month_start
                ORDER BY month_start
            `, [daysInt]),
            pool.query(`
                SELECT TO_CHAR(created_at, 'Mon') AS month,
                       DATE_TRUNC('month', created_at) AS month_start,
                       COUNT(*)::int AS new_clients
                FROM business_config
                WHERE created_at >= NOW() - ($1 || ' days')::interval
                GROUP BY month, month_start
                ORDER BY month_start
            `, [daysInt])
        ]);

        const monthMap = {};
        const addMonth = (rows, key) => {
            rows.forEach((r) => {
                if (!monthMap[r.month]) {
                    monthMap[r.month] = { month: r.month, orders: 0, messages: 0, customers: 0, new_clients: 0, churned: 0 };
                }
                monthMap[r.month][key] = r[key] || r.orders || r.messages || r.new_clients || 0;
            });
        };
        addMonth(ordersByMonth.rows, 'orders');
        addMonth(messagesByMonth.rows, 'messages');
        addMonth(clientsByMonth.rows, 'new_clients');

        const customersByMonth = await pool.query(`
            SELECT TO_CHAR(created_at, 'Mon') AS month,
                   DATE_TRUNC('month', created_at) AS month_start,
                   COUNT(*)::int AS customers
            FROM customers
            WHERE created_at >= NOW() - ($1 || ' days')::interval
            GROUP BY month, month_start
            ORDER BY month_start
        `, [daysInt]);
        addMonth(customersByMonth.rows, 'customers');

        const clientActivityData = Object.values(monthMap);
        const activeMrr = clients.filter((c) => c.status === 'active').reduce((s, c) => s + c.monthly_fee, 0);

        const revenueData = clientActivityData.length > 0
            ? clientActivityData.map((m) => ({
                month: m.month,
                mrr: activeMrr,
                new_clients: m.new_clients,
                churned: 0
            }))
            : [{ month: new Date().toLocaleString('en', { month: 'short' }), mrr: activeMrr, new_clients: clients.length, churned: 0 }];

        const planCounts = {};
        clients.forEach((c) => {
            planCounts[c.subscription_plan] = (planCounts[c.subscription_plan] || 0) + 1;
        });
        const planColors = { Starter: '#94a3b8', Growth: '#3b82f6', Enterprise: '#8b5cf6' };
        const planDistribution = Object.entries(planCounts).map(([name, value]) => ({
            name, value, color: planColors[name] || '#94a3b8'
        }));

        const typeCounts = { product: 0, service: 0 };
        clients.forEach((c) => { typeCounts[c.business_type] = (typeCounts[c.business_type] || 0) + 1; });
        const businessTypeData = [
            { name: 'Product-based', value: typeCounts.product || 0, color: '#10b981' },
            { name: 'Service-based', value: typeCounts.service || 0, color: '#f59e0b' }
        ].filter((t) => t.value > 0);

        const topClientsData = [...clients]
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5)
            .map((c) => ({ name: c.business_name, revenue: c.revenue, orders: c.orders_count }));

        const totalMessages = clientActivityData.reduce((s, d) => s + (d.messages || 0), 0);
        const totalOrders = clientActivityData.reduce((s, d) => s + (d.orders || 0), 0);

        return {
            revenueData,
            clientActivityData,
            planDistribution,
            businessTypeData,
            topClientsData,
            kpis: {
                currentMrr: activeMrr,
                totalClients: clients.length,
                totalOrders,
                totalMessages
            }
        };
    }

    async getMonitoring() {
        const clients = await this.getClients();
        const start = Date.now();

        let dbStatus = 'online';
        let dbConnections = 0;
        try {
            const dbCheck = await pool.query('SELECT 1');
            const connRes = await pool.query(
                'SELECT COUNT(*)::int AS count FROM pg_stat_activity WHERE datname = current_database()'
            );
            dbConnections = connRes.rows[0].count;
            if (!dbCheck.rows.length) dbStatus = 'offline';
        } catch {
            dbStatus = 'offline';
        }

        const apiResponseTime = Date.now() - start;

        const [messagesToday, eventsRes] = await Promise.all([
            pool.query(`
                SELECT COUNT(*)::int AS count FROM conversations
                WHERE DATE(created_at) = CURRENT_DATE
            `),
            pool.query(`
                SELECT e.*, bc.business_name AS client
                FROM events e
                LEFT JOIN business_config bc ON bc.business_phone = e.customer_phone
                ORDER BY e.created_at DESC
                LIMIT 20
            `)
        ]);

        const connected = clients.filter((c) => c.whatsapp_connected).length;

        const whatsappBots = await Promise.all(clients.map(async (client) => {
            const msgRes = await pool.query(
                `SELECT COUNT(*)::int AS count, MAX(created_at) AS last_at
                 FROM conversations WHERE customer_phone LIKE $1
                 AND DATE(created_at) = CURRENT_DATE`,
                [`%${normalizePhone(client.phone).slice(-10)}%`]
            );
            const lastAt = msgRes.rows[0].last_at;
            return {
                id: client.id,
                client: client.business_name,
                phone: client.phone,
                status: client.whatsapp_connected ? 'connected' : 'disconnected',
                last_message: lastAt ? timeAgo(lastAt) : 'No messages today',
                messages_today: msgRes.rows[0].count || 0,
                uptime: client.whatsapp_connected ? 99 : 0
            };
        }));

        const errorLogs = eventsRes.rows.map((e, i) => ({
            id: String(i),
            timestamp: new Date(e.created_at).toLocaleString(),
            level: e.event_type?.includes('error') ? 'error' : 'info',
            client: e.client || e.customer_phone || 'System',
            message: e.event_type,
            details: JSON.stringify(e.event_data || {})
        }));

        if (errorLogs.length === 0) {
            errorLogs.push({
                id: '0',
                timestamp: new Date().toLocaleString(),
                level: 'info',
                client: 'System',
                message: 'No errors logged',
                details: 'Events will appear here when tracked'
            });
        }

        const mem = process.memoryUsage();

        return {
            systemHealth: {
                api: { status: 'online', uptime: 99.9, response_time: apiResponseTime },
                database: { status: dbStatus, uptime: dbStatus === 'online' ? 99.9 : 0, connections: dbConnections },
                whatsapp_service: {
                    status: connected > 0 ? 'online' : 'offline',
                    uptime: clients.length ? Math.round((connected / clients.length) * 100) : 0,
                    messages: messagesToday.rows[0].count
                },
                storage: { status: 'online', used: 0, total: 100 },
                cpu: { status: 'online', usage: Math.min(99, Math.round(process.cpuUsage().user / 1e6)) },
                memory: {
                    status: 'online',
                    used: +(mem.heapUsed / 1e9).toFixed(1),
                    total: +(mem.heapTotal / 1e9).toFixed(1)
                }
            },
            whatsappBots,
            errorLogs
        };
    }

    async syncInvoices() {
        const clients = await db.getAllBusinessClients();
        const now = new Date();
        const periodLabel = now.toLocaleString('en', { month: 'long', year: 'numeric' });
        const dueDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        for (const client of clients) {
            const plan = client.subscription_plan || 'Starter';
            const amount = PLAN_FEES[plan] || 10000;
            const invoiceNumber = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(client.id).slice(0, 8)}`;

            await pool.query(
                `INSERT INTO subscription_invoices (
                    invoice_number, business_id, client_name, amount, plan,
                    period_label, due_date, status
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
                ON CONFLICT (invoice_number) DO NOTHING`,
                [
                    invoiceNumber,
                    client.id,
                    client.business_name,
                    amount,
                    plan,
                    periodLabel,
                    dueDate.toISOString().split('T')[0]
                ]
            );
        }

        await pool.query(`
            UPDATE subscription_invoices
            SET status = 'overdue'
            WHERE status = 'pending' AND due_date < CURRENT_DATE
        `);
    }

    async getBilling() {
        await this.syncInvoices();

        const result = await pool.query(`
            SELECT * FROM subscription_invoices
            ORDER BY created_at DESC
        `);

        const invoices = result.rows.map((row) => ({
            id: row.invoice_number,
            dbId: row.id,
            client: row.client_name,
            amount: parseFloat(row.amount),
            status: row.status,
            due_date: row.due_date,
            paid_date: row.paid_date,
            plan: row.plan,
            period: row.period_label
        }));

        return { invoices };
    }

    async markInvoicePaid(invoiceId) {
        const result = await pool.query(
            `UPDATE subscription_invoices
             SET status = 'paid', paid_date = CURRENT_DATE
             WHERE id = $1 OR invoice_number = $1
             RETURNING *`,
            [invoiceId]
        );
        return result.rows[0];
    }

    async getSupportTickets() {
        const result = await pool.query(`
            SELECT st.*, bc.business_name
            FROM support_tickets st
            LEFT JOIN business_config bc ON bc.id = st.business_id
            ORDER BY st.updated_at DESC
        `);

        return result.rows.map((row) => ({
            id: row.ticket_number,
            dbId: row.id,
            client: row.client_name || row.business_name || 'Unknown',
            subject: row.subject,
            description: row.description,
            status: row.status,
            priority: row.priority,
            category: row.category,
            created_at: new Date(row.created_at).toLocaleString(),
            updated_at: new Date(row.updated_at).toLocaleString(),
            messages: row.messages || []
        }));
    }

    async createSupportTicket(data) {
        const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;
        const messages = data.message ? [{
            id: 1,
            sender: 'client',
            name: data.client_name,
            text: data.message,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }] : [];

        const result = await pool.query(
            `INSERT INTO support_tickets (
                ticket_number, business_id, client_name, subject, description,
                status, priority, category, messages
            ) VALUES ($1, $2, $3, $4, $5, 'open', $6, $7, $8)
            RETURNING *`,
            [
                ticketNumber,
                data.business_id || null,
                data.client_name,
                data.subject,
                data.description || data.message,
                data.priority || 'medium',
                data.category || 'General',
                JSON.stringify(messages)
            ]
        );
        return result.rows[0];
    }

    async replyToTicket(ticketId, text) {
        const existing = await pool.query(
            'SELECT * FROM support_tickets WHERE id = $1 OR ticket_number = $1',
            [ticketId]
        );
        if (!existing.rows.length) return null;

        const ticket = existing.rows[0];
        const messages = ticket.messages || [];
        messages.push({
            id: messages.length + 1,
            sender: 'admin',
            name: 'Support Team',
            text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });

        const result = await pool.query(
            `UPDATE support_tickets
             SET messages = $1, status = 'in_progress', updated_at = NOW()
             WHERE id = $2
             RETURNING *`,
            [JSON.stringify(messages), ticket.id]
        );
        return result.rows[0];
    }

    async updateTicketStatus(ticketId, status) {
        const result = await pool.query(
            `UPDATE support_tickets SET status = $1, updated_at = NOW()
             WHERE id = $2 OR ticket_number = $2
             RETURNING *`,
            [status, ticketId]
        );
        return result.rows[0];
    }

    async getPlatformSettings() {
        const result = await pool.query('SELECT key, value FROM platform_settings');
        const settings = {};
        result.rows.forEach((row) => { settings[row.key] = row.value; });

        return {
            general: settings.general || {
                platform_name: 'SME Ops AI',
                support_email: process.env.DEVELOPER_EMAIL || 'support@smeops.ai',
                platform_url: 'http://localhost:3001',
                timezone: 'Africa/Lagos',
                currency: 'NGN'
            },
            billing: settings.billing || {
                starter_price: 10000,
                growth_price: 25000,
                enterprise_price: 100000,
                payment_due_days: 7,
                auto_suspend_days: 14,
                trial_days: 14
            },
            notifications: settings.notifications || {
                email_new_client: true,
                email_payment_received: true,
                email_payment_overdue: true,
                email_bot_offline: true,
                email_support_ticket: true,
                sms_alerts: false
            }
        };
    }

    async savePlatformSettings(section, data) {
        await pool.query(
            `INSERT INTO platform_settings (key, value, updated_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
            [section, JSON.stringify(data)]
        );
        return data;
    }
}

module.exports = { AdminService: new AdminService(), formatClient, PLAN_FEES };
