const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');

router.use(authMiddleware);

// Get all customers
router.get('/', async (req, res) => {
  try {
    const { pool } = require('../../db/connection');
    const result = await pool.query(`
      SELECT * FROM customers 
      ORDER BY total_spent DESC, created_at DESC
      LIMIT 100
    `);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

// Search customers
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const { pool } = require('../../db/connection');
    const result = await pool.query(`
      SELECT * FROM customers 
      WHERE LOWER(name) LIKE LOWER($1) 
         OR phone LIKE $1
         OR LOWER(email) LIKE LOWER($1)
      ORDER BY total_spent DESC
      LIMIT 50
    `, [`%${q}%`]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Search customers error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get single customer
router.get('/:id', async (req, res) => {
  try {
    const { pool } = require('../../db/connection');
    const customer = await pool.query(
      'SELECT * FROM customers WHERE id = $1',
      [req.params.id]
    );
    
    if (customer.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Get customer's orders
    const orders = await pool.query(
      'SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC',
      [req.params.id]
    );

    // Get customer's projects
    const projects = await pool.query(
      'SELECT * FROM projects WHERE customer_id = $1 ORDER BY created_at DESC',
      [req.params.id]
    );

    res.json({
      success: true,
      data: {
        ...customer.rows[0],
        orders: orders.rows,
        projects: projects.rows
      }
    });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
});

// Update customer
router.put('/:id', async (req, res) => {
  try {
    const { name, email, address } = req.body;

    const result = await db.updateCustomer(req.params.id, {
      name,
      email,
      address
    });

    if (!result.success) {
      return res.status(500).json({ error: result.message });
    }

    res.json({
      success: true,
      data: result.customer,
      message: 'Customer updated successfully'
    });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// Get top customers
router.get('/top/spenders', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const customers = await db.getTopCustomers(parseInt(limit));
    
    res.json({
      success: true,
      data: customers
    });
  } catch (error) {
    console.error('Get top customers error:', error);
    res.status(500).json({ error: 'Failed to fetch top customers' });
  }
});

module.exports = router;