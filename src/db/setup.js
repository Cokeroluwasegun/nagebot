const fs = require('fs');
const path = require('path');
const { pool } = require('./connection');

async function setupDatabase() {
    try {
        console.log('🔧 Setting up database...');

        const schemaSQL = fs.readFileSync(
            path.join(__dirname, 'schema.sql'),
            'utf8'
        );

        await pool.query(schemaSQL);

        console.log('✅ Database setup complete');
        process.exit(0);
    } catch (error) {
        console.error('❌ Database setup failed:', error);
        process.exit(1);
    }
}

setupDatabase();