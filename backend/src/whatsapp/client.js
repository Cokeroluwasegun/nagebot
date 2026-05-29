const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

class WhatsAppClient {
    constructor() {
        const chromePath = process.env.PUPPETEER_EXECUTABLE_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

        this.client = new Client({
            authStrategy: new LocalAuth({
                dataPath: '.wwebjs_auth'
            }),
            puppeteer: {
                headless: true,
                executablePath: chromePath,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu'
                ]
            }
        });

        this.isReady = false;
        this.messageHandlers = [];
    }

    async initialize() {
        return new Promise((resolve, reject) => {
            this.client.on('qr', (qr) => {
                console.log('📱 Scan this QR code with WhatsApp Business:');
                qrcode.generate(qr, { small: true });
                console.log('\nOpen WhatsApp > Settings > Linked Devices > Link a Device');
            });

            this.client.on('authenticated', () => {
                console.log('✅ WhatsApp authenticated');
            });

            this.client.on('auth_failure', (msg) => {
                console.error('❌ WhatsApp authentication failed:', msg);
                reject(new Error('Authentication failed'));
            });

            this.client.on('ready', () => {
                console.log('✅ WhatsApp client is ready!');
                console.log(`📞 Business Number: ${process.env.BUSINESS_OWNER_PHONE}`);
                this.isReady = true;
                resolve();
            });

            this.client.on('disconnected', (reason) => {
                console.log('❌ WhatsApp disconnected:', reason);
                this.isReady = false;
            });

            this.client.on('message', async (msg) => {
                await this.handleMessage(msg);
            });

            this.client.initialize().catch(reject);
        });
    }

    async handleMessage(msg) {
        if (msg.from.includes('@g.us') || msg.isStatus) {
            return;
        }

        if (msg.fromMe) {
            return;
        }

        console.log(`📨 Message from ${msg.from}: ${msg.body}`);

        for (const handler of this.messageHandlers) {
            try {
                await handler(msg);
            } catch (error) {
                console.error('Error in message handler:', error);
            }
        }
    }

    onMessage(handler) {
        this.messageHandlers.push(handler);
    }

    async sendMessage(messageObject, text) {
        try {
            if (!text || typeof text !== 'string') {
                console.error('❌ Invalid message text:', text);
                return false;
            }

            await new Promise(resolve => setTimeout(resolve, 1000));

            console.log('📤 Sending message...');

            const chat = await messageObject.getChat();
            await chat.sendMessage(text);

            console.log(`✅ Message sent to ${messageObject.from}`);
            return true;

        } catch (error) {
            console.error('❌ Error sending message:', error.message);

            try {
                await this.client.sendMessage(messageObject.from, text);
                console.log(`✅ Fallback successful`);
                return true;
            } catch (fallbackError) {
                console.error('❌ Fallback failed:', fallbackError.message);
                return false;
            }
        }
    }

    getPhoneNumber(msg) {
        return msg.from.replace('@c.us', '').replace('@lid', '');
    }

    isOwner(phone) {
        const ownerPhone = process.env.BUSINESS_OWNER_PHONE.replace(/[^0-9]/g, '');
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        return cleanPhone === ownerPhone || cleanPhone.endsWith(ownerPhone);
    }
}

module.exports = WhatsAppClient;