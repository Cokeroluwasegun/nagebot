require('dotenv').config();
const WhatsAppClient = require('./whatsapp/client');
const messageHandler = require('./whatsapp/handler');

async function main() {
    console.log('🚀 Starting Nagebot...\n');
    console.log(`🏢 Business: ${process.env.BUSINESS_NAME}`);
    console.log(`📞 Owner Phone: ${process.env.BUSINESS_OWNER_PHONE}\n`);

    // Validate environment variables
    if (!process.env.GROQ_API_KEY) {
        console.error('❌ GROQ_API_KEY not found in .env file');
        console.error('Get one free at: https://console.groq.com/');
        process.exit(1);
    }

    if (!process.env.DATABASE_URL) {
        console.warn('⚠️  DATABASE_URL not found - make sure to set it up');
    }

    if (!process.env.BUSINESS_OWNER_PHONE) {
        console.error('❌ BUSINESS_OWNER_PHONE not found in .env file');
        process.exit(1);
    }

    try {
        // Initialize WhatsApp client
        console.log('📱 Initializing WhatsApp...');
        const whatsappClient = new WhatsAppClient();

        // Register message handler
        whatsappClient.onMessage(async (msg) => {
            await messageHandler.handle(msg, whatsappClient);
        });

        // Start WhatsApp client
        await whatsappClient.initialize();

        console.log('\n✅ Nagebot is running!');
        console.log('📱 WhatsApp bot is active');
        console.log(`\n💡 Customers can now message: ${process.env.BUSINESS_OWNER_PHONE}`);
        console.log(`💡 Owner commands available from: ${process.env.BUSINESS_OWNER_PHONE}`);
        console.log('\n🛑 Press Ctrl+C to stop\n');

    } catch (error) {
        console.error('❌ Startup failed:', error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n\n👋 Shutting down gracefully...');
    process.exit(0);
});

// Start the application
main();