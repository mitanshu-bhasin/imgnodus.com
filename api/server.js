require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const admin = require('firebase-admin');
const path = require('path');
const axios = require('axios');

// NOWPayments Configuration
const NOWPAYMENTS_API_KEY = '86K0VTM-V8WMY1Y-GYW0ZRG-B9QY47C';
const NOWPAYMENTS_API_URL = 'https://api.nowpayments.io/v1';

// Initialize Firebase Admin with credentials from env
try {
    admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'explyras',
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'explyras.firebasestorage.app'
    });
    console.log('Firebase Admin initialized');
} catch (err) {
    console.error('Firebase Admin init error:', err.message);
}

const db = admin.firestore();
const bucket = admin.storage().bucket();

const app = express();
app.use(cors());
app.use(express.json());

// Multer — 5MB max, images only, memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Only image files are allowed'), false);
    }
});

/**
 * ── CRYPTO PAYMENTS (NOWPAYMENTS) ──
 */

// Create Invoice
app.post('/v1/payment/create-crypto-invoice', async (req, res) => {
    try {
        const { uid, email, amount, currency = 'inr' } = req.body;

        if (!uid || !email) {
            return res.status(400).json({ error: 'Missing uid or email' });
        }

        const response = await axios.post(`${NOWPAYMENTS_API_URL}/invoice`, {
            price_amount: amount || 999.0,
            price_currency: currency,
            order_id: `PRO_${uid}_${Date.now()}`,
            order_description: 'ImgNodus Pro Plan Subscription (1 Year)',
            success_url: 'https://imgnodus.com/dashboard.html?payment=success',
            cancel_url: 'https://imgnodus.com/dashboard.html?payment=cancel'
        }, {
            headers: {
                'x-api-key': NOWPAYMENTS_API_KEY,
                'Content-Type': 'application/json'
            }
        });

        res.json(response.data);
    } catch (error) {
        console.error('NOWPayments Create Invoice Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to create crypto invoice', details: error.response?.data || error.message });
    }
});

// Check Status and Upgrade User
app.get('/v1/payment/check-crypto-status/:invoiceId', async (req, res) => {
    try {
        const { invoiceId } = req.params;
        const { uid } = req.query; // Pass UID to update the user if finished

        const response = await axios.get(`${NOWPAYMENTS_API_URL}/payment/?invoice_id=${invoiceId}`, {
            headers: {
                'x-api-key': NOWPAYMENTS_API_KEY
            }
        });

        const payments = response.data.data;
        if (!payments || payments.length === 0) {
            return res.json({ status: 'waiting', message: 'No payment detected yet.' });
        }

        // Find the most relevant payment
        const latestPayment = payments[0];
        const status = latestPayment.payment_status;

        // If payment is finished, upgrade user in Firebase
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
                    storageLimit: 536870912000, // 500GB (or unlimited logic)
                    bandwidthLimit: 1099511627776, // 1TB
                    proExpiry: expiryDate.toISOString(),
                    updatedAt: now.toISOString()
                });

                // Log the transaction
                await userRef.collection('transactions').add({
                    amount: latestPayment.price_amount,
                    currency: latestPayment.price_currency,
                    paymentId: latestPayment.payment_id,
                    invoiceId: invoiceId,
                    method: 'crypto',
                    status: 'completed',
                    createdAt: now.toISOString()
                });
            }
        }

        res.json({ 
            status: status, 
            payment_id: latestPayment.payment_id,
            pay_address: latestPayment.pay_address,
            pay_amount: latestPayment.pay_amount,
            pay_currency: latestPayment.pay_currency
        });
    } catch (error) {
        console.error('NOWPayments Status Check Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to check payment status' });
    }
});

