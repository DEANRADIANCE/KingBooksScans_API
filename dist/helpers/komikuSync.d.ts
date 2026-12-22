import type { ChapterRecord, WorkRecord } from "../types/kingbook";
export declare function syncKomikuCatalog(force?: boolean): Promise<void>;
export declare function syncKomikuSearch(query: string): Promise<void>;
export declare function syncKomikuDetail(slug: string): Promise<void>;
export declare function syncKomikuChapterPages(work: WorkRecord, chapter: ChapterRecord): Promise<void>;
//# sourceMappingURL=komikuSync.d.ts.map