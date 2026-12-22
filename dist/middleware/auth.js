"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.attachAuthContext = attachAuthContext;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const store_1 = require("../data/store");
const auth_1 = require("../helpers/auth");
function attachAuthContext(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        const payload = (0, auth_1.verifyToken)(token);
        if (payload) {
            const db = (0, store_1.getDb)();
            const found = db.users.find((u) => u.id === payload.sub);
            if (found) {
                req.authUser = (0, auth_1.toPublicUser)(found);
            }
        }
    }
    const clientId = req.headers["x-client-id"];
    const normalizedClientId = typeof clientId === "string" && clientId.trim() ? clientId.trim() : "anon";
    req.actorKey = req.authUser
        ? `user:${req.authUser.id}`
        : `client:${normalizedClientId}`;
    next();
}
function requireAuth(req, res, next) {
    if (!req.authUser) {
        res.status(401).json({ message: "Silakan login terlebih dahulu." });
        return;
    }
    next();
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.authUser) {
            res.status(401).json({ message: "Silakan login terlebih dahulu." });
            return;
        }
        if (!roles.includes(req.authUser.role)) {
            res.status(403).json({ message: "Anda tidak memiliki izin untuk aksi ini." });
            return;
        }
        next();
    };
}
//# sourceMappingURL=auth.js.map