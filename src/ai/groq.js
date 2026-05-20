require('dotenv').config();
const Groq = require('groq-sdk');
const {
    CUSTOMER_SYSTEM_PROMPT_PRODUCT,
    CUSTOMER_SYSTEM_PROMPT_SERVICE,
    OWNER_SYSTEM_PROMPT,
    INTENT_CLASSIFIER_CUSTOMER_PRODUCT,
    INTENT_CLASSIFIER_CUSTOMER_SERVICE,
    INTENT_CLASSIFIER_OWNER
} = require('./prompts');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

class AIService {
    async classifyIntent(message, userType = 'customer', businessType = 'product') {
        try {
            let classifier;

            if (userType === 'owner') {
                classifier = INTENT_CLASSIFIER_OWNER;
            } else {
                classifier = businessType === 'service'
                    ? INTENT_CLASSIFIER_CUSTOMER_SERVICE
                    : INTENT_CLASSIFIER_CUSTOMER_PRODUCT;
            }

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: [
                    {
                        role: 'user',
                        content: `${classifier}\n\nUser message: "${message}"`
                    }
                ],
                temperature: 0.1,
                max_tokens: 50
            });

            return response.choices[0].message.content.trim();
        } catch (error) {
            console.error('Intent classification error:', error.message);
            return 'UNCLEAR';
        }
    }

    async chatWithCustomer(message, conversationHistory = [], context = {}) {
        try {
            const businessType = context.businessInfo?.business_type || process.env.BUSINESS_TYPE || 'product';

            const systemPrompt = businessType === 'service'
                ? CUSTOMER_SYSTEM_PROMPT_SERVICE(
                    context.businessInfo || {},
                    context.services || [],
                    context.faqs || []
                )
                : CUSTOMER_SYSTEM_PROMPT_PRODUCT(
                    context.businessInfo || {},
                    context.products || [],
                    context.faqs || []
                );

            let contextStr = '';
            if (context.customerHistory?.length > 0) {
                contextStr += '\n\nCustomer History:\n';
                context.customerHistory.forEach(item => {
                    const number = item.order_number || item.project_number;
                    contextStr += `- ${number}: ₦${parseFloat(item.total_amount).toLocaleString()} (${item.status})\n`;
                });
            }

            const messages = [
                {
                    role: 'system',
                    content: systemPrompt + contextStr
                }
            ];

            conversationHistory.forEach(msg => {
                messages.push({
                    role: msg.role === 'assistant' ? 'assistant' : 'user',
                    content: msg.message
                });
            });

            messages.push({
                role: 'user',
                content: message
            });

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: messages,
                temperature: 0.7,
                max_tokens: 1024
            });

            return response.choices[0].message.content;
        } catch (error) {
            console.error('AI chat error:', error.message);
            return "Sorry, I'm having trouble processing that. Please try again or contact us directly.";
        }
    }

    async extractOrderData(message, products) {
        try {
            const productList = products.map(p => `${p.name} (ID: ${p.id})`).join(', ');

            const prompt = `Extract order information. Return ONLY valid JSON.

Available products: ${productList}

Message: "${message}"

Return:
{
  "product_name": "exact name or null",
  "product_id": "ID or null",
  "quantity": number or 1,
  "delivery_address": "address or null",
  "payment_method": "cash/transfer/card or null",
  "notes": "notes or null"
}`;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 500
            });

            const text = response.choices[0].message.content.trim();
            const jsonStr = text.replace(/```json\n?|\n?```/g, '');
            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Order extraction error:', error.message);
            return null;
        }
    }

    async extractProjectData(message, services) {
        try {
            const serviceList = services.map(s => `${s.name} (ID: ${s.id})`).join(', ');

            const prompt = `Extract project information. Return ONLY valid JSON.

Available services: ${serviceList}

Message: "${message}"

Return:
{
  "service_name": "exact name or null",
  "service_id": "ID or null",
  "package_name": "basic/standard/premium or null",
  "requirements": "what client needs or null",
  "deadline": "when they need it or null",
  "budget": number or null
}`;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 500
            });

            const text = response.choices[0].message.content.trim();
            const jsonStr = text.replace(/```json\n?|\n?```/g, '');
            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Project extraction error:', error.message);
            return null;
        }
    }

    async extractProductData(message) {
        try {
            const prompt = `Extract product/service information. Return ONLY valid JSON.

Message: "${message}"

Return:
{
  "name": "name",
  "price": number,
  "stock_quantity": number (0 for services),
  "description": "description or null",
  "category": "category or null",
  "delivery_time": "time or null (for services)"
}`;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 300
            });

            const text = response.choices[0].message.content.trim();
            const jsonStr = text.replace(/```json\n?|\n?```/g, '');
            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Data extraction error:', error.message);
            return null;
        }
    }
}

module.exports = new AIService();