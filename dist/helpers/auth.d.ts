import type { AuthUser, StoredUser } from "../types/kingbook";
export declare function hashPassword(password: string): string;
export declare function verifyPassword(password: string, storedHash: string): boolean;
interface TokenPayload {
    sub: number;
    role: string;
    exp: number;
}
export declare function signToken(user: Pick<AuthUser, "id" | "role">): string;
export declare function verifyToken(token: string): TokenPayload | null;
export declare function toPublicUser(user: StoredUser): AuthUser;
export {};
//# sourceMappingURL=auth.d.ts.map