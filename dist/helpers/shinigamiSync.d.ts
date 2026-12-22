import type { ChapterRecord } from "../types/kingbook";
export declare function syncShinigamiCatalog(force?: boolean): Promise<void>;
export declare function syncShinigamiSearch(query: string): Promise<void>;
export declare function syncShinigamiDetail(slug: string): Promise<void>;
export declare function syncShinigamiChapterPages(chapter: ChapterRecord): Promise<void>;
//# sourceMappingURL=shinigamiSync.d.ts.map