const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');

router.use(authMiddleware);

// Get daily stats
router.get('/daily', async (req, res) => {
  try {
    const businessConfig = await db.getBusinessConfig();
    const businessType = businessConfig.business_type || 'product';
    
    const stats = await db.getDailyStats(businessType);
    
    res.json({
      success: true,
      data: stats,
      business_type: businessType
    });
  } catch (error) {
    console.error('Get daily stats error:', error);
    res.status(500).json({ error: 'Failed to fetch daily stats' });
  }
});

// Get stats by date range
router.get('/range', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date required' });
    }

    const businessConfig = await db.getBusinessConfig();
    const businessType = businessConfig.business_type || 'product';
    
    const { pool } = require('../../db/connection');
    
    let query;
    if (businessType === 'service') {
      query = `
        SELECT 
          COUNT(*) as total_projects,
          COUNT(*) FILTER (WHERE status = 'pending') as pending_projects,
          COUNT(*) FILTER (WHERE status = 'in_progress') as active_projects,
          COUNT(*) FILTER (WHERE status = 'completed') as completed_projects,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COALESCE(SUM(deposit_amount) FILTER (WHERE deposit_paid = true), 0) as deposits_received,
          COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0) as paid_revenue
        FROM projects
        WHERE created_at BETWEEN $1 AND $2
      `;
    } else {
      query = `
        SELECT 
          COUNT(*) as total_orders,
          COUNT(*) FILTER (WHERE status = 'pending') as pending_orders,
          COUNT(*) FILTER (WHERE status = 'confirmed') as confirmed_orders,
          COUNT(*) FILTER (WHERE status = 'delivered') as delivered_orders,
          COALESCE(SUM(total_amount), 0) as total_revenue,
          COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0) as paid_revenue
        FROM orders
        WHERE created_at BETWEEN $1 AND $2
      `;
    }

    const result = await pool.query(query, [start_date, end_date]);
    
    res.json({
      success: true,
      data: result.rows[0],
      business_type: businessType,
      period: {
        start: start_date,
        end: end_date
      }
    });
  } catch (error) {
    console.error('Get range stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Get revenue trend (last 30 days)
router.get('/revenue-trend', async (req, res) => {
  try {
    const businessConfig = await db.getBusinessConfig();
    const businessType = businessConfig.business_type || 'product';
    const { pool } = require('../../db/connection');
    
    const table = businessType === 'service' ? 'projects' : 'orders';
    
    const query = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count,
        COALESCE(SUM(total_amount), 0) as revenue,
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid'), 0) as paid_revenue
      FROM ${table}
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Get revenue trend error:', error);
    res.status(500).json({ error: 'Failed to fetch revenue trend' });
  }
});

// Get top products/services
router.get('/top-items', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const businessConfig = await db.getBusinessConfig();
    const businessType = businessConfig.business_type || 'product';
    const { pool } = require('../../db/connection');
    
    let query;
    if (businessType === 'service') {
      query = `
        SELECT 
          service_name as name,
          COUNT(*) as count,
          SUM(total_amount) as revenue
        FROM projects
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY service_name
        ORDER BY revenue DESC
        LIMIT $1
      `;
    } else {
      query = `
        SELECT 
          item->>'name' as name,
          SUM((item->>'quantity')::int) as count,
          SUM((item->>'price')::numeric * (item->>'quantity')::int) as revenue
        FROM orders, jsonb_array_elements(items) as item
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY item->>'name'
        ORDER BY revenue DESC
        LIMIT $1
      `;
    }

    const result = await pool.query(query, [parseInt(limit)]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Get top items error:', error);
    res.status(500).json({ error: 'Failed to fetch top items' });
  }
});

// Get customer growth (new customers per day, last 30 days)
router.get('/customer-growth', async (req, res) => {
  try {
    const { pool } = require('../../db/connection');
    
    const result = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as new_customers
      FROM customers
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Get customer growth error:', error);
    res.status(500).json({ error: 'Failed to fetch customer growth' });
  }
});

// Dashboard summary
router.get('/dashboard', async (req, res) => {
  try {
    const businessConfig = await db.getBusinessConfig();
    const businessType = businessConfig.business_type || 'product';
    const { pool } = require('../../db/connection');
    
    // Get daily stats
    const dailyStats = await db.getDailyStats(businessType);
    
    // Get total customers
    const customersResult = await pool.query('SELECT COUNT(*) as total FROM customers');
    const totalCustomers = parseInt(customersResult.rows[0].total);
    
    // Get top customers
    const topCustomers = await db.getTopCustomers(5);
    
    // Get recent activity (last 10 orders/projects)
    let recentActivity;
    if (businessType === 'service') {
      recentActivity = await pool.query(
        'SELECT * FROM projects ORDER BY created_at DESC LIMIT 10'
      );
    } else {
      recentActivity = await pool.query(
        'SELECT * FROM orders ORDER BY created_at DESC LIMIT 10'
      );
    }

    res.json({
      success: true,
      data: {
        daily_stats: dailyStats,
        total_customers: totalCustomers,
        top_customers: topCustomers,
        recent_activity: recentActivity.rows,
        business_type: businessType
      }
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

module.exports = router;