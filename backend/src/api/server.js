require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

// Import routes
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const servicesRoutes = require('./routes/services');
const ordersRoutes = require('./routes/orders');
const projectsRoutes = require('./routes/projects');
const customersRoutes = require('./routes/customers');
const analyticsRoutes = require('./routes/analytics');
const businessRoutes = require('./routes/business');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.API_PORT || 4000;

// Middleware
app.use(cors({
    origin: [
        'http://localhost:3001', // Client dashboard
        'http://localhost:3002', // Admin dashboard
        process.env.CLIENT_DASHBOARD_URL,
        process.env.ADMIN_DASHBOARD_URL
    ].filter(Boolean),
    credentials: true
}));

app.use(express.json());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'SME Ops API'
    });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/admin', adminRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('API Error:', err);
    res.status(err.status || 500).json({
        error: {
            message: err.message || 'Internal server error',
            status: err.status || 500
        }
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: {
            message: 'Endpoint not found',
            status: 404
        }
    });
});

// Start server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`\n✅ API Server running on port ${PORT}`);
        console.log(`📡 Health check: http://localhost:${PORT}/api/health\n`);
    });
}

module.exports = app;