// ─── Middleware: Validate API Key ───
async function validateApiKey(req, res, next) {
    const authHeader = req.headers['authorization'] || req.headers['x-api-key'];
    const moderatorToken = req.headers['x-moderator-token'];
    const targetUserId = req.headers['x-target-userid'];

    // If request is from our trusted Worker with a target user
    if (moderatorToken === 'ImgNodus_AI_2026' && targetUserId) {
        try {
            const userDoc = await db.collection('users').doc(targetUserId).get();
            if (!userDoc.exists) return res.status(403).json({ error: 'Moderator targeted invalid user' });
            
            req.user = { uid: userDoc.id, ...userDoc.data() };
            req.apiKeyUsed = { label: 'Cloudflare Moderator' };
            return next();
        } catch (e) {
            return res.status(500).json({ error: 'Moderator auth failed' });
        }
    }

    let apiKey = null;

    if (authHeader) {
        apiKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
    }
    if (!apiKey) apiKey = req.query.key;

    if (!apiKey) {
        return res.status(401).json({ 
            error: 'Missing API key', 
            hint: 'Use header "Authorization: Bearer YOUR_KEY" or "X-API-Key: YOUR_KEY"' 
        });
    }

    try {
        const usersSnap = await db.collection('users').get();
        let matchedUser = null;
        let matchedKey = null;

        for (const doc of usersSnap.docs) {
            const data = doc.data();
            const keys = data.apiKeys || [];
            const found = keys.find(k => k.key === apiKey && k.status === 'active');
            if (found) {
                // Check expiry
                if (found.expiresAt && found.expiresAt < Date.now()) {
                    continue; // Treat as invalid/expired
                }
                matchedUser = { uid: doc.id, ...data };
                matchedKey = found;
                break;
            }
        }

        if (!matchedUser) {
            return res.status(403).json({ error: 'Invalid or revoked API key' });
        }

        if (matchedUser.storageUsed >= matchedUser.storageLimit) {
            return res.status(429).json({ error: 'Storage limit exceeded' });
        }

        req.user = matchedUser;
        req.apiKeyUsed = matchedKey;
        next();
    } catch (err) {
        console.error('Auth error:', err);
        res.status(500).json({ error: 'Authentication failed', message: err.message });
    }
}

// ─── POST /v1/upload ───
app.post('/v1/upload', validateApiKey, upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image file. Use form field name "image".' });
        }

        const originalName = req.file.originalname;
        const originalSize = req.file.size;
        const buffer = req.file.buffer;

        // Try WebP conversion using Canvas API (browser-less), else upload as-is
        let finalBuffer = buffer;
        let finalExt = path.extname(originalName);
        let finalMime = req.file.mimetype;

        // Lazy-load sharp if available, otherwise upload original
        try {
            const sharp = require('sharp');
            finalBuffer = await sharp(buffer).webp({ quality: 85 }).toBuffer();
            finalExt = '.webp';
            finalMime = 'image/webp';
        } catch (e) {
            console.log('Sharp not available, uploading original format');
        }

        const upFolder = req.body.folder ? req.body.folder.replace(/[^a-zA-Z0-9-]/g, '') : '';
        const userBucketName = req.user.byosBucket || bucket.name;
        const targetBucket = req.user.byosBucket ? admin.storage().bucket(req.user.byosBucket) : bucket;

        const pathPrefix = upFolder ? `users/${req.user.uid}/${upFolder}` : `users/${req.user.uid}`;
        const fileName = `${Date.now()}_${pathPrefix.replace(/\//g, '_')}_${Math.random().toString(36).substring(7)}${finalExt}`; 
        const actualFileName = `${Date.now()}_${path.parse(originalName).name}${finalExt}`;
        const filePath = `${pathPrefix}/${actualFileName}`;
        const file = targetBucket.file(filePath);

        await file.save(finalBuffer, {
            metadata: {
                contentType: finalMime,
                metadata: { originalName, uploadedVia: 'api', apiKeyLabel: req.apiKeyUsed.label, storageType: req.user.byosBucket ? 'byos' : 'internal' }
            }
        });

        await file.makePublic();
        
        let publicUrl;
        if (req.user.byosBucket) {
            // URL format as requested: i.imgnodus.com/user-bucket/image.jpg
            publicUrl = `https://i.imgnodus.com/${req.user.byosBucket}/${filePath}`;
        } else {
            publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
        }
        
        let expiresAt = null;
        if (req.body.expiresIn) {
            const hours = parseInt(req.body.expiresIn);
            if (!isNaN(hours) && hours > 0) {
                expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
            }
        }

        const docData = {
            name: actualFileName,
            originalName,
            url: publicUrl,
            size: finalBuffer.length,
            originalSize,
            type: finalMime,
            uploadedAt: admin.firestore.FieldValue.serverTimestamp(),
            uploadedVia: 'api',
            status: 'active', // added for moderation
            illegalContent: false, // added for moderation
            folder: upFolder,
            storagePath: filePath,
            bucket: userBucketName,
            isBYOS: !!req.user.byosBucket
        };
        
        if (expiresAt) {
            docData.expiresAt = admin.firestore.Timestamp.fromDate(expiresAt);
        }

        const docRef = await db.collection('users').doc(req.user.uid).collection('images').add(docData);

        await db.collection('users').doc(req.user.uid).update({
            storageUsed: admin.firestore.FieldValue.increment(finalBuffer.length),
            bandwidthUsed: admin.firestore.FieldValue.increment(finalBuffer.length),
            folders: admin.firestore.FieldValue.arrayUnion(upFolder)
        });

        res.json({
            success: true,
            data: {
                id: docRef.id, // need ID for moderation
                userId: req.user.uid, // need for moderation
                url: publicUrl,
                fileName: actualFileName,
                folder: upFolder || 'none',
                expiresAt: expiresAt ? expiresAt.toISOString() : null,
                originalName,
                originalSize,
                optimizedSize: finalBuffer.length,
                savings: `${Math.round((1 - finalBuffer.length / originalSize) * 100)}%`,
                format: finalExt.replace('.', '')
            }
        });
    } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: 'Upload failed', message: err.message });
    }
});

