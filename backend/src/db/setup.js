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

        if (process.env.BUSINESS_OWNER_PHONE) {
            await pool.query(
                `UPDATE business_config
                 SET business_phone = $1,
                     business_name = COALESCE(NULLIF($2, ''), business_name),
                     business_type = COALESCE(NULLIF($3, ''), business_type)
                 WHERE id = (SELECT id FROM business_config LIMIT 1)`,
                [
                    process.env.BUSINESS_OWNER_PHONE,
                    process.env.BUSINESS_NAME || null,
                    process.env.BUSINESS_TYPE || null
                ]
            );
            console.log('✅ Synced business_config from .env');
        }

        console.log('✅ Database setup complete');
        process.exit(0);
    } catch (error) {
        console.error('❌ Database setup failed:', error);
        process.exit(1);
    }
}

setupDatabase();