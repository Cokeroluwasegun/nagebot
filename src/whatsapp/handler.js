const db = require('../db/queries');
const ai = require('../ai/groq');
const productService = require('../services/product.service');
const orderService = require('../services/order.service');
const customerService = require('../services/customer.service');
const contextService = require('../services/context.service');
const analyticsService = require('../services/analytics.service');
const formatter = require('../utils/formatter');

class MessageHandler {
    async handle(msg, whatsappClient) {
        const phone = whatsappClient.getPhoneNumber(msg);
        const message = msg.body.trim();

        console.log(`\n🔄 Processing: "${message}" from ${phone}`);

        try {
            // Check if message is from business owner
            const isOwner = whatsappClient.isOwner(phone);

            if (isOwner) {
                await this.handleOwnerMessage(msg, phone, message, whatsappClient);
            } else {
                await this.handleCustomerMessage(msg, phone, message, whatsappClient);
            }

        } catch (error) {
            console.error('Message handling error:', error);

            const errorMessage = "Sorry, I encountered an error. Please try again.";
            await whatsappClient.sendMessage(msg, errorMessage);
        }
    }

    // ==================== CUSTOMER HANDLING ====================

    async handleCustomerMessage(msg, phone, message, whatsappClient) {
        // Get or create customer
        let customer = await customerService.getOrCreateCustomer(phone);

        // Build context
        const context = await contextService.buildCustomerContext(customer);

        // Save customer message
        await db.saveMessage(phone, message, 'customer');

        // Classify intent
        const intent = await ai.classifyIntent(message, 'customer');
        console.log(`🎯 Customer Intent: ${intent}`);

        let response;

        switch (intent) {
            case 'PRODUCT_INQUIRY':
                response = await this.handleProductInquiry(customer, message, context, whatsappClient);
                break;

            case 'PRICE_CHECK':
                response = await this.handlePriceCheck(customer, message, context);
                break;

            case 'PLACE_ORDER':
                response = await this.handlePlaceOrder(customer, message, context, msg, whatsappClient);
                break;

            case 'ORDER_STATUS':
                response = await this.handleOrderStatus(customer, message);
                break;

            case 'BUSINESS_INFO':
                response = await this.handleBusinessInfo(context);
                break;

            case 'GREETING':
                response = await this.handleGreeting(customer, context);
                break;

            case 'COMPLAINT':
                response = await this.handleComplaint(customer, message, msg, whatsappClient);
                break;

            case 'GENERAL_QUESTION':
            case 'UNCLEAR':
            default:
                response = await this.handleGeneralChat(customer, message, context);
                break;
        }

        if (response && typeof response === 'string' && response.trim().length > 0) {
            const sent = await whatsappClient.sendMessage(msg, response);

            if (sent) {
                await db.saveMessage(phone, response, 'assistant');
            }
        }

        await db.trackEvent(phone, `customer.${intent.toLowerCase()}`, { message });
    }

    async handleGreeting(customer, context) {
        return `👋 Hello${customer.name ? ' ' + customer.name : ''}! Welcome to ${context.businessInfo.business_name}.

How can I help you today?
- Browse products
- Check order status
- Ask about pricing
- Get business info

Just tell me what you need! 😊`;
    }

    async handleProductInquiry(customer, message, context, whatsappClient) {
        const products = await productService.searchProducts(message);

        if (products.length === 0) {
            return `Sorry, I couldn't find that product. 

Here are our available products:

${formatter.formatProductList(context.products.slice(0, 5))}

What would you like to order?`;
        }

        if (products.length === 1) {
            const product = products[0];
            return `${formatter.formatProduct(product)}

Would you like to order this? Just say "I want to order ${product.name}"`;
        }

        return `I found these products:\n\n${formatter.formatProductList(products)}

Which one would you like to know more about?`;
    }