// ─── POST /v1/guest/upload (LIVE PLAYGROUND) ───
app.post('/v1/guest/upload', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No image provided' });

        const originalName = req.file.originalname;
        const finalExt = '.webp';
        
        let finalBuffer = req.file.buffer;
        try {
            finalBuffer = await sharp(req.file.buffer).webp({ quality: 80 }).toBuffer();
        } catch (e) {
            console.log('Sharp fallback in guest mode');
        }

        const pathPrefix = `guest/playground`;
        const actualFileName = `${Date.now()}_${path.parse(originalName).name}${finalExt}`;
        const filePath = `${pathPrefix}/${actualFileName}`;
        const file = bucket.file(filePath);

        await file.save(finalBuffer, {
            metadata: {
                contentType: 'image/webp',
                metadata: { originalName, uploadedVia: 'guest-playground' }
            }
        });

        await file.makePublic();
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
        
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // exactly 1 hour later

        // Try to automatically delete it after 1 hour (best effort local cleanup)
        setTimeout(async () => {
            try {
                await file.delete();
                console.log(`[Cleaned up guest file]: ${filePath}`);
            } catch(e){}
        }, 60 * 60 * 1000);

        res.json({
            success: true,
            data: {
                url: publicUrl,
                fileName: actualFileName,
                folder: 'playground',
                expiresAt: expiresAt.toISOString(),
                originalName,
                message: "This file is temporary and will be permanently deleted in 1 hour."
            }
        });

    } catch (err) {
        res.status(500).json({ error: 'Guest Upload failed', message: err.message });
    }
});

// ─── GET /v1/images ───
app.get('/v1/images', validateApiKey, async (req, res) => {
    try {
        const lim = Math.min(parseInt(req.query.limit) || 20, 100);
        let queryRef = db.collection('users').doc(req.user.uid).collection('images');
        
        if (req.query.folder !== undefined) {
            queryRef = queryRef.where('folder', '==', req.query.folder);
        }
        
        const snap = await queryRef.orderBy('uploadedAt', 'desc').limit(lim).get();
        const images = snap.docs.map(d => {
            const data = d.data();
            return {
                id: d.id, ...data,
                uploadedAt: data.uploadedAt?.toDate?.()?.toISOString() || null,
                expiresAt: data.expiresAt?.toDate?.()?.toISOString() || null
            };
        });
        res.json({ success: true, count: images.length, data: images });
    } catch (err) {
        res.status(500).json({ error: 'List failed', message: err.message });
    }
});

