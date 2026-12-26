const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const adminToken = process.env.LAWIN_ADMIN_TOKEN;
const maxBots = Number.parseInt(process.env.BOT_MAX_COUNT || "100", 10);
let botSettings = { enabled: false, count: 0, difficulty: "normal", updatedAt: null };

function authorized(req, res, next) {
    if (!adminToken) return res.status(503).json({ error: "Admin API is disabled: set LAWIN_ADMIN_TOKEN." });
    const supplied = req.get("authorization") || "";
    const expected = `Bearer ${adminToken}`;
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    next();
}

router.get("/api/admin/status", authorized, (req, res) => {
    res.json({
        status: "online",
        versionTarget: "14.40 (compatibility target; not a client/server guarantee)",
        uptimeSeconds: Math.floor(process.uptime()),
        bots: botSettings
    });
});

router.get("/api/admin/bots", authorized, (req, res) => res.json(botSettings));

router.put("/api/admin/bots", authorized, (req, res) => {
    const count = Number(req.body.count);
    const difficulty = String(req.body.difficulty || "normal").toLowerCase();
    const enabled = Boolean(req.body.enabled);
    if (!Number.isInteger(count) || count < 0 || count > maxBots) {
        return res.status(400).json({ error: `count must be an integer from 0 to ${maxBots}` });
    }
    if (!["easy", "normal", "hard"].includes(difficulty)) {
        return res.status(400).json({ error: "difficulty must be easy, normal, or hard" });
    }
    botSettings = { enabled: enabled && count > 0, count: enabled ? count : 0, difficulty, updatedAt: new Date().toISOString() };
    // This is a control-plane setting only. A compatible game server must consume it
    // and implement actual player spawning and AI behavior.
    res.json({ ...botSettings, appliedToGame: false, note: "Settings stored by LawinServer; connect a compatible gameserver bot adapter to spawn in-match AI." });
});

module.exports = router;
