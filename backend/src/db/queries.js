const { pool } = require('./connection');

class Database {
    // ==================== BUSINESS CONFIG ====================

    async getBusinessConfig() {
        const result = await pool.query('SELECT * FROM business_config LIMIT 1');
        return result.rows[0];
    }

    async getBusinessConfigById(id) {
        const result = await pool.query('SELECT * FROM business_config WHERE id = $1', [id]);
        return result.rows[0];
    }

    async getAllBusinessClients() {
        const result = await pool.query(`
            SELECT bc.*,
              (SELECT COUNT(*) FROM orders) + (SELECT COUNT(*) FROM projects) AS orders_count,
              (SELECT COUNT(*) FROM customers) AS customers_count,
              (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE payment_status = 'paid')
                + (SELECT COALESCE(SUM(total_amount), 0) FROM projects WHERE payment_status = 'paid') AS revenue
            FROM business_config bc
            ORDER BY bc.created_at DESC
        `);
        return result.rows;
    }

    async createBusinessClient(data) {
        const {
            business_name,
            business_type,
            business_phone,
            business_email,
            business_address,
            owner_name,
            subscription_plan,
            business_hours
        } = data;

        const result = await pool.query(
            `INSERT INTO business_config (
                business_name, business_type, business_phone, business_email,
                business_address, owner_name, subscription_plan, business_hours, status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
            RETURNING *`,
            [
                business_name,
                business_type || 'product',
                business_phone,
                business_email || null,
                business_address || null,
                owner_name || null,
                subscription_plan || 'Starter',
                business_hours || 'Mon-Sat: 9AM-7PM'
            ]
        );
        return result.rows[0];
    }

    async updateBusinessClient(id, data) {
        const fields = [
            'business_name', 'business_type', 'business_phone', 'business_email',
            'business_address', 'owner_name', 'subscription_plan', 'status', 'business_hours'
        ];
        const updates = [];
        const values = [];
        let paramCount = 1;

        for (const field of fields) {
            if (data[field] !== undefined) {
                updates.push(`${field} = $${paramCount++}`);
                values.push(data[field]);
            }
        }

        if (updates.length === 0) {
            return this.getBusinessConfigById(id);
        }

        values.push(id);
        const result = await pool.query(
            `UPDATE business_config SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
            values
        );
        return result.rows[0];
    }

    async deleteBusinessClient(id) {
        const result = await pool.query(
            'DELETE FROM business_config WHERE id = $1 RETURNING id',
            [id]
        );
        return result.rows[0];
    }

    async updateBusinessConfig(data) {
        const { business_type } = data;
        await pool.query(
            'UPDATE business_config SET business_type = $1 WHERE id = (SELECT id FROM business_config LIMIT 1)',
            [business_type]
        );
    }

    // ==================== PRODUCTS (Product Business) ====================

    async createProduct(name, description, price, stock, category = null) {
        const result = await pool.query(
            `INSERT INTO products (name, description, price, stock_quantity, category) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
            [name, description, price, stock, category]
        );
        return result.rows[0];
    }

    async getProducts(availableOnly = true) {
        const query = availableOnly
            ? 'SELECT * FROM products WHERE is_available = true ORDER BY created_at DESC'
            : 'SELECT * FROM products ORDER BY created_at DESC';

        const result = await pool.query(query);
        return result.rows;
    }

    async searchProducts(searchTerm) {
        const result = await pool.query(
            `SELECT * FROM products 
       WHERE is_available = true 
       AND (LOWER(name) LIKE LOWER($1) OR LOWER(description) LIKE LOWER($1))
       ORDER BY created_at DESC`,
            [`%${searchTerm}%`]
        );
        return result.rows;
    }

    async updateStock(productId, quantity) {
        const result = await pool.query(
            'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [quantity, productId]
        );
        return result.rows[0];
    }

    async getProductById(productId) {
        const result = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
        return result.rows[0];
    }

    // ==================== SERVICES (Service Business) ====================