    async handlePriceCheck(customer, message, context) {
        const products = await productService.searchProducts(message);

        if (products.length === 0) {
            return `I don't have pricing for that product. 

Available products:
${formatter.formatProductList(context.products.slice(0, 5))}`;
        }

        let response = `💰 *Pricing:*\n\n`;
        products.forEach(product => {
            response += `• ${product.name}: ₦${parseFloat(product.price).toLocaleString()}\n`;
            response += `  (${product.stock_quantity} in stock)\n\n`;
        });

        return response;
    }

    async handlePlaceOrder(customer, message, context, msg, whatsappClient) {
        // Extract order data using AI
        const orderData = await ai.extractOrderData(message, context.products);

        if (!orderData || !orderData.product_name) {
            return `To place an order, please tell me:
1. Which product you want
2. Your delivery address
3. Payment method (cash/transfer/card)

Example: "I want iPhone 13 128GB, deliver to 45 Allen Avenue, I'll pay cash"`;
        }

        // Find the product
        const products = await productService.searchProducts(orderData.product_name);
        if (products.length === 0) {
            return `Sorry, I couldn't find "${orderData.product_name}". Please check the product name and try again.`;
        }

        const product = products[0];

        // Check stock
        if (product.stock_quantity < (orderData.quantity || 1)) {
            return `Sorry, we only have ${product.stock_quantity} units of ${product.name} in stock.`;
        }

        // Check if we need more info
        if (!customer.name) {
            // Update customer with name from order if provided
            if (orderData.customer_name) {
                await customerService.updateCustomer(customer.id, { name: orderData.customer_name });
                customer.name = orderData.customer_name;
            } else {
                return `Great! Before I create your order, what's your name?`;
            }
        }

        if (!orderData.delivery_address && !customer.address) {
            return `Perfect! What's your delivery address?`;
        }

        const deliveryAddress = orderData.delivery_address || customer.address;

        // Create order
        const items = [{
            product_id: product.id,
            name: product.name,
            quantity: orderData.quantity || 1,
            price: product.price
        }];

        const result = await orderService.createOrder(
            customer,
            items,
            deliveryAddress,
            orderData.payment_method,
            orderData.notes
        );

        if (!result.success) {
            return result.message;
        }

        const order = result.order;

        // Notify owner
        await this.notifyOwner(order, whatsappClient);

        // Send confirmation to customer
        return formatter.formatOrder(order) + `\n\n✅ Your order has been created!\n\nWe'll confirm and contact you shortly.\n\nOrder ID: ${order.order_number}`;
    }

    async handleOrderStatus(customer, message) {
        // Extract order number if provided
        const orderMatch = message.match(/ORD-\d+/i);

        if (orderMatch) {
            const order = await orderService.getOrderByNumber(orderMatch[0].toUpperCase());
            if (order && order.customer_phone === customer.phone) {
                return formatter.formatOrder(order);
            }
            return `I couldn't find order ${orderMatch[0]}. Please check the order number.`;
        }

        // Show recent orders
        const orders = await db.getCustomerHistory(customer.id);
        if (orders.length === 0) {
            return `You don't have any orders yet. Would you like to place one?`;
        }

        return `Your recent orders:\n\n${formatter.formatOrderList(orders)}`;
    }

    async handleBusinessInfo(context) {
        const info = context.businessInfo;
        return `📍 *${info.business_name}*

📞 Phone: ${info.business_phone}
📧 Email: ${info.business_email || 'N/A'}
🏢 Address: ${info.business_address}
🕐 Hours: ${info.business_hours}

How can we help you today?`;
    }

    async handleComplaint(customer, message, msg, whatsappClient) {
        // Forward to owner
        const ownerMessage = `⚠️ *CUSTOMER COMPLAINT*\n\n👤 From: ${customer.name || 'Unknown'}\n📞 ${customer.phone}\n\n💬 Message:\n${message}\n\n_Reply to this customer via: "Message ${customer.phone}: your response"_`;

        await whatsappClient.client.sendMessage(
            process.env.BUSINESS_OWNER_PHONE + '@c.us',
            ownerMessage
        );

        return `I'm sorry to hear that! 😔 Your concern has been forwarded to our team. We'll get back to you as soon as possible.\n\nFor urgent matters, please call: ${context.businessInfo.business_phone}`;
    }

