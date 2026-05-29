const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../../db/queries');

router.use(authMiddleware);

// Get all services
router.get('/', async (req, res) => {
  try {
    const { available_only } = req.query;
    const services = await db.getServices(available_only === 'true');
    
    res.json({
      success: true,
      data: services
    });
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// Search services
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const services = await db.searchServices(q);
    
    res.json({
      success: true,
      data: services
    });
  } catch (error) {
    console.error('Search services error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get single service
router.get('/:id', async (req, res) => {
  try {
    const service = await db.getServiceById(req.params.id);
    
    if (!service) {
      return res.status(404).json({ error: 'Service not found' });
    }

    // Get packages for this service
    const packages = await db.getPackagesByService(req.params.id);

    res.json({
      success: true,
      data: {
        ...service,
        packages
      }
    });
  } catch (error) {
    console.error('Get service error:', error);
    res.status(500).json({ error: 'Failed to fetch service' });
  }
});

// Create service
router.post('/', async (req, res) => {
  try {
    const { name, description, base_price, delivery_time, category, features } = req.body;

    if (!name || !base_price) {
      return res.status(400).json({ error: 'Name and base price are required' });
    }

    const service = await db.createService(
      name,
      description,
      base_price,
      delivery_time || 'Contact for timeline',
      category,
      features || []
    );

    res.status(201).json({
      success: true,
      data: service,
      message: 'Service created successfully'
    });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ error: 'Failed to create service' });
  }
});

// Update service
router.put('/:id', async (req, res) => {
  try {
    const { name, description, base_price, delivery_time, category, features, is_available } = req.body;
    
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (base_price !== undefined) {
      updates.push(`base_price = $${paramCount++}`);
      values.push(base_price);
    }
    if (delivery_time !== undefined) {
      updates.push(`delivery_time = $${paramCount++}`);
      values.push(delivery_time);
    }
    if (category !== undefined) {
      updates.push(`category = $${paramCount++}`);
      values.push(category);
    }
    if (features !== undefined) {
      updates.push(`features = $${paramCount++}`);
      values.push(JSON.stringify(features));
    }
    if (is_available !== undefined) {
      updates.push(`is_available = $${paramCount++}`);
      values.push(is_available);
    }

    values.push(req.params.id);

    const query = `
      UPDATE services 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const { pool } = require('../../db/connection');
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Service updated successfully'
    });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Failed to update service' });
  }
});

// Delete service
router.delete('/:id', async (req, res) => {
  try {
    const { pool } = require('../../db/connection');
    const result = await pool.query(
      'DELETE FROM services WHERE id = $1 RETURNING *',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({
      success: true,
      message: 'Service deleted successfully'
    });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

// Get packages for a service
router.get('/:id/packages', async (req, res) => {
  try {
    const packages = await db.getPackagesByService(req.params.id);
    
    res.json({
      success: true,
      data: packages
    });
  } catch (error) {
    console.error('Get packages error:', error);
    res.status(500).json({ error: 'Failed to fetch packages' });
  }
});

// Create package for service
router.post('/:id/packages', async (req, res) => {
  try {
    const { name, price, features, delivery_time } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }

    const { pool } = require('../../db/connection');
    const result = await pool.query(
      `INSERT INTO packages (service_id, name, price, features, delivery_time)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.params.id, name, price, JSON.stringify(features || []), delivery_time]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Package created successfully'
    });
  } catch (error) {
    console.error('Create package error:', error);
    res.status(500).json({ error: 'Failed to create package' });
  }
});

module.exports = router;