"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const path_1 = __importDefault(require("path"));
const store_1 = require("./data/store");
const postgres_1 = require("./data/postgres");
const kingbook_1 = __importDefault(require("./routers/kingbook"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 8000;
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(null, true);
        }
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "Accept", "X-Client-Id"],
}));
app.use((0, helmet_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use(express_1.default.static(path_1.default.resolve(__dirname, "public")));
app.use(async (_req, _res, next) => {
    await (0, store_1.initDb)();
    next();
});
app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        service: "kingbook-manga-api",
        port: PORT,
        database: (0, postgres_1.getPostgresStatus)(),
    });
});
// KingBook Scans & Shinigami.id backend API
app.use("/api", kingbook_1.default);
app.use("/api", (_req, res) => {
    res.send({
        status: true,
        message: "KingBook Scans & Manga API",
    });
});
app.use("*", (_req, res) => {
    res.status(404).json({
        success: false,
        message: "api path not found",
    });
});
if (!process.env.VERCEL) {
    (0, store_1.initDb)()
        .then((db) => {
        const pg = (0, postgres_1.getPostgresStatus)();
        console.log(`[DB] Ready (${pg.connected ? `PostgreSQL ${pg.host}:${pg.port}/${pg.database}` : "JSON fallback"}) — ${db.works.length} works`);
        app.listen(PORT, () => {
            console.log(`KingBook Manga API listening on http://localhost:${PORT}`);
        });
    })
        .catch((err) => {
        console.error("Failed to initialize database:", err);
        process.exit(1);
    });
}
exports.default = app;
//# sourceMappingURL=index.js.map