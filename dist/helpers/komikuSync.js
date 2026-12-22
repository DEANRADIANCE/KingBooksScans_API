"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncKomikuCatalog = syncKomikuCatalog;
exports.syncKomikuSearch = syncKomikuSearch;
exports.syncKomikuDetail = syncKomikuDetail;
exports.syncKomikuChapterPages = syncKomikuChapterPages;
const cheerio_1 = __importDefault(require("cheerio"));
const axiosService_1 = __importDefault(require("./axiosService"));
const store_1 = require("../data/store");
const KOMIKU_API_BASE = (process.env.API_KOMIKU_URL || "https://api.komiku.org/").replace(/\/+$/, "");
const KOMIKU_WEB_BASE = "https://komiku.org";
const CACHE_TTL_MS = 10 * 60 * 1000;
let lastCatalogSync = 0;
let catalogSyncPromise = null;
function ensureGenre(db, name) {
    const clean = name.trim();
    if (!clean)
        return null;
    const slug = (0, store_1.slugify)(clean);
    if (!slug)
        return null;
    const existing = db.genres.find((g) => g.slug === slug || g.name.toLowerCase() === clean.toLowerCase());
    if (existing)
        return existing.id;
    db.counters.genre += 1;
    db.genres.push({
        id: db.counters.genre,
        name: clean,
        slug,
        section: "hiburan",
    });
    return db.counters.genre;
}
function extractSlugFromHref(href) {
    const match = href.match(/\/manga\/([^/?#]+)/i);
    if (match && match[1])
        return match[1].replace(/\/+$/, "");
    return (0, store_1.slugify)(href);
}
function extractChapterNumber(text, href) {
    const fromText = text.match(/(\d+(?:\.\d+)?)/);
    if (fromText)
        return Number(fromText[1]);
    const fromHref = href.match(/chapter-(\d+(?:-\d+)?)/i);
    if (fromHref)
        return Number(fromHref[1].replace("-", "."));
    return 1;
}
function parseBgeList(html, db, markFeatured) {
    const $ = cheerio_1.default.load(html);
    const now = new Date().toISOString();
    let count = 0;
    $(".bge").each((idx, el) => {
        const title = $(el).find(".kan > a h3").text().trim();
        const href = $(el).find(".kan > a").attr("href") ||
            $(el).find(".bgei > a").attr("href") ||
            "";
        const slug = extractSlugFromHref(href);
        if (!title || !slug)
            return;
        const thumb = $(el).find(".bgei img").attr("src") ||
            $(el).find(".bgei img").attr("data-src") ||
            "";
        const komikType = $(el).find(".tpe1_inf b").text().trim() || "Manga";
        const meta = $(el).find(".kan > .judul2").text().trim();
        const genreName = meta.split("|")[0]?.trim() || "";
        const desc = $(el).find(".kan > p").text().trim();
        const latestAnchor = $(el).find(".kan .new1 a").last();
        const latestText = latestAnchor.text().trim();
        const latestHref = latestAnchor.attr("href") || "";
        const chapterNum = latestHref ? extractChapterNumber(latestText, latestHref) : 1;
        const genreId = ensureGenre(db, genreName);
        let work = db.works.find((w) => w.slug === slug);
        if (!work) {
            db.counters.work += 1;
            work = {
                id: db.counters.work,
                title,
                slug,
                type: "comic",
                section: "hiburan",
                author: komikType,
                artist: null,
                owner_user_id: null,
                synopsis: desc || `${komikType} ${title} dari Komiku.`,
                cover_url: thumb || "/covers/pendekar-langit.svg",
                banner_url: thumb || "/covers/pendekar-langit.svg",
                status: "ongoing",
                rating: 4.8,
                views_count: 5000 + (20 - Math.min(idx, 20)) * 350,
                is_featured: markFeatured && idx < 4,
                release_year: new Date().getFullYear(),
                language: "Indonesia",
                genre_ids: genreId ? [genreId] : [],
                source: "komiku",
                komiku_synced_detail: false,
                created_at: now,
                updated_at: new Date(Date.now() - idx * 60000).toISOString(),
            };
            db.works.push(work);
        }
        else {
            work.title = title;
            if (thumb) {
                work.cover_url = thumb;
                work.banner_url = thumb;
            }
            if (desc && !work.komiku_synced_detail) {
                work.synopsis = desc;
            }
            if (genreId && !work.genre_ids.includes(genreId)) {
                work.genre_ids.push(genreId);
            }
            if (markFeatured && idx < 4) {
                work.is_featured = true;
            }
            work.source = "komiku";
        }
        if (latestHref) {
            const existingChapter = db.chapters.find((c) => c.work_id === work.id && c.chapter_number === chapterNum);
            if (!existingChapter) {
                db.counters.chapter += 1;
                db.chapters.push({
                    id: db.counters.chapter,
                    work_id: work.id,
                    chapter_number: chapterNum,
                    title: latestText.replace(/^Terbaru:\s*/i, "").trim() || `Chapter ${chapterNum}`,
                    published_at: work.updated_at,
                    views_count: 100,
                    pages: null,
                    content: null,
                    pdf_url: null,
                    komiku_endpoint: latestHref,
                });
            }
        }
        count += 1;
    });
    return count;
}
async function syncKomikuCatalog(force = false) {
    const now = Date.now();
    if (!force && now - lastCatalogSync < CACHE_TTL_MS) {
        return;
    }
    if (catalogSyncPromise) {
        return catalogSyncPromise;
    }
    catalogSyncPromise = (async () => {
        try {
            const db = (0, store_1.getDb)();
            const [page1, page2] = await Promise.all([
                (0, axiosService_1.default)(`${KOMIKU_API_BASE}/manga/`),
                (0, axiosService_1.default)(`${KOMIKU_API_BASE}/manga/page/2/`).catch(() => null),
            ]);
            let totalParsed = 0;
            if (page1?.status === 200) {
                totalParsed += parseBgeList(String(page1.data), db, true);
            }
            if (page2?.status === 200) {
                totalParsed += parseBgeList(String(page2.data), db, false);
            }
            if (totalParsed > 0) {
                (0, store_1.saveDb)(db);
                lastCatalogSync = Date.now();
            }
        }
        catch (err) {
            console.error("Komiku catalog sync error:", err instanceof Error ? err.message : err);
        }
        finally {
            catalogSyncPromise = null;
        }
    })();
    return catalogSyncPromise;
}
async function syncKomikuSearch(query) {
    const q = query.trim();
    if (!q)
        return;
    try {
        const db = (0, store_1.getDb)();
        const res = await (0, axiosService_1.default)(`${KOMIKU_API_BASE}/?post_type=manga&s=${encodeURIComponent(q)}`);
        if (res?.status === 200) {
            const added = parseBgeList(String(res.data), db, false);
            if (added > 0)
                (0, store_1.saveDb)(db);
        }
    }
    catch (err) {
        console.error("Komiku search sync error:", err instanceof Error ? err.message : err);
    }
}
async function syncKomikuDetail(slug) {
    const db = (0, store_1.getDb)();
    const work = db.works.find((w) => w.slug === slug);
    if (!work || work.source !== "komiku" || work.komiku_synced_detail) {
        return;
    }
    try {
        const res = await (0, axiosService_1.default)(`${KOMIKU_WEB_BASE}/manga/${slug}/`);
        if (res?.status !== 200)
            return;
        const $ = cheerio_1.default.load(String(res.data));
        const fullCover = $(".ims img").attr("src");
        if (fullCover) {
            work.cover_url = fullCover;
            work.banner_url = fullCover;
        }
        const synopsis = $("#Sinopsis p, .desc").first().text().trim();
        if (synopsis)
            work.synopsis = synopsis;
        $(".inftable tr").each((_i, tr) => {
            const cells = $(tr).find("td");
            const label = cells.eq(0).text().trim().toLowerCase();
            const val = cells.eq(1).text().trim();
            if (label.includes("author") || label.includes("pengarang")) {
                if (val)
                    work.author = val;
            }
            else if (label.includes("status")) {
                const lower = val.toLowerCase();
                if (lower.includes("tamat") || lower.includes("end") || lower.includes("completed")) {
                    work.status = "completed";
                }
                else {
                    work.status = "ongoing";
                }
            }
        });
        const genreIds = [];
        $(".genre li a").each((_i, el) => {
            const id = ensureGenre(db, $(el).text().trim());
            if (id && !genreIds.includes(id))
                genreIds.push(id);
        });
        if (genreIds.length > 0) {
            work.genre_ids = genreIds;
        }
        const existingMap = new Map();
        db.chapters
            .filter((c) => c.work_id === work.id)
            .forEach((c) => existingMap.set(c.chapter_number, c));
        $("#Daftar_Chapter tbody tr").each((_i, tr) => {
            const anchor = $(tr).find("a").first();
            const chHref = anchor.attr("href");
            const chTitle = anchor.text().trim();
            if (!chHref)
                return;
            const chNum = extractChapterNumber(chTitle, chHref);
            if (Number.isNaN(chNum))
                return;
            const existing = existingMap.get(chNum);
            if (existing) {
                existing.title = chTitle || existing.title;
                existing.komiku_endpoint = chHref;
            }
            else {
                db.counters.chapter += 1;
                const rec = {
                    id: db.counters.chapter,
                    work_id: work.id,
                    chapter_number: chNum,
                    title: chTitle || `Chapter ${chNum}`,
                    published_at: work.updated_at,
                    views_count: 0,
                    pages: null,
                    content: null,
                    pdf_url: null,
                    komiku_endpoint: chHref,
                };
                db.chapters.push(rec);
                existingMap.set(chNum, rec);
            }
        });
        work.komiku_synced_detail = true;
        (0, store_1.saveDb)(db);
    }
    catch (err) {
        console.error("Komiku detail sync error:", err instanceof Error ? err.message : err);
    }
}
async function syncKomikuChapterPages(work, chapter) {
    if (chapter.pages && chapter.pages.length > 0)
        return;
    if (!chapter.komiku_endpoint)
        return;
    try {
        const endpoint = chapter.komiku_endpoint.startsWith("http")
            ? chapter.komiku_endpoint
            : `${KOMIKU_WEB_BASE}${chapter.komiku_endpoint.startsWith("/") ? "" : "/"}${chapter.komiku_endpoint}`;
        const res = await (0, axiosService_1.default)(endpoint);
        if (res?.status !== 200)
            return;
        const $ = cheerio_1.default.load(String(res.data));
        const pages = [];
        $("#Baca_Komik img").each((_i, el) => {
            const src = $(el).attr("src") || $(el).attr("data-src") || "";
            if (src) {
                pages.push(src.replace("i0.wp.com/", ""));
            }
        });
        if (pages.length > 0) {
            chapter.pages = pages;
            const db = (0, store_1.getDb)();
            (0, store_1.saveDb)(db);
        }
    }
    catch (err) {
        console.error("Komiku chapter sync error:", err instanceof Error ? err.message : err);
    }
}
//# sourceMappingURL=komikuSync.js.map