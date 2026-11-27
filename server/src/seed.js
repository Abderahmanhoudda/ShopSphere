// ShopSphere - demo catalog seeder
//
// Creates the sample categories, sample products, and the demo
// customer account used by the README and E2E tests. Idempotent:
// running it twice never duplicates rows or changes an existing
// demo password.
//
// Usage:  npm run seed
// The products below are clearly SAMPLE DATA for a demo storefront.

const bcrypt = require('bcryptjs');
const { initDb, getDb, getSql, runSql } = require('./db');

const CATEGORIES = [
    { name: 'Electronics', slug: 'electronics', description: 'Audio, wearables, and desk tech' },
    { name: 'Apparel', slug: 'apparel', description: 'Everyday clothing and footwear' },
    { name: 'Home & Living', slug: 'home-living', description: 'Lighting, tableware, and decor' },
    { name: 'Sports & Outdoors', slug: 'sports-outdoors', description: 'Gear for training and trails' },
    { name: 'Accessories', slug: 'accessories', description: 'Bags, wallets, and finishing touches' },
];

// price_cents are integers (cents). Images are locally stored WebP
// photographs in client/public/products - no hotlinks, never 404.
const PRODUCTS = [
    // Electronics
    { slug: 'keystone-wireless-headphones', name: 'Keystone Wireless Headphones', brand: 'Keystone', category: 'electronics', price_cents: 8900, stock: 24, featured: 1, image: 'headphones.webp',
      description: 'Over-ear wireless headphones with active noise cancellation, 40-hour battery life, and memory-foam ear cushions for long listening sessions.' },
    { slug: 'pulse-mini-bluetooth-speaker', name: 'Pulse Mini Bluetooth Speaker', brand: 'Pulse', category: 'electronics', price_cents: 4500, stock: 32, featured: 1, image: 'speaker.webp',
      description: 'Pocket-sized Bluetooth speaker with surprisingly deep bass, IPX5 water resistance, and 12 hours of playtime.' },
    { slug: 'chronofit-smartwatch', name: 'ChronoFit Smartwatch', brand: 'ChronoFit', category: 'electronics', price_cents: 12900, stock: 18, featured: 1, image: 'smartwatch.webp',
      description: 'Fitness-focused smartwatch with heart-rate tracking, sleep insights, and a bright always-on display.' },
    { slug: 'aurora-mechanical-keyboard', name: 'Aurora Mechanical Keyboard', brand: 'Aurora', category: 'electronics', price_cents: 9500, stock: 4, featured: 0, image: 'keyboard.webp',
      description: 'Compact mechanical keyboard with hot-swappable switches, PBT keycaps, and an adjustable white backlight.' },

    // Apparel
    { slug: 'merino-trail-sneakers', name: 'Merino Trail Runner Sneakers', brand: 'Northline', category: 'apparel', price_cents: 11000, stock: 20, featured: 1, image: 'sneakers.webp',
      description: 'Lightweight trail sneakers with a breathable merino-blend upper and a grippy rubber outsole for mixed terrain.' },
    { slug: 'harbor-lightweight-jacket', name: 'Harbor Lightweight Jacket', brand: 'Harbor', category: 'apparel', price_cents: 9500, stock: 15, featured: 0, image: 'jacket.webp',
      description: 'Packable windbreaker with a water-repellent finish, taped seams, and a full-width storage pocket.' },
    { slug: 'classic-cotton-tee', name: 'Classic Cotton Tee', brand: 'Basin', category: 'apparel', price_cents: 2400, stock: 60, featured: 0, image: 'tshirt.webp',
      description: 'Everyday crew-neck tee cut from soft, combed organic cotton with a relaxed, true-to-size fit.' },
    { slug: 'solstice-polarized-sunglasses', name: 'Solstice Polarized Sunglasses', brand: 'Solstice', category: 'apparel', price_cents: 6500, stock: 26, featured: 0, image: 'sunglasses.webp',
      description: 'Polarized acetate sunglasses with UV400 protection and comfortable spring-hinge temples.' },

    // Home & Living
    { slug: 'lumen-ceramic-table-lamp', name: 'Lumen Ceramic Table Lamp', brand: 'Lumen', category: 'home-living', price_cents: 7200, stock: 14, featured: 1, image: 'lamp.webp',
      description: 'Hand-glazed ceramic table lamp with a linen shade that casts a warm, even glow across a desk or bedside table.' },
    { slug: 'terra-stoneware-mug-set', name: 'Terra Stoneware Mug Set', brand: 'Terra', category: 'home-living', price_cents: 3600, stock: 30, featured: 0, image: 'mugs.webp',
      description: 'Set of four stoneware mugs with a speckled matte glaze - dishwasher and microwave safe.' },
    { slug: 'verde-self-watering-planter', name: 'Verde Self-Watering Planter', brand: 'Verde', category: 'home-living', price_cents: 2800, stock: 35, featured: 0, image: 'planter.webp',
      description: 'Self-watering ceramic planter with a drainage tray, ideal for herbs and small leafy plants.' },
    { slug: 'ember-soy-candle', name: 'Ember Soy Candle', brand: 'Ember', category: 'home-living', price_cents: 1800, stock: 50, featured: 0, image: 'candle.webp',
      description: 'Hand-poured soy wax candle with notes of cedar and bergamot and a 45-hour burn time.' },

    // Sports & Outdoors
    { slug: 'flow-yoga-mat', name: 'Flow Yoga Mat', brand: 'Flow', category: 'sports-outdoors', price_cents: 4200, stock: 25, featured: 1, image: 'yogamat.webp',
      description: 'Extra-thick non-slip yoga mat with alignment guides and a handy carrying strap.' },
    { slug: 'alpine-insulated-bottle', name: 'Alpine Insulated Bottle', brand: 'Alpine', category: 'sports-outdoors', price_cents: 3200, stock: 44, featured: 0, image: 'bottle.webp',
      description: 'Double-wall stainless bottle that keeps drinks cold for 24 hours, with a leak-proof twist cap.' },
    { slug: 'trailhead-daypack', name: 'Trailhead Daypack 22L', brand: 'Trailhead', category: 'sports-outdoors', price_cents: 6800, stock: 16, featured: 0, image: 'backpack.webp',
      description: '22-litre daypack with a ventilated back panel, hydration sleeve, and stowable rain cover.' },

    // Accessories
    { slug: 'heritage-leather-wallet', name: 'Heritage Leather Wallet', brand: 'Heritage', category: 'accessories', price_cents: 4800, stock: 28, featured: 0, image: 'wallet.webp',
      description: 'Slim bifold wallet in full-grain leather with six card slots and a hidden note pocket.' },
    { slug: 'atlas-canvas-tote', name: 'Atlas Canvas Tote', brand: 'Atlas', category: 'accessories', price_cents: 3800, stock: 0, featured: 0, image: 'tote.webp',
      description: 'Structured canvas tote with reinforced handles and an interior zip pocket. Currently out of stock.' },
];