    async createService(name, description, basePrice, deliveryTime, category = null, features = []) {
        const result = await pool.query(
            `INSERT INTO services (name, description, base_price, delivery_time, category, features) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
            [name, description, basePrice, deliveryTime, category, JSON.stringify(features)]
        );
        return result.rows[0];
    }

    async getServices(availableOnly = true) {
        const query = availableOnly
            ? 'SELECT * FROM services WHERE is_available = true ORDER BY created_at DESC'
            : 'SELECT * FROM services ORDER BY created_at DESC';

        const result = await pool.query(query);
        return result.rows;
    }

    async searchServices(searchTerm) {
        const result = await pool.query(
            `SELECT * FROM services 
       WHERE is_available = true 
       AND (LOWER(name) LIKE LOWER($1) OR LOWER(description) LIKE LOWER($1))
       ORDER BY created_at DESC`,
            [`%${searchTerm}%`]
        );
        return result.rows;
    }

    async getServiceById(serviceId) {
        const result = await pool.query('SELECT * FROM services WHERE id = $1', [serviceId]);
        return result.rows[0];
    }

    async getPackagesByService(serviceId) {
        const result = await pool.query(
            'SELECT * FROM packages WHERE service_id = $1 ORDER BY price ASC',
            [serviceId]
        );
        return result.rows;
    }

    // ==================== CUSTOMERS ====================

    async getCustomer(phone) {
        const result = await pool.query('SELECT * FROM customers WHERE phone = $1', [phone]);
        return result.rows[0];
    }

    async createCustomer(phone, name = null, address = null) {
        const result = await pool.query(
            `INSERT INTO customers (phone, name, address) 
       VALUES ($1, $2, $3) 
       ON CONFLICT (phone) DO UPDATE SET name = COALESCE(EXCLUDED.name, customers.name)
       RETURNING *`,
            [phone, name, address]
        );
        return result.rows[0];
    }

    async updateCustomer(customerId, data) {
        const { name, address, email } = data;
        const result = await pool.query(
            `UPDATE customers 
       SET name = COALESCE($1, name), 
           address = COALESCE($2, address),
           email = COALESCE($3, email)
       WHERE id = $4 
       RETURNING *`,
            [name, address, email, customerId]
        );
        return result.rows[0];
    }

    async updateCustomerStats(customerId) {
        await pool.query(
            `UPDATE customers 
       SET total_orders = (
         SELECT COUNT(*) FROM orders WHERE customer_id = $1
       ) + (
         SELECT COUNT(*) FROM projects WHERE customer_id = $1
       ),
       total_spent = (
         SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE customer_id = $1 AND payment_status = 'paid'
       ) + (
         SELECT COALESCE(SUM(total_amount), 0) FROM projects WHERE customer_id = $1 AND payment_status = 'paid'
       ),
       last_order_date = GREATEST(
         (SELECT MAX(created_at) FROM orders WHERE customer_id = $1),
         (SELECT MAX(created_at) FROM projects WHERE customer_id = $1)
       ),
       first_order_date = COALESCE(
         first_order_date,
         LEAST(
           (SELECT MIN(created_at) FROM orders WHERE customer_id = $1),
           (SELECT MIN(created_at) FROM projects WHERE customer_id = $1)
         )
       )
       WHERE id = $1`,
            [customerId]
        );
    }

    async getCustomerHistory(customerId, businessType = 'product') {
        if (businessType === 'service') {
            const result = await pool.query(
                'SELECT * FROM projects WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 10',
                [customerId]
            );
            return result.rows;
        } else {
            const result = await pool.query(
                'SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 10',
                [customerId]
            );
            return result.rows;
        }
    }

    // ==================== ORDERS (Product Business) ====================

    async createOrder(orderData) {
        const {
            order_number,
            customer_id,
            customer_name,
            customer_phone,
            delivery_address,
            items,
            total_amount,
            notes
        } = orderData;

        const result = await pool.query(
            `INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, delivery_address, items, total_amount, notes, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending') 
       RETURNING *`,
            [order_number, customer_id, customer_name, customer_phone, delivery_address, JSON.stringify(items), total_amount, notes]
        );
        return result.rows[0];
    }

    async getNextOrderNumber() {
        const result = await pool.query(
            'SELECT order_number FROM orders ORDER BY created_at DESC LIMIT 1'
        );

        if (result.rows.length === 0) {
            return 'ORD-001';
        }

        const lastNumber = result.rows[0].order_number;
        const match = lastNumber.match(/ORD-(\d+)/);
        if (match) {
            const nextNum = parseInt(match[1]) + 1;
            return `ORD-${String(nextNum).padStart(3, '0')}`;
        }
        return 'ORD-001';
    }

    async getOrders(status = null, limit = 20) {
        let query = 'SELECT * FROM orders';
        const params = [];

        if (status) {
            query += ' WHERE status = $1';
            params.push(status);
        }

        query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1);
        params.push(limit);

        const result = await pool.query(query, params);
        return result.rows;
    }

    async getOrderByNumber(orderNumber) {
        const result = await pool.query(
            'SELECT * FROM orders WHERE order_number = $1',
            [orderNumber]
        );
        return result.rows[0];
    }

    async updateOrderStatus(orderId, status, confirmed_at = null) {
        const result = await pool.query(
            `UPDATE orders 
       SET status = $1, confirmed_at = COALESCE($2, confirmed_at)
       WHERE id = $3 
       RETURNING *`,
            [status, confirmed_at, orderId]
        );
        return result.rows[0];
    }

    async markOrderPaid(orderId, paymentMethod, paymentDate = new Date()) {
        const result = await pool.query(
            `UPDATE orders 
       SET payment_status = 'paid', payment_method = $1, payment_date = $2
       WHERE id = $3 
       RETURNING *`,
            [paymentMethod, paymentDate, orderId]
        );
        return result.rows[0];
    }

    // ==================== PROJECTS (Service Business) ====================

    async createProject(projectData) {
        const {
            project_number,
            customer_id,
            customer_name,
            customer_phone,
            service_id,
            service_name,
            package_id,
            package_name,
            total_amount,
            deposit_amount,
            requirements,
            deadline,
            notes
        } = projectData;

        const result = await pool.query(
            `INSERT INTO projects (
        project_number, customer_id, customer_name, customer_phone,
        service_id, service_name, package_id, package_name,
        total_amount, deposit_amount, requirements, deadline, notes, status
      ) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending') 
      RETURNING *`,
            [
                project_number, customer_id, customer_name, customer_phone,
                service_id, service_name, package_id, package_name,
                total_amount, deposit_amount, requirements, deadline, notes
            ]
        );
        return result.rows[0];
    }

    async getNextProjectNumber() {
        const result = await pool.query(
            'SELECT project_number FROM projects ORDER BY created_at DESC LIMIT 1'
        );

        if (result.rows.length === 0) {
            return 'PRJ-001';
        }

        const lastNumber = result.rows[0].project_number;
        const match = lastNumber.match(/PRJ-(\d+)/);
        if (match) {
            const nextNum = parseInt(match[1]) + 1;
            return `PRJ-${String(nextNum).padStart(3, '0')}`;
        }
        return 'PRJ-001';
    }

    async getProjects(status = null, limit = 20) {
        let query = 'SELECT * FROM projects';
        const params = [];

        if (status) {
            query += ' WHERE status = $1';
            params.push(status);
        }

        query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1);
        params.push(limit);

        const result = await pool.query(query, params);
        return result.rows;
    }

    async getProjectByNumber(projectNumber) {
        const result = await pool.query(
            'SELECT * FROM projects WHERE project_number = $1',
            [projectNumber]
        );
        return result.rows[0];
    }

    async updateProjectStatus(projectId, status, start_date = null) {
        const result = await pool.query(
            `UPDATE projects 
       SET status = $1, start_date = COALESCE($2, start_date)
       WHERE id = $3 
       RETURNING *`,
            [status, start_date, projectId]
        );
        return result.rows[0];
    }

    async markProjectPaid(projectId, paymentType = 'deposit') {
        let query;
        if (paymentType === 'deposit') {
            query = `UPDATE projects 
               SET deposit_paid = true, payment_status = 'partial'
               WHERE id = $1 
               RETURNING *`;
        } else {
            query = `UPDATE projects 
               SET payment_status = 'paid'
               WHERE id = $1 
               RETURNING *`;
        }

        const result = await pool.query(query, [projectId]);
        return result.rows[0];
    }

    async addMilestone(projectId, name, description) {
        const result = await pool.query(
            `INSERT INTO milestones (project_id, name, description) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
            [projectId, name, description]
        );
        return result.rows[0];
    }