// ─── DELETE /v1/images/:id ───
app.delete('/v1/images/:id', validateApiKey, async (req, res) => {
    try {
        const imgDoc = await db.collection('users').doc(req.user.uid)
            .collection('images').doc(req.params.id).get();
        if (!imgDoc.exists) return res.status(404).json({ error: 'Not found' });

        const data = imgDoc.data();
        const targetBucket = data.isBYOS ? admin.storage().bucket(data.bucket) : bucket;
        try { await targetBucket.file(data.storagePath).delete(); } catch (e) {}
        await imgDoc.ref.delete();
        await db.collection('users').doc(req.user.uid).update({
            storageUsed: admin.firestore.FieldValue.increment(-(data.size || 0))
        });
        res.json({ success: true, message: `Deleted ${data.originalName}` });
    } catch (err) {
        res.status(500).json({ error: 'Delete failed', message: err.message });
    }
});

// ─── GET /v1/usage ───
app.get('/v1/usage', validateApiKey, async (req, res) => {
    if (req.query.folder !== undefined) {
            const upFolder = req.query.folder === 'all' ? undefined : req.query.folder;
            let queryRef = db.collection('users').doc(req.user.uid).collection('images');
            if (upFolder !== undefined) {
                queryRef = queryRef.where('folder', '==', upFolder);
            }
            const snap = await queryRef.get();
            let folderSize = 0;
            snap.forEach(d => folderSize += (d.data().size || 0));
            
            return res.json({
                success: true,
                data: {
                    folder: upFolder === undefined ? 'all' : upFolder,
                    fileCount: snap.size,
                    storageUsed: folderSize,
                    storageUsedMB: (folderSize / (1024 * 1024)).toFixed(2)
                }
            });
    }

    res.json({ success: true, data: {
        storageUsed: req.user.storageUsed, storageLimit: req.user.storageLimit,
        bandwidthUsed: req.user.bandwidthUsed, bandwidthLimit: req.user.bandwidthLimit,
        storageUsedMB: ((req.user.storageUsed || 0) / (1024 * 1024)).toFixed(2),
        storageLimitMB: ((req.user.storageLimit || 0) / (1024 * 1024)).toFixed(2)
    }});
});

// ─── POST /v1/internal/moderate (Internal Only) ───
app.post('/v1/internal/moderate', async (req, res) => {
    const { userId, imageId, action, reason, token } = req.body;
    
    // Simple shared secret check
    if (token !== process.env.MODERATION_TOKEN && token !== 'ImgNodus_AI_2026') {
        return res.status(403).json({ error: 'Unauthorized internal call' });
    }

    try {
        const imgRef = db.collection('users').doc(userId).collection('images').doc(imageId);
        const imgDoc = await imgRef.get();
        
        if (!imgDoc.exists) return res.status(404).json({ error: 'Image not found' });
        
        const data = imgDoc.data();

        if (action === 'suspend') {
            // 1. Delete from Storage
            const targetBucket = data.isBYOS ? admin.storage().bucket(data.bucket) : bucket;
            try { await targetBucket.file(data.storagePath).delete(); } catch(e) { console.error('Storage delete error during moderation:', e.message); }

            // 2. Update Firestore
            await imgRef.update({
                status: 'suspended',
                illegalContent: true,
                moderatedAt: admin.firestore.FieldValue.serverTimestamp(),
                moderationReason: reason || 'Detected by AI'
            });

            // 2b. Decrement storage usage
            await db.collection('users').doc(userId).update({
                storageUsed: admin.firestore.FieldValue.increment(-(data.size || 0)),
                hasVioloations: true,
                lastViolationAt: admin.firestore.FieldValue.serverTimestamp()
            });

            console.log(`[MODERATION] Suspended image ${imageId} for user ${userId}. Reason: ${reason}`);
        }

        res.json({ success: true, message: `Action ${action} executed successfully` });
    } catch (err) {
        console.error('Moderation endpoint error:', err);
        res.status(500).json({ error: 'Moderation failed', message: err.message });
    }
});

// ─── Health ───
app.get('/', (req, res) => {
    res.json({ 
        service: 'ImgNodus API', version: '1.0.0', status: 'operational',
        endpoints: {
            upload: 'POST /v1/upload  (multipart, field: "image", optional: "folder", "expiresIn")',
            list: 'GET /v1/images (?folder=xyz)',
            delete: 'DELETE /v1/images/:id',
            usage: 'GET /v1/usage (?folder=xyz)'
        },
        auth: 'Header "X-API-Key: YOUR_KEY" or "Authorization: Bearer YOUR_KEY"'
    });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`ImgNodus API listening on 0.0.0.0:${PORT}`);
});
