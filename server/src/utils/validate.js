// ShopSphere - reusable input validation helpers
//
// Each validator returns null when valid, or a human-readable error
// message. Routes convert messages into 400 responses.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PRODUCT_SORTS = ['newest', 'price_asc', 'price_desc', 'name_asc'];

const asString = (value) => (typeof value === 'string' ? value.trim() : '');

// SQLite rejects NaN bindings with a 500. Route ids must be positive
// integers; invalid values are rejected as 400 before reaching a query.
const parseId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Trimmed, length-checked string field.
const checkText = (value, { label, min = 1, max = 200, required = true } = {}) => {
    const text = asString(value);
    if (!text) {
        return required ? `${label} is required` : null;
    }
    if (text.length < min) {
        return `${label} must be at least ${min} characters`;
    }
    if (text.length > max) {
        return `${label} must be ${max} characters or fewer`;
    }
    return null;
};

const validateRegister = (body = {}) => {
    const nameError = checkText(body.name, { label: 'Name', min: 2, max: 100 });
    if (nameError) return nameError;
    const email = asString(body.email).toLowerCase();
    if (!EMAIL_REGEX.test(email)) return 'Please provide a valid email address';
    if (typeof body.password !== 'string' || body.password.length < 6) {
        return 'Password must be at least 6 characters';
    }
    if (body.password.length > 128) return 'Password must be 128 characters or fewer';
    return null;
};

const validateLogin = (body = {}) => {
    const email = asString(body.email).toLowerCase();
    if (!EMAIL_REGEX.test(email)) return 'Please provide a valid email address';
    if (typeof body.password !== 'string' || body.password.length === 0) {
        return 'Password is required';
    }
    return null;
};

const validateProduct = (body, { partial = false } = {}) => {
    if (!partial || body.name !== undefined) {
        const err = checkText(body.name, { label: 'Product name', min: 2, max: 140 });
        if (err) return err;
    }
    if (body.slug !== undefined && body.slug !== null && body.slug !== '') {
        if (!SLUG_REGEX.test(String(body.slug))) {
            return 'Slug must be lowercase letters, numbers, and hyphens';
        }
    } else if (!partial) {
        return 'Slug is required';
    }
    if (!partial || body.description !== undefined) {
        const err = checkText(body.description, {
            label: 'Description',
            min: 10,
            max: 4000,
            required: false,
        });
        if (err) return err;
        if (!partial && !asString(body.description)) return 'Description is required';
    }
    if (!partial || body.price_cents !== undefined) {
        const price = body.price_cents;
        if (!Number.isInteger(price) || price <= 0) {
            return 'Price must be a positive whole number of cents';
        }
        if (price > 100_000_000) return 'Price is too large';
    }
    if (body.stock !== undefined) {
        const stock = body.stock;
        if (!Number.isInteger(stock) || stock < 0) {
            return 'Stock must be zero or a positive whole number';
        }
    } else if (!partial) {
        return 'Stock is required';
    }
    if (body.category_id !== undefined && body.category_id !== null) {
        if (!Number.isInteger(body.category_id) || body.category_id <= 0) {
            return 'Category must be a valid category id';
        }
    } else if (!partial) {
        return 'Category is required';
    }
    if (body.brand !== undefined && body.brand !== null && typeof body.brand !== 'string') {
        return 'Brand must be text';
    }
    if (body.image_url !== undefined && body.image_url !== null) {
        const img = String(body.image_url);
        if (img.length > 500) return 'Image URL must be 500 characters or fewer';
    }
    if (body.featured !== undefined && body.featured !== null) {
        // API round-trips expose SQLite's 0/1, so accept both forms.
        const featured = body.featured;
        if (typeof featured !== 'boolean' && featured !== 0 && featured !== 1) {
            return 'Featured must be true or false';
        }
    }
    return null;
};

const validateCategory = (body, { partial = false } = {}) => {
    if (!partial || body.name !== undefined) {
        const err = checkText(body.name, { label: 'Category name', min: 2, max: 60 });
        if (err) return err;
    }
    if (!partial || body.slug !== undefined) {
        if (!SLUG_REGEX.test(String(body.slug || ''))) {
            return 'Slug must be lowercase letters, numbers, and hyphens';
        }
    }
    if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
        return 'Description must be text';
    }
    return null;
};

// Cart quantity validation. Returns null when valid, otherwise
// { status, message } so routes can distinguish malformed input (400)
// from a stock conflict (409).
const validateQuantity = (value, stock) => {
    if (!Number.isInteger(value) || value < 1) {
        return { status: 400, message: 'Quantity must be a whole number of at least 1' };
    }
    if (Number.isInteger(stock) && value > stock) {
        return {
            status: 409,
            message:
                stock === 0
                    ? 'This product is out of stock'
                    : `Only ${stock} unit(s) left in stock`,
        };
    }
    return null;
};

const validateShipping = (body = {}) => {
    const fields = [
        ['name', 'Full name', 2, 120],
        ['email', 'Email address', 5, 200],
        ['address', 'Street address', 5, 300],
        ['city', 'City', 2, 100],
        ['postal', 'Postal code', 3, 20],
        ['country', 'Country', 2, 80],
    ];
    for (const [key, label, min, max] of fields) {
        const err = checkText(body[key], { label, min, max });
        if (err) return err;
    }
    if (!EMAIL_REGEX.test(asString(body.email))) {
        return 'Please provide a valid email address';
    }
    if (body.phone !== undefined && body.phone !== null && asString(body.phone) !== '') {
        const phone = asString(body.phone);
        if (phone.length > 30 || !/^[+\d\s()-]+$/.test(phone)) {
            return 'Phone number contains invalid characters';
        }
    }
    return null;
};

// Saved shipping address validation. `line2` and `phone` are optional.
const validateAddress = (body = {}) => {
    const fields = [
        ['full_name', 'Full name', 2, 120],
        ['line1', 'Street address', 5, 300],
        ['city', 'City', 2, 100],
        ['postal_code', 'Postal code', 3, 20],
        ['country', 'Country', 2, 80],
    ];
    for (const [key, label, min, max] of fields) {
        const err = checkText(body[key], { label, min, max });
        if (err) return err;
    }
    if (body.line2 !== undefined && asString(body.line2).length > 300) {
        return 'Address line 2 must be 300 characters or fewer';
    }
    if (body.label !== undefined && asString(body.label).length > 40) {
        return 'Label must be 40 characters or fewer';
    }
    if (body.phone !== undefined && asString(body.phone)) {
        const phone = asString(body.phone);
        if (phone.length > 30 || !/^[+\d\s()-]+$/.test(phone)) {
            return 'Phone number contains invalid characters';
        }
    }
    return null;
};

const validateStatus = (value) => {
    if (!ORDER_STATUSES.includes(value)) {
        return `Status must be one of: ${ORDER_STATUSES.join(', ')}`;
    }
    return null;
};

module.exports = {
    EMAIL_REGEX,
    SLUG_REGEX,
    ORDER_STATUSES,
    PRODUCT_SORTS,
    asString,
    parseId,
    checkText,
    validateRegister,
    validateLogin,
    validateProduct,
    validateCategory,
    validateQuantity,
    validateShipping,
    validateAddress,
    validateStatus,
};
