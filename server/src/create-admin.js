// ShopSphere - safe admin account bootstrap (development helper)
//
// Rules:
// - Never contains a hardcoded password: values come from the
//   ADMIN_EMAIL / ADMIN_PASSWORD environment variables.
// - If ADMIN_PASSWORD is omitted, a strong random password is
//   generated and printed ONCE (development convenience only).
// - In production (NODE_ENV=production) an explicit strong
//   ADMIN_PASSWORD is mandatory - the script refuses to guess.
//
// Usage:
//   ADMIN_EMAIL=admin@shopsphere.dev npm run seed:admin
//   npm run seed:admin            # generates + prints a password

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { initDb, getSql, runSql } = require('./db');

const isProduction = process.env.NODE_ENV === 'production';

const generatePassword = () => {
    // 24 url-safe characters from the OS CSPRNG
    return crypto.randomBytes(18).toString('base64url');
};

const main = () => {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        console.error('ADMIN_EMAIL must be a valid email address.');
        console.error('Example: ADMIN_EMAIL=admin@shopsphere.dev npm run seed:admin');
        process.exit(1);
    }

    let password = process.env.ADMIN_PASSWORD || '';
    let generated = false;
    if (!password) {
        if (isProduction) {
            console.error('ADMIN_PASSWORD is required when NODE_ENV=production.');
            process.exit(1);
        }
        password = generatePassword();
        generated = true;
    }
    if (password.length < 8) {
        console.error('ADMIN_PASSWORD must be at least 8 characters.');
        process.exit(1);
    }

    initDb();

    const existing = getSql('SELECT id, role FROM users WHERE email = ?', [email]);
    const hash = bcrypt.hashSync(password, 10);

    if (existing) {
        runSql('UPDATE users SET password = ?, role = ? WHERE id = ?', [hash, 'admin', existing.id]);
        console.log(`Updated existing account ${email} to the admin role.`);
    } else {
        const name = process.env.ADMIN_NAME || 'Store Administrator';
        runSql('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
            name,
            email,
            hash,
            'admin',
        ]);
        console.log(`Created admin account ${email}.`);
    }

    if (generated) {
        console.log('');
        console.log('Generated password (shown once - store it now):');
        console.log(`  ${email}`);
        console.log(`  ${password}`);
        console.log('');
        console.log('Set ADMIN_PASSWORD yourself next time to choose the value.');
    } else {
        console.log('Password was taken from ADMIN_PASSWORD (not displayed).');
    }
};

main();
