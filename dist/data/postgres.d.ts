import { Pool } from "pg";
import type { KingBookDatabase } from "../types/kingbook";
export declare function getPgPool(): Pool;
export declare function initPostgresStore(): Promise<boolean>;
export declare function loadDbFromPostgres(): Promise<KingBookDatabase | null>;
export declare function saveDbToPostgres(db: KingBookDatabase): Promise<void>;
export declare function getPostgresStatus(): {
    connected: boolean;
    host: string;
    port: number;
    database: string;
    error: string | null;
};
//# sourceMappingURL=postgres.d.ts.map