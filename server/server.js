const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const axios = require('axios');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- CONSTANTS ---
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

// --- HELPERS ---

// Helper to get tokens
const getTokens = async () => {
    const tokenRecord = await prisma.token.findUnique({ where: { id: 1 } });
    if (!tokenRecord) return {};
    return {
        ...tokenRecord,
        expiry_date: Number(tokenRecord.expiry_date) // Convert BigInt to Number
    };
};

const saveTokens = async (tokens) => {
    await prisma.token.upsert({
        where: { id: 1 },
        update: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token, // might be undefined, but upsert handles it if we pass undefined? No, need to be careful.
            expiry_date: BigInt(tokens.expiry_date || 0)
        },
        create: {
            id: 1,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expiry_date: BigInt(tokens.expiry_date || 0)
        }
    });
};

// --- ROUTES ---

// Exchange Auth Code for Tokens
app.post('/api/auth/google', async (req, res) => {
    const { code } = req.body;
    try {
        const response = await axios.post('https://oauth2.googleapis.com/token', {
            code,
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET,
            redirect_uri: 'http://localhost:5173', // Note: This might need to change for production if using redirect flows, but for popup/postmessage current setup might work if origin matches.
            grant_type: 'authorization_code'
        });

        const { access_token, refresh_token, expires_in } = response.data;

        // Save tokens
        const currentTokens = await getTokens();
        const newTokens = {
            access_token,
            expiry_date: Date.now() + (expires_in * 1000),
            refresh_token: refresh_token || currentTokens.refresh_token
        };

        await saveTokens(newTokens);
        res.json(newTokens);
    } catch (err) {
        console.error("Token exchange failed:", err.response?.data || err.message);
        res.status(500).json({ error: "Failed to exchange token" });
    }
});

// Get Valid Access Token
app.get('/api/auth/token', async (req, res) => {
    const tokens = await getTokens();
    if (!tokens.refresh_token) {
        return res.status(401).json({ error: "No refresh token found" });
    }

    // Check if expired (buffer of 5 mins)
    if (Date.now() < (tokens.expiry_date - 300000)) {
        return res.json({ access_token: tokens.access_token });
    }

    // Refresh Token
    try {
        console.log("Refreshing access token...");
        const response = await axios.post('https://oauth2.googleapis.com/token', {
            client_id: CLIENT_ID,
            client_secret: CLIENT_SECRET,
            refresh_token: tokens.refresh_token,
            grant_type: 'refresh_token'
        });

        const { access_token, expires_in } = response.data;

        const newTokens = {
            ...tokens,
            access_token,
            expiry_date: Date.now() + (expires_in * 1000)
        };
        await saveTokens(newTokens);

        res.json({ access_token });
    } catch (err) {
        console.error("Token refresh failed:", err.response?.data || err.message);
        res.status(500).json({ error: "Failed to refresh token" });
    }
});

// GET all groups
app.get('/api/groups', async (req, res) => {
    try {
        const groups = await prisma.exerciseGroup.findMany();
        res.json(groups);
    } catch (err) {
        console.error("Failed to fetch groups:", err);
        res.status(500).json({ error: "Failed to fetch groups" });
    }
});

// UPDATE group (add exercises or change target)
app.put('/api/groups/:id', async (req, res) => {
    const { id } = req.params;
    const { target, exercises, name } = req.body;
    try {
        const updated = await prisma.exerciseGroup.update({
            where: { id: Number(id) },
            data: {
                target: target ? Number(target) : undefined,
                exercises,
                name // support renaming if needed
            }
        });
        res.json(updated);
    } catch (err) {
        console.error("Failed to update group:", err);
        res.status(500).json({ error: "Failed to update group" });
    }
});

// CREATE group
app.post('/api/groups', async (req, res) => {
    const { name, target, exercises } = req.body;
    try {
        const newGroup = await prisma.exerciseGroup.create({
            data: {
                name,
                target: Number(target),
                exercises: exercises || '' // Default empty
            }
        });
        res.json(newGroup);
    } catch (err) {
        console.error("Failed to create group:", err);
        res.status(500).json({ error: "Failed to create group" });
    }
});

// DELETE group
app.delete('/api/groups/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.exerciseGroup.delete({
            where: { id }
        });
        res.json({ success: true });
    } catch (err) {
        console.error("Failed to delete group:", err);
        res.status(500).json({ error: "Failed to delete group" });
    }
});

// GET all entries (history)
app.get('/api/entries', async (req, res) => {
    try {
        const entries = await prisma.exerciseEntry.findMany({
            orderBy: { timestamp: 'desc' }
        });
        res.json(entries);
    } catch (err) {
        console.error("Failed to fetch entries:", err);
        res.status(500).json({ error: "Failed to fetch data" });
    }
});

// POST new entry
app.post('/api/entries', async (req, res) => {
    const { date, group, type, value, goalSnapshot } = req.body;
    try {
        const newEntry = await prisma.exerciseEntry.create({
            data: {
                date,
                group,
                type,
                value: Number(value),
                goalSnapshot: Number(goalSnapshot)
            }
        });
        res.json(newEntry);
    } catch (err) {
        console.error("Failed to save entry:", err);
        res.status(500).json({ error: "Failed to save data" });
    }
});

// DELETE entry
app.delete('/api/entries/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.exerciseEntry.delete({
            where: { id }
        });
        res.json({ success: true });
    } catch (err) {
        console.error("Delete failed:", err);
        res.status(500).json({ error: "Failed to delete data" });
    }
});

// SETTINGS API
// SETTINGS API
// SETTINGS API
app.get('/api/settings', async (req, res) => {
    try {
        let settings = await prisma.settings.findUnique({ where: { id: 1 } });
        if (!settings) {
            settings = await prisma.settings.create({
                data: {
                    startDate: new Date().toISOString().split('T')[0],
                    autoIncrement: true
                }
            });
        }
        res.json(settings);
    } catch (err) {
        console.error("Failed to read settings:", err);
        res.status(500).json({ error: "Failed to read settings" });
    }
});

app.post('/api/settings', async (req, res) => {
    try {
        const { startDate, autoIncrement } = req.body;
        const updated = await prisma.settings.upsert({
            where: { id: 1 },
            update: { startDate, autoIncrement },
            create: { startDate, autoIncrement }
        });
        res.json(updated);
    } catch (err) {
        console.error("Error saving settings:", err);
        res.status(500).json({ error: "Failed to save settings" });
    }
});

// Serve static files from React app (Frontend)
app.use(express.static(path.join(__dirname, '../client/dist')));

// Handle React routing, return all requests to React app
app.get('*', (req, res, next) => {
    // Skip API routes
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(__dirname, '../client/dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
