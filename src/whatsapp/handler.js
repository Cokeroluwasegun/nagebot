const db = require('../db/queries');
const ai = require('../ai/groq');
const productService = require('../services/product.service');
const orderService = require('../services/order.service');
const projectService = require('../services/project.service');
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
        let customer = await customerService.getOrCreateCustomer(phone);

        const context = await contextService.buildCustomerContext(customer);
        const businessType = context.businessInfo?.business_type || process.env.BUSINESS_TYPE || 'product';

        await db.saveMessage(phone, message, 'customer');

        const intent = await ai.classifyIntent(message, 'customer', businessType);
        console.log(`🎯 Customer Intent: ${intent}`);

        let response;

        if (businessType === 'service') {
            response = await this.handleServiceCustomer(intent, customer, message, context, msg, whatsappClient);
        } else {
            response = await this.handleProductCustomer(intent, customer, message, context, msg, whatsappClient);
        }

        if (response && typeof response === 'string' && response.trim().length > 0) {
            const sent = await whatsappClient.sendMessage(msg, response);

            if (sent) {
                await db.saveMessage(phone, response, 'assistant');
            }
        }

        await db.trackEvent(phone, `customer.${intent.toLowerCase()}`, { message });
    }

    // ==================== PRODUCT CUSTOMER HANDLERS ====================

    async handleProductCustomer(intent, customer, message, context, msg, whatsappClient) {
        switch (intent) {
            case 'PRODUCT_INQUIRY':
                return await this.handleProductInquiry(customer, message, context);

            case 'PRICE_CHECK':
                return await this.handlePriceCheck(customer, message, context);

            case 'PLACE_ORDER':
                return await this.handlePlaceOrder(customer, message, context, msg, whatsappClient);

            case 'ORDER_STATUS':
                return await this.handleOrderStatus(customer, message);

            case 'BUSINESS_INFO':
                return await this.handleBusinessInfo(context);

            case 'GREETING':
                return await this.handleGreeting(customer, context, 'product');

            case 'COMPLAINT':
                return await this.handleComplaint(customer, message, msg, whatsappClient);

            case 'GENERAL_QUESTION':
            case 'UNCLEAR':
            default:
                return await this.handleGeneralChat(customer, message, context);
        }
    }

    async handleProductInquiry(customer, message, context) {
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
        const orderData = await ai.extractOrderData(message, context.products);

        if (!orderData || !orderData.product_name) {
            return `To place an order, please tell me:
1. Which product you want
2. Your delivery address
3. Payment method (optional)

Example: "I want iPhone 13, deliver to 45 Allen Avenue, I'll pay cash"`;
        }

        const products = await productService.searchProducts(orderData.product_name);
        if (products.length === 0) {
            return `Sorry, I couldn't find "${orderData.product_name}". Please check the product name.`;
        }

        const product = products[0];

        if (product.stock_quantity < (orderData.quantity || 1)) {
            return `Sorry, we only have ${product.stock_quantity} units of ${product.name} in stock.`;
        }

        if (!customer.name) {
            return `Great! Before I create your order, what's your name?`;
        }

        if (!orderData.delivery_address && !customer.address) {
            return `Perfect! What's your delivery address?`;
        }

        const deliveryAddress = orderData.delivery_address || customer.address;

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

        await this.notifyOwner(order, whatsappClient, 'order');

        return formatter.formatOrder(order) + `\n\n✅ Your order has been created!\n\nWe'll confirm and contact you shortly.\n\nOrder ID: ${order.order_number}`;
    }

    async handleOrderStatus(customer, message) {
        const orderMatch = message.match(/ORD-\d+/i);

        if (orderMatch) {
            const order = await orderService.getOrderByNumber(orderMatch[0].toUpperCase());
            if (order && order.customer_phone === customer.phone) {
                return formatter.formatOrder(order);
            }
            return `I couldn't find order ${orderMatch[0]}.`;
        }

        const orders = await db.getCustomerHistory(customer.id, 'product');
        if (orders.length === 0) {
            return `You don't have any orders yet. Would you like to place one?`;
        }

        return `Your recent orders:\n\n${formatter.formatOrderList(orders)}`;
    }

    // ==================== SERVICE CUSTOMER HANDLERS ====================

    async handleServiceCustomer(intent, customer, message, context, msg, whatsappClient) {
        switch (intent) {
            case 'SERVICE_INQUIRY':
                return await this.handleServiceInquiry(customer, message, context);

            case 'PRICING_REQUEST':
                return await this.handleServicePricing(customer, message, context);

            case 'START_PROJECT':
                return await this.handleStartProject(customer, message, context, msg, whatsappClient);

            case 'PROJECT_STATUS':
                return await this.handleProjectStatus(customer, message);

            case 'REQUIREMENT_DISCUSSION':
                return await this.handleRequirementDiscussion(customer, message, context);

            case 'PORTFOLIO_REQUEST':
                return await this.handlePortfolioRequest(context);

            case 'CONSULTATION_REQUEST':
                return await this.handleConsultationRequest(customer, context);

            case 'BUSINESS_INFO':
                return await this.handleBusinessInfo(context);

            case 'GREETING':
                return await this.handleGreeting(customer, context, 'service');

            case 'COMPLAINT':
                return await this.handleComplaint(customer, message, msg, whatsappClient);

            case 'GENERAL_QUESTION':
            case 'UNCLEAR':
            default:
                return await this.handleGeneralChat(customer, message, context);
        }
    }

    async handleServiceInquiry(customer, message, context) {
        const services = await db.searchServices(message);

        if (services.length === 0) {
            return `Here are all our services:\n\n${formatter.formatServiceList(context.services)}

Which service interests you?`;
        }

        if (services.length === 1) {
            const service = services[0];
            const packages = await db.getPackagesByService(service.id);

            let response = formatter.formatService(service);

            if (packages.length > 0) {
                response += `\n\n📦 *Available Packages:*\n\n`;
                packages.forEach(pkg => {
                    response += `*${pkg.name}* - ₦${parseFloat(pkg.price).toLocaleString()}\n`;
                    response += `⏰ ${pkg.delivery_time}\n\n`;
                });
            }

            response += `\nInterested? Tell me more about what you need!`;
            return response;
        }

        return `I found these services:\n\n${formatter.formatServiceList(services)}

Which one would you like to know more about?`;
    }

    async handleServicePricing(customer, message, context) {
        return `💰 *Our Pricing:*\n\n${formatter.formatServiceList(context.services)}

Prices vary based on your specific requirements. Tell me what you need and I'll give you an accurate quote!`;
    }

    async handleStartProject(customer, message, context, msg, whatsappClient) {
        const projectData = await ai.extractProjectData(message, context.services);

        if (!projectData || !projectData.service_name) {
            return `To start a project, I need to know:
1. Which service you need
2. Your specific requirements
3. Your deadline (if any)

Example: "I need a business website with 5 pages, ready in 3 weeks"`;
        }

        const services = await db.searchServices(projectData.service_name);
        if (services.length === 0) {
            return `Sorry, I couldn't find that service. Here's what we offer:\n\n${formatter.formatServiceList(context.services)}`;
        }

        const service = services[0];

        if (!customer.name) {
            return `Great! Before we start, what's your name?`;
        }

        if (!projectData.requirements) {
            return `Perfect! Can you tell me more about what you need for your ${service.name}?`;
        }

        const packages = await db.getPackagesByService(service.id);
        let totalAmount = service.base_price;
        let packageId = null;
        let packageName = null;

        if (packages.length > 0 && projectData.package_name) {
            const matchedPackage = packages.find(p =>
                p.name.toLowerCase().includes(projectData.package_name.toLowerCase())
            );
            if (matchedPackage) {
                totalAmount = matchedPackage.price;
                packageId = matchedPackage.id;
                packageName = matchedPackage.name;
            }
        }

        const result = await projectService.createProject(
            customer,
            service.id,
            service.name,
            packageId,
            packageName,
            totalAmount,
            projectData.requirements,
            projectData.deadline
        );

        if (!result.success) {
            return result.message;
        }

        const project = result.project;

        await this.notifyOwner(project, whatsappClient, 'project');

        const depositPercentage = process.env.DEPOSIT_PERCENTAGE || 50;

        return formatter.formatProject(project) + `\n\n✅ Your project has been created!

*Next Steps:*
1. Pay ${depositPercentage}% deposit: ₦${parseFloat(project.deposit_amount).toLocaleString()}
2. We'll confirm and start work
3. You pay the balance on completion

We'll contact you shortly to discuss details!

Project ID: ${project.project_number}`;
    }

    async handleProjectStatus(customer, message) {
        const projectMatch = message.match(/PRJ-\d+/i);

        if (projectMatch) {
            const project = await projectService.getProjectByNumber(projectMatch[0].toUpperCase());
            if (project && project.customer_phone === customer.phone) {
                return formatter.formatProject(project);
            }
            return `I couldn't find project ${projectMatch[0]}.`;
        }

        const projects = await db.getCustomerHistory(customer.id, 'service');
        if (projects.length === 0) {
            return `You don't have any projects yet. Would you like to start one?`;
        }

        return `Your projects:\n\n${formatter.formatProjectList(projects)}`;
    }

    async handleRequirementDiscussion(customer, message, context) {
        return await ai.chatWithCustomer(message, context.conversationHistory, context);
    }

    async handlePortfolioRequest(context) {
        const portfolioUrl = context.businessInfo.portfolio_url || process.env.PORTFOLIO_URL;

        if (portfolioUrl) {
            return `📸 *Our Portfolio*

Check out our previous work here:
${portfolioUrl}

See something you like? Let's discuss your project!`;
        }

        return `We'd love to share our work with you! Please contact us directly at ${context.businessInfo.business_phone} to see our portfolio.`;
    }

    async handleConsultationRequest(customer, context) {
        const consultationFee = process.env.CONSULTATION_FEE || 0;

        let response = `📞 *Schedule a Consultation*

We'd love to discuss your project in detail!

`;

        if (consultationFee > 0) {
            response += `Consultation fee: ₦${parseInt(consultationFee).toLocaleString()}\n\n`;
        } else {
            response += `Free consultation!\n\n`;
        }

        response += `Contact us:
📱 ${context.businessInfo.business_phone}
📧 ${context.businessInfo.business_email || 'Via WhatsApp'}

Or share your requirements here and we'll get back to you!`;

        return response;
    }

    // ==================== COMMON HANDLERS ====================

    async handleGreeting(customer, context, businessType) {
        const businessTypeLabel = businessType === 'service' ? 'agency' : 'business';

        return `👋 Hello${customer.name ? ' ' + customer.name : ''}! Welcome to ${context.businessInfo.business_name}.

How can I help you today?
${businessType === 'service'
                ? '• Explore our services\n• Get a quote\n• Start a project\n• Check project status'
                : '• Browse products\n• Check prices\n• Place an order\n• Track your order'}

Just tell me what you need! 😊`;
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
        const ownerMessage = `⚠️ *CUSTOMER COMPLAINT*\n\n👤 From: ${customer.name || 'Unknown'}\n📞 ${customer.phone}\n\n💬 Message:\n${message}\n\n_Reply: "Message ${customer.phone}: your response"_`;

        try {
            await whatsappClient.client.sendMessage(
                process.env.BUSINESS_OWNER_PHONE + '@c.us',
                ownerMessage
            );
        } catch (error) {
            console.error('Failed to notify owner:', error.message);
        }

        return `I'm sorry to hear that! 😔 Your concern has been forwarded to our team. We'll get back to you ASAP.\n\nFor urgent matters: ${process.env.BUSINESS_OWNER_PHONE}`;
    }

    async handleGeneralChat(customer, message, context) {
        const response = await ai.chatWithCustomer(message, context.conversationHistory, context);
        return response;
    }

    async notifyOwner(item, whatsappClient, type) {
        let notification;

        if (type === 'project') {
            notification = formatter.formatOwnerProjectNotification(item);
        } else {
            notification = formatter.formatOwnerNotification(item);
        }

        try {
            await whatsappClient.client.sendMessage(
                process.env.BUSINESS_OWNER_PHONE + '@c.us',
                notification
            );
            console.log(`✅ Owner notified of new ${type}`);
        } catch (error) {
            console.error(`❌ Failed to notify owner:`, error.message);
        }
    }

    // ==================== OWNER HANDLING ====================

    async handleOwnerMessage(msg, phone, message, whatsappClient) {
        const context = await contextService.buildOwnerContext();
        const businessType = context.businessType;

        const intent = await ai.classifyIntent(message, 'owner', businessType);
        console.log(`🎯 Owner Intent: ${intent}`);

        let response;

        switch (intent) {
            case 'ADD_ITEM':
                response = await this.handleAddItem(message, businessType);
                break;

            case 'UPDATE_STOCK':
                response = await this.handleUpdateStock(message, context);
                break;

            case 'VIEW_ORDERS':
                response = await this.handleViewOrders(message, businessType);
                break;

            case 'CONFIRM_ORDER':
                response = await this.handleConfirmOrder(message, whatsappClient, businessType);
                break;

            case 'CANCEL_ORDER':
                response = await this.handleCancelOrder(message, whatsappClient, businessType);
                break;

            case 'MARK_PAID':
                response = await this.handleMarkPaid(message, businessType);
                break;

            case 'VIEW_ANALYTICS':
                response = await this.handleViewAnalytics(businessType);
                break;

            default:
                response = await this.handleOwnerHelp(businessType);
                break;
        }

        if (response) {
            await whatsappClient.sendMessage(msg, response);
        }
    }

    async handleAddItem(message, businessType) {
        const itemData = await ai.extractProductData(message);

        if (!itemData || !itemData.name || !itemData.price) {
            return `To add ${businessType === 'service' ? 'a service' : 'a product'}, use:\n\n"Add ${businessType === 'service' ? 'service' : 'product'}: [Name], ₦[Price], ${businessType === 'service' ? '[Delivery time]' : '[Stock]'}"\n\nExample: "${businessType === 'service' ? 'Add service: Logo Design, ₦25000, 3-5 days' : 'Add product: iPhone 13, ₦450000, 10'}"`;
        }

        let result;

        if (businessType === 'service') {
            result = await db.createService(
                itemData.name,
                itemData.description,
                itemData.price,
                itemData.delivery_time || 'Contact for timeline',
                itemData.category
            );
            return `✅ Service Added!\n\n${formatter.formatService(result)}`;
        } else {
            result = await productService.addProduct(
                itemData.name,
                itemData.description,
                itemData.price,
                itemData.stock_quantity || 0,
                itemData.category
            );
            return `✅ Product Added!\n\n${formatter.formatProduct(result.product)}`;
        }
    }

    async handleUpdateStock(message, context) {
        const match = message.match(/update\s+(.+?)\s+stock\s+to\s+(\d+)/i);

        if (!match) {
            return `To update stock:\n\n"Update [product name] stock to [quantity]"\n\nExample: "Update iPhone 13 stock to 5"`;
        }

        const productName = match[1].trim();
        const newStock = parseInt(match[2]);

        const products = await productService.searchProducts(productName);
        if (products.length === 0) {
            return `Product "${productName}" not found.`;
        }

        const product = products[0];
        await productService.updateStock(product.id, newStock);

        return `✅ Stock Updated!\n\n${product.name}: ${newStock} units`;
    }

    async handleViewOrders(message, businessType) {
        let status = null;

        if (message.toLowerCase().includes('pending')) {
            status = 'pending';
        } else if (message.toLowerCase().includes('confirmed') || message.toLowerCase().includes('progress')) {
            status = businessType === 'service' ? 'in_progress' : 'confirmed';
        } else if (message.toLowerCase().includes('completed') || message.toLowerCase().includes('delivered')) {
            status = businessType === 'service' ? 'completed' : 'delivered';
        }

        if (businessType === 'service') {
            const projects = await projectService.getProjects(status, 20);
            return formatter.formatProjectList(projects);
        } else {
            const orders = await orderService.getOrders(status, 20);
            return formatter.formatOrderList(orders);
        }
    }

    async handleConfirmOrder(message, whatsappClient, businessType) {
        const numberMatch = message.match(/(ORD|PRJ)-\d+/i);

        if (!numberMatch) {
            return `Please specify the ${businessType === 'service' ? 'project' : 'order'} number.\n\nExample: "Confirm ${businessType === 'service' ? 'PRJ' : 'ORD'}-001"`;
        }

        const number = numberMatch[0].toUpperCase();

        if (businessType === 'service') {
            const project = await projectService.getProjectByNumber(number);
            if (!project) return `Project ${number} not found.`;

            const result = await projectService.confirmProject(project.id);
            if (!result.success) return result.message;

            const customerMessage = `✅ Your project ${number} has been confirmed!\n\nWe're starting work on it now.\n\n${formatter.formatProject(result.project)}`;

            try {
                await whatsappClient.client.sendMessage(
                    project.customer_phone + '@c.us',
                    customerMessage
                );
            } catch (error) {
                console.error('Failed to notify customer:', error.message);
            }

            return `✅ Project ${number} confirmed and started!\n\nCustomer has been notified.`;
        } else {
            const order = await orderService.getOrderByNumber(number);
            if (!order) return `Order ${number} not found.`;

            const result = await orderService.confirmOrder(order.id);
            if (!result.success) return result.message;

            const customerMessage = `✅ Your order ${number} has been confirmed!\n\nWe're preparing your items.\n\n${formatter.formatOrder(result.order)}`;

            try {
                await whatsappClient.client.sendMessage(
                    order.customer_phone + '@c.us',
                    customerMessage
                );
            } catch (error) {
                console.error('Failed to notify customer:', error.message);
            }

            return `✅ Order ${number} confirmed!\n\nCustomer has been notified.`;
        }
    }

    async handleCancelOrder(message, whatsappClient, businessType) {
        const match = message.match(/cancel\s+(ORD|PRJ)-\d+(?:\s+(.+))?/i);

        if (!match) {
            return `Specify the number and reason:\n\nExample: "Cancel ${businessType === 'service' ? 'PRJ' : 'ORD'}-001 Out of stock"`;
        }

        const number = match[1].toUpperCase();
        const reason = match[2] || 'Cancelled by business';

        if (businessType === 'service') {
            const project = await projectService.getProjectByNumber(number);
            if (!project) return `Project ${number} not found.`;

            const result = await projectService.cancelProject(project.id, reason);
            if (!result.success) return result.message;

            const customerMessage = `❌ Sorry, your project ${number} has been cancelled.\n\nReason: ${reason}\n\nContact: ${process.env.BUSINESS_OWNER_PHONE}`;

            try {
                await whatsappClient.client.sendMessage(
                    project.customer_phone + '@c.us',
                    customerMessage
                );
            } catch (error) {
                console.error('Failed to notify customer:', error.message);
            }

            return `❌ Project ${number} cancelled.\n\nCustomer has been notified.`;
        } else {
            const order = await orderService.getOrderByNumber(number);
            if (!order) return `Order ${number} not found.`;

            const result = await orderService.cancelOrder(order.id, reason);
            if (!result.success) return result.message;

            const customerMessage = `❌ Sorry, your order ${number} has been cancelled.\n\nReason: ${reason}\n\nContact: ${process.env.BUSINESS_OWNER_PHONE}`;

            try {
                await whatsappClient.client.sendMessage(
                    order.customer_phone + '@c.us',
                    customerMessage
                );
            } catch (error) {
                console.error('Failed to notify customer:', error.message);
            }

            return `❌ Order ${number} cancelled.\n\nCustomer has been notified.`;
        }
    }

    async handleMarkPaid(message, businessType) {
        const numberMatch = message.match(/(ORD|PRJ)-\d+/i);

        if (!numberMatch) {
            return `Specify the number:\n\nExample: "Mark ${businessType === 'service' ? 'PRJ' : 'ORD'}-001 as paid"`;
        }

        const number = numberMatch[0].toUpperCase();

        if (businessType === 'service') {
            const project = await projectService.getProjectByNumber(number);
            if (!project) return `Project ${number} not found.`;

            const isDeposit = message.toLowerCase().includes('deposit');
            const result = isDeposit
                ? await projectService.markDepositPaid(project.id)
                : await projectService.markFullyPaid(project.id);

            if (!result.success) return result.message;

            const amount = isDeposit ? project.deposit_amount : project.total_amount;
            return `✅ Payment Recorded!\n\nProject: ${number}\nAmount: ₦${parseFloat(amount).toLocaleString()}\nType: ${isDeposit ? 'Deposit' : 'Full Payment'}`;
        } else {
            const order = await orderService.getOrderByNumber(number);
            if (!order) return `Order ${number} not found.`;

            let paymentMethod = 'cash';
            if (message.toLowerCase().includes('transfer')) paymentMethod = 'transfer';
            if (message.toLowerCase().includes('card')) paymentMethod = 'card';

            const result = await orderService.markAsPaid(order.id, paymentMethod);
            if (!result.success) return result.message;

            return `✅ Payment Recorded!\n\nOrder: ${number}\nAmount: ₦${parseFloat(order.total_amount).toLocaleString()}\nMethod: ${paymentMethod}`;
        }
    }

    async handleViewAnalytics(businessType) {
        const stats = await db.getDailyStats(businessType);
        const topCustomers = await db.getTopCustomers(5);

        const statsFormatted = businessType === 'service'
            ? formatter.formatDailyStatsService(stats)
            : formatter.formatDailyStatsProduct(stats);

        const customersFormatted = formatter.formatTopCustomers(topCustomers);

        return `${statsFormatted}\n\n${customersFormatted}`;
    }

    async handleOwnerHelp(businessType) {
        if (businessType === 'service') {
            return `🔧 *BUSINESS OWNER COMMANDS*

💼 *Services:*
- "Add service: [name], ₦[price], [delivery time]"

📋 *Projects:*
- "Show pending projects"
- "Show all projects"
- "Confirm PRJ-XXX"
- "Cancel PRJ-XXX [reason]"
- "Mark PRJ-XXX deposit as paid"
- "Mark PRJ-XXX as paid"

📊 *Analytics:*
- "Show today's sales"
- "Show analytics"

Just tell me what you need!`;
        } else {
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

Just tell me what you need!`;
        }
    }
}

module.exports = new MessageHandler();