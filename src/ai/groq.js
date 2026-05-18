require('dotenv').config();
const Groq = require('groq-sdk');
const {
    CUSTOMER_SYSTEM_PROMPT,
    OWNER_SYSTEM_PROMPT,
    INTENT_CLASSIFIER_CUSTOMER,
    INTENT_CLASSIFIER_OWNER
} = require('./prompts');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

class AIService {
    async classifyIntent(message, userType = 'customer') {
        try {
            const classifier = userType === 'customer'
                ? INTENT_CLASSIFIER_CUSTOMER
                : INTENT_CLASSIFIER_OWNER;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',  // UPDATED MODEL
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
            const systemPrompt = CUSTOMER_SYSTEM_PROMPT(
                context.businessInfo || {},
                context.products || [],
                context.faqs || []
            );

            // Add customer context
            let contextStr = '';
            if (context.customerHistory?.length > 0) {
                contextStr += '\n\nCustomer Order History:\n';
                context.customerHistory.forEach(order => {
                    contextStr += `- ${order.order_number}: ₦${parseFloat(order.total_amount).toLocaleString()} (${order.status})\n`;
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
                model: 'llama-3.3-70b-versatile',  // UPDATED MODEL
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

    async chatWithOwner(message, context = {}) {
        try {
            const messages = [
                {
                    role: 'system',
                    content: OWNER_SYSTEM_PROMPT
                },
                {
                    role: 'user',
                    content: message
                }
            ];

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',  // UPDATED MODEL
                messages: messages,
                temperature: 0.5,
                max_tokens: 1024
            });

            return response.choices[0].message.content;
        } catch (error) {
            console.error('AI chat error:', error.message);
            return "Sorry, I'm having trouble processing that.";
        }
    }

    async extractOrderData(message, products) {
        try {
            const productList = products.map(p => `${p.name} (ID: ${p.id})`).join(', ');

            const prompt = `Extract order information from this customer message. Return ONLY valid JSON.

Available products: ${productList}

Customer message: "${message}"

Return JSON in this exact format:
{
  "product_name": "exact product name from list or null",
  "product_id": "product ID or null",
  "quantity": number or 1,
  "delivery_address": "address or null",
  "payment_method": "cash/transfer/card or null",
  "notes": "any additional notes or null"
}

Return ONLY the JSON, no explanation.`;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',  // UPDATED MODEL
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

    async extractProductData(message) {
        try {
            const prompt = `Extract product information from this message. Return ONLY valid JSON.

Message: "${message}"

Return JSON:
{
  "name": "product name",
  "price": number,
  "stock_quantity": number,
  "description": "description or null",
  "category": "category or null"
}

Return ONLY the JSON, no explanation.`;

            const response = await groq.chat.completions.create({
                model: 'llama-3.3-70b-versatile',  // UPDATED MODEL
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                max_tokens: 300
            });

            const text = response.choices[0].message.content.trim();
            const jsonStr = text.replace(/```json\n?|\n?```/g, '');
            return JSON.parse(jsonStr);
        } catch (error) {
            console.error('Product extraction error:', error.message);
            return null;
        }
    }
}

module.exports = new AIService();