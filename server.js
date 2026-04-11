require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 8080;

// Dynamic endpoint for environment variables in the frontend
app.get('/js/env-config.js', (req, res) => {
    const config = {
        FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
        FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
        FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
        FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
        FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
        FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
        GEMINI_API_KEY: process.env.GEMINI_API_KEY
    };
    res.type('application/javascript');
    res.send(`window.env = ${JSON.stringify(config)};`);
});

// Serve static files from the current directory
app.use(express.static(path.join(__dirname)));

// Handle Single Page Application routing (fallback to index.html)
app.get('*', (req, res) => {
    // Check if the request is for a specific HTML file, else serve index.html
    const requestedPath = path.join(__dirname, req.path);
    if (req.path.endsWith('.html')) {
        res.sendFile(requestedPath);
    } else {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`ImgNodus Nodal Server running on http://0.0.0.0:${PORT}`);
});
