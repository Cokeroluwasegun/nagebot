const express = require('express');
const router = express.Router();
const { generateToken } = require('../middleware/auth');
const db = require('../../db/queries');

function normalizePhone(phone) {
    return String(phone || '').replace(/[^0-9]/g, '');
}

function phonesMatch(inputPhone, ownerPhone) {
    const input = normalizePhone(inputPhone);
    const owner = normalizePhone(ownerPhone);

    if (!input || !owner) {
        return false;
    }

    return input === owner || input.endsWith(owner) || owner.endsWith(input);
}

// Temporary: Simple phone-based login (for now)
// TODO: Add OTP verification later
router.post('/login', async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone) {
            return res.status(400).json({ error: 'Phone number required' });
        }

        const businessConfig = await db.getBusinessConfig();

        if (!businessConfig) {
            return res.status(500).json({ error: 'Business configuration not found. Run db:setup first.' });
        }

        const ownerPhones = [
            businessConfig.business_phone,
            process.env.BUSINESS_OWNER_PHONE
        ].filter(Boolean);

        const isOwner = ownerPhones.some((ownerPhone) => phonesMatch(phone, ownerPhone));

        if (!isOwner) {
            return res.status(401).json({
                error: 'This phone is not registered as the business owner. Use the owner phone from your .env file.'
            });
        }

        // Generate token
        const token = generateToken({
            id: businessConfig.id,
            phone: businessConfig.business_phone,
            role: 'owner',
            business_id: businessConfig.id
        });

        res.json({
            success: true,
            token,
            user: {
                id: businessConfig.id,
                phone: businessConfig.business_phone,
                business_name: businessConfig.business_name,
                business_type: businessConfig.business_type,
                role: 'owner'
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user info
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const jwt = require('jsonwebtoken');
        const { JWT_SECRET } = require('../middleware/auth');
        const decoded = jwt.verify(token, JWT_SECRET);

        const businessConfig = await db.getBusinessConfig();

        res.json({
            success: true,
            user: {
                id: decoded.id,
                phone: decoded.phone,
                business_name: businessConfig.business_name,
                business_type: businessConfig.business_type,
                role: decoded.role
            }
        });

    } catch (error) {
        console.error('Get user error:', error);
        res.status(401).json({ error: 'Invalid token' });
    }
});

module.exports = router;