"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.signToken = signToken;
exports.verifyToken = verifyToken;
exports.toPublicUser = toPublicUser;
const crypto_1 = __importDefault(require("crypto"));
const SECRET = process.env.JWT_SECRET || "kingbook-scans-dev-secret-key-2026";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
function hashPassword(password) {
    const salt = crypto_1.default.randomBytes(16).toString("hex");
    const derived = crypto_1.default.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex)
        return false;
    const derived = crypto_1.default.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length)
        return false;
    return crypto_1.default.timingSafeEqual(derived, keyBuf);
}
function signToken(user) {
    const payload = {
        sub: user.id,
        role: user.role,
        exp: Date.now() + TOKEN_TTL_MS,
    };
    const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const sig = crypto_1.default.createHmac("sha256", SECRET).update(data).digest("base64url");
    return `${data}.${sig}`;
}
function verifyToken(token) {
    const parts = token.split(".");
    if (parts.length !== 2)
        return null;
    const [data, sig] = parts;
    const expectedSig = crypto_1.default
        .createHmac("sha256", SECRET)
        .update(data)
        .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length)
        return null;
    if (!crypto_1.default.timingSafeEqual(sigBuf, expectedBuf))
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
        if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
function toPublicUser(user) {
    const isLegacyReaderName = user.name === "Siti Pembaca" || user.name === "Unknown Pembaca";
    return {
        id: user.id,
        name: isLegacyReaderName ? "Unknown Reader" : user.name,
        email: user.email,
        role: "pembaca",
        avatar_url: user.avatar_url ?? null,
    };
}
//# sourceMappingURL=auth.js.map