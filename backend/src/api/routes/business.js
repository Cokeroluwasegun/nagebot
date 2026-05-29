const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');

router.use(authMiddleware);

// Get business config
router.get('/config', async (req, res) => {
  try {
    const config = await db.getBusinessConfig();
    
    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    console.error('Get business config error:', error);
    res.status(500).json({ error: 'Failed to fetch business config' });
  }
});

// Update business config
router.put('/config', async (req, res) => {
  try {
    const {
      business_name,
      business_type,
      business_phone,
      business_email,
      business_address,
      business_hours,
      portfolio_url
    } = req.body;

    const { pool } = require('../../db/connection');
    
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (business_name !== undefined) {
      updates.push(`business_name = $${paramCount++}`);
      values.push(business_name);
    }
    if (business_type !== undefined) {
      updates.push(`business_type = $${paramCount++}`);
      values.push(business_type);
    }
    if (business_phone !== undefined) {
      updates.push(`business_phone = $${paramCount++}`);
      values.push(business_phone);
    }
    if (business_email !== undefined) {
      updates.push(`business_email = $${paramCount++}`);
      values.push(business_email);
    }
    if (business_address !== undefined) {
      updates.push(`business_address = $${paramCount++}`);
      values.push(business_address);
    }
    if (business_hours !== undefined) {
      updates.push(`business_hours = $${paramCount++}`);
      values.push(business_hours);
    }
    if (portfolio_url !== undefined) {
      updates.push(`portfolio_url = $${paramCount++}`);
      values.push(portfolio_url);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    const businessId = req.user?.business_id;
    values.push(businessId);

    const query = `
      UPDATE business_config 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Business config not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Business config updated successfully'
    });
  } catch (error) {
    console.error('Update business config error:', error);
    res.status(500).json({ error: 'Failed to update business config' });
  }
});

// Get WhatsApp status
router.get('/whatsapp-status', async (req, res) => {
  try {
    // This would connect to your WhatsApp bot to check status
    // For now, return mock data
    res.json({
      success: true,
      data: {
        connected: true,
        phone: process.env.BUSINESS_OWNER_PHONE,
        last_message: new Date().toISOString(),
        uptime: process.uptime()
      }
    });
  } catch (error) {
    console.error('Get WhatsApp status error:', error);
    res.status(500).json({ error: 'Failed to fetch WhatsApp status' });
  }
});

module.exports = router;