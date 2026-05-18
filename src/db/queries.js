const { pool } = require('./connection');

class Database {
    // Business Config
    async getBusinessConfig() {
        const result = await pool.query('SELECT * FROM business_config LIMIT 1');
        return result.rows[0];
    }

    // Products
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

    // Customers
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
       SET total_orders = (SELECT COUNT(*) FROM orders WHERE customer_id = $1),
           total_spent = (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE customer_id = $1 AND payment_status = 'paid'),
           last_order_date = (SELECT MAX(created_at) FROM orders WHERE customer_id = $1),
           first_order_date = COALESCE(first_order_date, (SELECT MIN(created_at) FROM orders WHERE customer_id = $1))
       WHERE id = $1`,
            [customerId]
        );
    }

    async getCustomerHistory(customerId) {
        const result = await pool.query(
            'SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 10',
            [customerId]
        );
        return result.rows;
    }

    // Orders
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

    // Conversations
    async saveMessage(customerPhone, message, role, orderId = null) {
        await pool.query(
            `INSERT INTO conversations (customer_phone, message, role, order_id) 
       VALUES ($1, $2, $3, $4)`,
            [customerPhone, message, role, orderId]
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

    // FAQs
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

    // Events
    async trackEvent(customerPhone, eventType, eventData = {}) {
        await pool.query(
            `INSERT INTO events (customer_phone, event_type, event_data) 
       VALUES ($1, $2, $3)`,
            [customerPhone, eventType, JSON.stringify(eventData)]
        );
    }

    // Analytics
    async getDailyStats() {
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