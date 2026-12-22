"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPgPool = getPgPool;
exports.initPostgresStore = initPostgresStore;
exports.loadDbFromPostgres = loadDbFromPostgres;
exports.saveDbToPostgres = saveDbToPostgres;
exports.getPostgresStatus = getPostgresStatus;
const pg_1 = require("pg");
let pool = null;
let pgConnected = false;
let lastPgError = null;
let writeQueue = Promise.resolve();
function getPgPool() {
    if (!pool) {
        pool = new pg_1.Pool({
            host: process.env.DB_HOST || "127.0.0.1",
            port: Number(process.env.DB_PORT || 5432),
            database: process.env.DB_DATABASE || "kingbook",
            user: process.env.DB_USERNAME || "postgres",
            password: process.env.DB_PASSWORD || "15112005",
            max: 10,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 5000,
        });
        pool.on("error", (err) => {
            lastPgError = err.message;
            pgConnected = false;
            console.error("[PostgreSQL] Pool error:", err.message);
        });
    }
    return pool;
}
async function initPostgresStore() {
    try {
        const p = getPgPool();
        await p.query(`
      CREATE TABLE IF NOT EXISTS kingbook_store (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
        pgConnected = true;
        lastPgError = null;
        return true;
    }
    catch (err) {
        pgConnected = false;
        lastPgError = err instanceof Error ? err.message : String(err);
        console.warn("[PostgreSQL] Tidak dapat terhubung, fallback ke db.json:", lastPgError);
        return false;
    }
}
async function loadDbFromPostgres() {
    if (!pgConnected)
        return null;
    try {
        const p = getPgPool();
        const res = await p.query("SELECT data FROM kingbook_store WHERE id = $1 LIMIT 1", ["main"]);
        if (res.rows.length > 0 && res.rows[0].data) {
            return res.rows[0].data;
        }
        return null;
    }
    catch (err) {
        lastPgError = err instanceof Error ? err.message : String(err);
        console.error("[PostgreSQL] Gagal memuat state:", lastPgError);
        return null;
    }
}
function saveDbToPostgres(db) {
    if (!pgConnected)
        return Promise.resolve();
    const snapshot = JSON.stringify(db);
    writeQueue = writeQueue
        .then(async () => {
        const p = getPgPool();
        await p.query(`INSERT INTO kingbook_store (id, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE
         SET data = EXCLUDED.data, updated_at = NOW()`, ["main", snapshot]);
        lastPgError = null;
    })
        .catch((err) => {
        lastPgError = err instanceof Error ? err.message : String(err);
        console.error("[PostgreSQL] Gagal menyimpan state:", lastPgError);
    });
    return writeQueue;
}
function getPostgresStatus() {
    return {
        connected: pgConnected,
        host: process.env.DB_HOST || "127.0.0.1",
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_DATABASE || "kingbook",
        error: lastPgError,
    };
}
//# sourceMappingURL=postgres.js.map