    async handleGeneralChat(customer, message, context) {
        const response = await ai.chatWithCustomer(message, context.conversationHistory, context);
        return response;
    }

    async notifyOwner(order, whatsappClient) {
        const notification = formatter.formatOwnerNotification(order);

        try {
            await whatsappClient.client.sendMessage(
                process.env.BUSINESS_OWNER_PHONE + '@c.us',
                notification
            );
            console.log('✅ Owner notified of new order');
        } catch (error) {
            console.error('❌ Failed to notify owner:', error.message);
        }
    }

    // ==================== OWNER HANDLING ====================

    async handleOwnerMessage(msg, phone, message, whatsappClient) {
        const context = await contextService.buildOwnerContext();

        const intent = await ai.classifyIntent(message, 'owner');
        console.log(`🎯 Owner Intent: ${intent}`);

        let response;

        switch (intent) {
            case 'ADD_PRODUCT':
                response = await this.handleAddProduct(message);
                break;

            case 'UPDATE_STOCK':
                response = await this.handleUpdateStock(message, context);
                break;

            case 'VIEW_ORDERS':
                response = await this.handleViewOrders(message);
                break;

            case 'CONFIRM_ORDER':
                response = await this.handleConfirmOrder(message, whatsappClient);
                break;

            case 'CANCEL_ORDER':
                response = await this.handleCancelOrder(message, whatsappClient);
                break;

            case 'MARK_PAID':
                response = await this.handleMarkPaid(message);
                break;

            case 'VIEW_ANALYTICS':
                response = await this.handleViewAnalytics();
                break;

            default:
                response = await this.handleOwnerHelp();
                break;
        }

        if (response) {
            await whatsappClient.sendMessage(msg, response);
        }
    }

    async handleAddProduct(message) {
        const productData = await ai.extractProductData(message);

        if (!productData || !productData.name || !productData.price) {
            return `To add a product, use this format:\n\n"Add product: [Name], ₦[Price], [Stock quantity]"\n\nExample: "Add product: iPhone 13, ₦450000, 10"`;
        }

        const result = await productService.addProduct(
            productData.name,
            productData.description,
            productData.price,
            productData.stock_quantity || 0,
            productData.category
        );

        if (!result.success) {
            return result.message;
        }

        return `✅ Product Added!\n\n${formatter.formatProduct(result.product)}`;
    }

    async handleUpdateStock(message, context) {
        // Extract product name and new stock
        const match = message.match(/update\s+(.+?)\s+stock\s+to\s+(\d+)/i);

        if (!match) {
            return `To update stock, use:\n\n"Update [product name] stock to [quantity]"\n\nExample: "Update iPhone 13 stock to 5"`;
        }

        const productName = match[1].trim();
        const newStock = parseInt(match[2]);

        const products = await productService.searchProducts(productName);
        if (products.length === 0) {
            return `Product "${productName}" not found.`;
        }

        const product = products[0];
        const result = await productService.updateStock(product.id, newStock);

        if (!result.success) {
            return result.message;
        }

        return `✅ Stock Updated!\n\n${product.name}: ${newStock} units`;
    }

    async handleViewOrders(message) {
        let status = null;

        if (message.toLowerCase().includes('pending')) {
            status = 'pending';
        } else if (message.toLowerCase().includes('confirmed')) {
            status = 'confirmed';
        } else if (message.toLowerCase().includes('delivered')) {
            status = 'delivered';
        }

        const orders = await orderService.getOrders(status, 20);
        return formatter.formatOrderList(orders);
    }

