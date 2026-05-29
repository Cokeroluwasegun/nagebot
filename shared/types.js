/**
 * Shared TypeScript-style types (JSDoc for now)
 */

/**
 * @typedef {Object} BusinessConfig
 * @property {string} id
 * @property {string} business_name
 * @property {'product'|'service'} business_type
 * @property {string} business_phone
 * @property {string} business_email
 * @property {string} business_address
 * @property {string} business_hours
 */

/**
 * @typedef {Object} Product
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {number} price
 * @property {number} stock_quantity
 * @property {string} category
 * @property {boolean} is_available
 */

/**
 * @typedef {Object} Service
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {number} base_price
 * @property {string} delivery_time
 * @property {string[]} features
 */

/**
 * @typedef {Object} Order
 * @property {string} id
 * @property {string} order_number
 * @property {string} customer_id
 * @property {string} customer_name
 * @property {string} customer_phone
 * @property {number} total_amount
 * @property {'pending'|'confirmed'|'delivered'|'cancelled'} status
 * @property {'unpaid'|'paid'} payment_status
 */

/**
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} project_number
 * @property {string} customer_id
 * @property {string} service_name
 * @property {number} total_amount
 * @property {number} deposit_amount
 * @property {boolean} deposit_paid
 * @property {'pending'|'in_progress'|'completed'|'cancelled'} status
 */

/**
 * @typedef {Object} Customer
 * @property {string} id
 * @property {string} name
 * @property {string} phone
 * @property {string} email
 * @property {number} total_orders
 * @property {number} total_spent
 */

/**
 * @typedef {Object} DailyStats
 * @property {number} total_orders
 * @property {number} pending_orders
 * @property {number} total_revenue
 * @property {number} paid_revenue
 */

module.exports = {};