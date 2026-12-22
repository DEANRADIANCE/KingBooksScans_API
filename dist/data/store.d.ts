import type { KingBookDatabase } from "../types/kingbook";
export declare function initDb(): Promise<KingBookDatabase>;
export declare function getDb(): KingBookDatabase;
export declare function saveDb(db: KingBookDatabase): void;
export declare function slugify(text: string): string;
export declare function getUploadPaths(): {
    coversDir: string;
    pdfsDir: string;
};
//# sourceMappingURL=store.d.ts.map