    async handleConfirmOrder(message, whatsappClient) {
        const orderMatch = message.match(/ORD-\d+/i);

        if (!orderMatch) {
            return `Please specify the order number.\n\nExample: "Confirm ORD-001"`;
        }

        const orderNumber = orderMatch[0].toUpperCase();
        const order = await orderService.getOrderByNumber(orderNumber);

        if (!order) {
            return `Order ${orderNumber} not found.`;
        }

        const result = await orderService.confirmOrder(order.id);

        if (!result.success) {
            return result.message;
        }

        // Notify customer
        const customerMessage = `✅ Your order ${orderNumber} has been confirmed!\n\nWe're preparing your items and will deliver soon.\n\n${formatter.formatOrder(result.order)}`;

        try {
            await whatsappClient.client.sendMessage(
                order.customer_phone + '@c.us',
                customerMessage
            );
        } catch (error) {
            console.error('Failed to notify customer:', error.message);
        }

        return `✅ Order ${orderNumber} confirmed!\n\nCustomer has been notified.`;
    }

    async handleCancelOrder(message, whatsappClient) {
        const orderMatch = message.match(/cancel\s+(ORD-\d+)(?:\s+(.+))?/i);

        if (!orderMatch) {
            return `Please specify the order number.\n\nExample: "Cancel ORD-001" or "Cancel ORD-001 Out of stock"`;
        }

        const orderNumber = orderMatch[1].toUpperCase();
        const reason = orderMatch[2] || 'Order cancelled by business';

        const order = await orderService.getOrderByNumber(orderNumber);

        if (!order) {
            return `Order ${orderNumber} not found.`;
        }

        const result = await orderService.cancelOrder(order.id, reason);

        if (!result.success) {
            return result.message;
        }

        // Notify customer
        const customerMessage = `❌ Sorry, your order ${orderNumber} has been cancelled.\n\nReason: ${reason}\n\nFor questions, please contact us at ${process.env.BUSINESS_OWNER_PHONE}`;

        try {
            await whatsappClient.client.sendMessage(
                order.customer_phone + '@c.us',
                customerMessage
            );
        } catch (error) {
            console.error('Failed to notify customer:', error.message);
        }

        return `❌ Order ${orderNumber} cancelled.\n\nReason: ${reason}\n\nCustomer has been notified.`;
    }

    async handleMarkPaid(message) {
        const orderMatch = message.match(/ORD-\d+/i);

        if (!orderMatch) {
            return `Please specify the order number.\n\nExample: "Mark ORD-001 as paid"`;
        }

        const orderNumber = orderMatch[0].toUpperCase();
        const order = await orderService.getOrderByNumber(orderNumber);

        if (!order) {
            return `Order ${orderNumber} not found.`;
        }

        // Extract payment method if provided
        let paymentMethod = 'cash';
        if (message.toLowerCase().includes('transfer')) paymentMethod = 'transfer';
        if (message.toLowerCase().includes('card')) paymentMethod = 'card';
        if (message.toLowerCase().includes('pos')) paymentMethod = 'pos';

        const result = await orderService.markAsPaid(order.id, paymentMethod);

        if (!result.success) {
            return result.message;
        }

        return `✅ Payment Recorded!\n\nOrder: ${orderNumber}\nAmount: ₦${parseFloat(order.total_amount).toLocaleString()}\nMethod: ${paymentMethod}`;
    }

    async handleViewAnalytics() {
        const dailyReport = await analyticsService.formatDailyReport();
        const topCustomers = await analyticsService.formatTopCustomers();

        return `${dailyReport}\n\n${topCustomers}`;
    }

    async handleOwnerHelp() {
        return `🔧 *BUSINESS OWNER COMMANDS*

📦 *Products:*
- "Add product: [name], ₦[price], [stock]"
- "Update [product] stock to [number]"

📋 *Orders:*
- "Show pending orders"
- "Show all orders"
- "Confirm ORD-XXX"
- "Cancel ORD-XXX [reason]"
- "Mark ORD-XXX as paid"

📊 *Analytics:*
- "Show today's sales"
- "Show analytics"
- "Top customers"

Just tell me what you need!`;
    }
}

module.exports = new MessageHandler();