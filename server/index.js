// ShopSphere - server entry point
// Starts the Express API on the configured port (default 5001).

const { createApp } = require('./src/app');
const { PORT } = require('./src/config');

const app = createApp();

app.listen(PORT, () => {
    console.log(`ShopSphere API listening on http://localhost:${PORT}`);
});