    async completeMilestone(milestoneId) {
        const result = await pool.query(
            `UPDATE milestones 
       SET status = 'completed', completed_at = NOW()
       WHERE id = $1 
       RETURNING *`,
            [milestoneId]
        );
        return result.rows[0];
    }

    async getProjectMilestones(projectId) {
        const result = await pool.query(
            'SELECT * FROM milestones WHERE project_id = $1 ORDER BY created_at ASC',
            [projectId]
        );
        return result.rows;
    }

    // ==================== CONVERSATIONS ====================

    async saveMessage(customerPhone, message, role, orderId = null, projectId = null) {
        await pool.query(
            `INSERT INTO conversations (customer_phone, message, role, order_id, project_id) 
       VALUES ($1, $2, $3, $4, $5)`,
            [customerPhone, message, role, orderId, projectId]
        );
    }

    async getConversationHistory(customerPhone, limit = 10) {
        const result = await pool.query(
            `SELECT message, role, created_at 
       FROM conversations 
       WHERE customer_phone = $1 
       ORDER BY created_at DESC 
       LIMIT $2`,
            [customerPhone, limit]
        );
        return result.rows.reverse();
    }

    // ==================== FAQs ====================

    async getFAQs() {
        const result = await pool.query('SELECT * FROM faqs ORDER BY created_at DESC');
        return result.rows;
    }

