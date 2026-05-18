const db = require('../db/queries');

class ProductService {
    async addProduct(name, description, price, stock, category = null) {
        try {
            const product = await db.createProduct(name, description, price, stock, category);
            return {
                success: true,
                product: product
            };
        } catch (error) {
            console.error('Product creation error:', error);
            return {
                success: false,
                message: 'Sorry, I had trouble adding that product. Please try again.'
            };
        }
    }

    async searchProducts(searchTerm) {
        const products = await db.searchProducts(searchTerm);
        return products;
    }

    async getAllProducts(availableOnly = true) {
        return await db.getProducts(availableOnly);
    }

    async updateStock(productId, quantity) {
        try {
            const product = await db.updateStock(productId, quantity);
            return {
                success: true,
                product: product
            };
        } catch (error) {
            console.error('Stock update error:', error);
            return {
                success: false,
                message: 'Sorry, I had trouble updating stock. Please try again.'
            };
        }
    }

    async checkAvailability(productName) {
        const products = await db.searchProducts(productName);
        return products.filter(p => p.stock_quantity > 0);
    }
}

module.exports = new ProductService();