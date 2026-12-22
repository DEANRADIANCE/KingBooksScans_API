"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const axios_cookiejar_support_1 = __importDefault(require("axios-cookiejar-support"));
const urls_1 = require("../constants/urls");
(0, axios_cookiejar_support_1.default)(axios_1.default);
axios_1.default.defaults.baseURL = urls_1.baseUrl;
const AxiosService = async (url) => {
    const _url = url == null ? url : encodeURI(url);
    try {
        const response = await axios_1.default.get(_url);
        if (response.status === 200) {
            return response;
        }
        throw response;
    }
    catch (error) {
        if (error?.response?.status) {
            throw error;
        }
        throw error;
    }
};
exports.default = AxiosService;
//# sourceMappingURL=axiosService.js.map