    async searchFAQ(searchTerm) {
        const result = await pool.query(
            `SELECT * FROM faqs 
       WHERE LOWER(question) LIKE LOWER($1) OR LOWER(answer) LIKE LOWER($1)`,
            [`%${searchTerm}%`]
        );
        return result.rows;
    }

    // ==================== EVENTS ====================

    async trackEvent(customerPhone, eventType, eventData = {}) {
        await pool.query(
            `INSERT INTO events (customer_phone, event_type, event_data) 
       VALUES ($1, $2, $3)`,
            [customerPhone, eventType, JSON.stringify(eventData)]
        );
    }

    // ==================== ANALYTICS ====================

    async getDailyStats(businessType = 'product') {
        if (businessType === 'service') {
            const result = await pool.query(`
        SELECT 
          COUNT(*) as total_projects,
          COUNT(*) FILTER (WHERE status = 'pending') as pending_projects,
          COUNT(*) FILTER (WHERE status = 'in_progress') as active_projects,
          COUNT(*) FILTER (WHERE status = 'completed') as completed_projects,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COALESCE(SUM(deposit_amount) FILTER (WHERE deposit_paid = true), 0) as deposits_received,
          COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0) as paid_revenue
        FROM projects
        WHERE DATE(created_at) = CURRENT_DATE
      `);
            return result.rows[0];
        } else {
            const result = await pool.query(`
        SELECT 
          COUNT(*) as total_orders,
          COUNT(*) FILTER (WHERE status = 'pending') as pending_orders,
          COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_orders,
          COUNT(*) FILTER (WHERE status = 'delivered') as delivered_orders,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0) as paid_revenue
        FROM orders
        WHERE DATE(created_at) = CURRENT_DATE
      `);
            return result.rows[0];
        }
    }

    async getTopCustomers(limit = 5) {
        const result = await pool.query(
            `SELECT name, phone, total_orders, total_spent 
       FROM customers 
       WHERE total_orders > 0 
       ORDER BY total_spent DESC 
       LIMIT $1`,
            [limit]
        );
        return result.rows;
    }
}

module.exports = new Database();