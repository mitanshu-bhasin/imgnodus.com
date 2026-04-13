require('dotenv').config();
const express = require('express');
const path = require('path');
const axios = require('axios');
const admin = require('firebase-admin');
const cors = require('cors');
const vision = require('@google-cloud/vision');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// NOWPayments Configuration
const NOWPAYMENTS_API_KEY = '86K0VTM-V8WMY1Y-GYW0ZRG-B9QY47C';
const NOWPAYMENTS_API_URL = 'https://api.nowpayments.io/v1';

// Initialize Firebase Admin with credentials from env
try {
    admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'explyras',
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'explyras.firebasestorage.app'
    });
    console.log('[Root Server] Firebase Admin initialized');
} catch (err) {
    if (!/already exists/.test(err.message)) {
        console.error('Firebase Admin init error:', err.message);
    }
}
const db = admin.firestore();

// Initialize Vision Client with service account
const visionClient = new vision.ImageAnnotatorClient({
    keyFilename: path.join(__dirname, 'explyras-d9741e80e2f3.json')
});

// ── VISION AI SCANNING ──
app.post('/v1/vision/scan', async (req, res) => {
    try {
        const { image } = req.body; // base64 string
        if (!image) return res.status(400).json({ error: 'Missing image data' });

        const [result] = await visionClient.safeSearchDetection({
            image: { content: image }
        });

        const safeSearch = result.safeSearchAnnotation;
        if (!safeSearch) {
            return res.json({ isSafe: true, safetyScore: 100, reason: "No safety data returned", action: "ALLOW" });
        }

        const likelihoodMap = { 'VERY_UNLIKELY': 0, 'UNLIKELY': 10, 'POSSIBLE': 50, 'LIKELY': 80, 'VERY_LIKELY': 100, 'UNKNOWN': 0 };
        const sc = {
            adult: likelihoodMap[safeSearch.adult] || 0,
            medical: likelihoodMap[safeSearch.medical] || 0,
            violence: likelihoodMap[safeSearch.violence] || 0,
            racy: likelihoodMap[safeSearch.racy] || 0,
        };

        const maxViolation = Math.max(sc.adult, sc.medical, sc.violence, sc.racy);
        const isSafe = maxViolation < 80;

        let reason = "Image passed security scan.";
        if (sc.adult >= 80) reason = "Adult/Explicit content detected.";
        else if (sc.violence >= 80) reason = "Graphic violence detected.";
        else if (sc.racy >= 80) reason = "Inappropriate/Racy content detected.";
        else if (maxViolation >= 50) reason = "Suspicious content flagged for manual review.";

        res.json({
            isSafe: isSafe,
            safetyScore: 100 - maxViolation,
            reason: reason,
            action: isSafe ? "ALLOW" : "BLOCK"
        });
    } catch (error) {
        console.error('Vision AI Error:', error.message);
        // Fail-safe: allow on error but log it
        res.json({ isSafe: true, safetyScore: 100, reason: "Scan bypassed due to server error", action: "ALLOW" });
    }
});

// ── CRYPTO PAYMENTS (NOWPAYMENTS) ──

// Create Invoice
app.post('/v1/payment/create-crypto-invoice', async (req, res) => {
    try {
        const { uid, email, amount, currency = 'usd' } = req.body;
        if (!uid || !email) return res.status(400).json({ error: 'Missing uid or email' });

        const response = await axios.post(`${NOWPAYMENTS_API_URL}/invoice`, {
            price_amount: amount || 9.99,
            price_currency: currency,
            order_id: `PRO_${uid}_${Date.now()}`,
            order_description: 'ImgNodus Pro Plan Subscription (1 Year)',
            success_url: 'https://imgnodus.com/dashboard.html?payment=success',
            cancel_url: 'https://imgnodus.com/dashboard.html?payment=cancel'
        }, {
            headers: { 'x-api-key': NOWPAYMENTS_API_KEY, 'Content-Type': 'application/json' }
        });

        res.json(response.data);
    } catch (error) {
        console.error('NOWPayments Create Invoice Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to create crypto invoice' });
    }
});

// Check Status and Upgrade User
app.get('/v1/payment/check-crypto-status/:invoiceId', async (req, res) => {
    try {
        const { invoiceId } = req.params;
        const { uid } = req.query;

        const response = await axios.get(`${NOWPAYMENTS_API_URL}/payment/?invoice_id=${invoiceId}`, {
            headers: { 'x-api-key': NOWPAYMENTS_API_KEY }
        });

        const payments = response.data.data;
        if (!payments || payments.length === 0) {
            return res.json({ status: 'waiting', message: 'No payment detected yet.' });
        }

        const latestPayment = payments[0];
        const status = latestPayment.payment_status;

        if (status === 'finished' && uid) {
            const userRef = db.collection('users').doc(uid);
            const userDoc = await userRef.get();

            if (userDoc.exists && userDoc.data().tier !== 'pro') {
                const now = new Date();
                const expiryDate = new Date();
                expiryDate.setFullYear(now.getFullYear() + 1);

                await userRef.update({
                    tier: 'pro',
                    maxUploadSize: 104857600, // 100MB
                    storageLimit: 536870912000, // 500GB
                    bandwidthLimit: 1099511627776, // 1TB
                    proExpiry: expiryDate.toISOString(),
                    updatedAt: now.toISOString()
                });
            }
        }

        res.json({ status: status });
    } catch (error) {
        console.error('NOWPayments Status Check Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to check payment status' });
    }
});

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

// Handle Single Page Application routing
app.get('*', (req, res) => {
    if (req.path.endsWith('.html')) {
        res.sendFile(path.join(__dirname, req.path));
    } else {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`ImgNodus Nodal Server running on http://0.0.0.0:${PORT}`);
});
