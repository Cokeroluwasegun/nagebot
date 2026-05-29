function adminAuthMiddleware(req, res, next) {
    const key =
        req.headers['x-admin-key'] ||
        req.headers.authorization?.replace('Bearer ', '');

    const expected = process.env.ADMIN_PASSWORD || 'admin123';

    if (!key || key !== expected) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    next();
}

module.exports = { adminAuthMiddleware };