// Demo credentials are for LOCAL DEVELOPMENT ONLY. In production the
// demo account is skipped unless SEED_DEMO_USER=1 is explicitly set.
const DEMO_EMAIL = 'demo@shopsphere.dev';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo123';
const CREATE_DEMO_USER =
    process.env.NODE_ENV !== 'production' || process.env.SEED_DEMO_USER === '1';

const seed = () => {
    initDb();
    const db = getDb();

    const run = db.transaction(() => {
        // Categories (upsert by slug - never duplicates)
        const insertCategory = db.prepare(`
            INSERT INTO categories (name, slug, description)
            VALUES (?, ?, ?)
            ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description
        `);
        for (const category of CATEGORIES) {
            insertCategory.run(category.name, category.slug, category.description);
        }

        // Products (upsert by slug; sample data refreshes are safe)
        const insertProduct = db.prepare(`
            INSERT INTO products (name, slug, brand, description, price_cents, stock, image_url, category_id, featured)
            VALUES (@name, @slug, @brand, @description, @price_cents, @stock, @image_url, @category_id, @featured)
            ON CONFLICT(slug) DO UPDATE SET
                name = excluded.name, brand = excluded.brand, description = excluded.description,
                price_cents = excluded.price_cents, stock = excluded.stock,
                image_url = excluded.image_url, category_id = excluded.category_id,
                featured = excluded.featured, updated_at = CURRENT_TIMESTAMP
        `);
        for (const product of PRODUCTS) {
            const category = getSql('SELECT id FROM categories WHERE slug = ?', [product.category]);
            if (!category) throw new Error(`Missing category: ${product.category}`);
            insertProduct.run({
                name: product.name,
                slug: product.slug,
                brand: product.brand,
                description: product.description,
                price_cents: product.price_cents,
                stock: product.stock,
                image_url: `/products/${product.image}`,
                category_id: category.id,
                featured: product.featured,
            });
        }

        // Demo customer (created once; existing password is left untouched)
        if (
            CREATE_DEMO_USER &&
            !getSql('SELECT id FROM users WHERE email = ?', [DEMO_EMAIL])
        ) {
            runSql('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [
                'Demo Customer',
                DEMO_EMAIL,
                bcrypt.hashSync(DEMO_PASSWORD, 10),
            ]);
        }
    });

    run();

    const counts = {
        categories: getSql('SELECT COUNT(*) AS c FROM categories').c,
        products: getSql('SELECT COUNT(*) AS c FROM products').c,
        users: getSql('SELECT COUNT(*) AS c FROM users').c,
    };
    console.log(
        `Seed complete - ${counts.categories} categories, ${counts.products} products, ${counts.users} user(s).`
    );
    if (CREATE_DEMO_USER && process.env.NODE_ENV !== 'production') {
        console.log(`Local demo sign-in: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    } else if (!CREATE_DEMO_USER) {
        console.log('Demo account skipped (production). Use npm run seed:admin to create an admin.');
    }
};

seed();
