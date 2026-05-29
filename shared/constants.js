const ORDER_STATUS = {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PREPARING: 'preparing',
    IN_TRANSIT: 'in_transit',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled'
};

const PROJECT_STATUS = {
    PENDING: 'pending',
    IN_PROGRESS: 'in_progress',
    REVIEW: 'review',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};

const PAYMENT_STATUS = {
    UNPAID: 'unpaid',
    PARTIAL: 'partial',
    PAID: 'paid',
    REFUNDED: 'refunded'
};

const USER_ROLES = {
    OWNER: 'owner',
    ADMIN: 'admin',
    SALES: 'sales',
    SUPPORT: 'support'
};

const BUSINESS_TYPES = {
    PRODUCT: 'product',
    SERVICE: 'service'
};

module.exports = {
    ORDER_STATUS,
    PROJECT_STATUS,
    PAYMENT_STATUS,
    USER_ROLES,
    BUSINESS_TYPES
};