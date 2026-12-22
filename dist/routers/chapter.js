"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
const cheerio_1 = __importDefault(require("cheerio"));
const axiosService_1 = __importDefault(require("../helpers/axiosService"));
router.get("/", (_req, res) => {
    res.send({
        message: "chapter"
    });
});
router.get("/:slug", async (req, res) => {
    const slug = req.params.slug;
    try {
        const response = await (0, axiosService_1.default)(`${slug}/`);
        const $ = cheerio_1.default.load(response.data);
        const content = $("#article");
        let chapter_image = [];
        const obj = {
            chapter_endpoint: slug + "/",
            chapter_name: slug.split('-').join(' ').trim(),
            title: '',
            chapter_pages: 0,
            chapter_image: []
        };
        obj.title = $('#Judul > header > p > a > b').text().trim();
        const getTitlePages = content.find(".dsk2");
        let foundTitle = $(getTitlePages).find("h1").text().replace("Komik ", "");
        if (foundTitle) {
            obj.title = foundTitle;
        }
        const getPages = $('#Baca_Komik > img');
        obj.chapter_pages = getPages.length;
        getPages.each((i, el) => {
            chapter_image.push({
                chapter_image_link: $(el).attr("src")?.replace('i0.wp.com/', '') ?? '',
                image_number: i + 1,
            });
        });
        obj.chapter_image = chapter_image;
        res.json(obj);
    }
    catch (error) {
        console.log(error);
        res.send({
            status: false,
            message: error,
            chapter_image: []
        });
    }
});
exports.default = router;
//# sourceMappingURL=chapter.js.map