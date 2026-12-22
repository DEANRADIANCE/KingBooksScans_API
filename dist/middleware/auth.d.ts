import { NextFunction, Request, Response } from "express";
import type { AuthUser, UserRole } from "../types/kingbook";
export interface AuthenticatedRequest extends Request {
    authUser?: AuthUser;
    actorKey?: string;
}
export declare function attachAuthContext(req: AuthenticatedRequest, _res: Response, next: NextFunction): void;
export declare function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void;
export declare function requireRole(...roles: UserRole[]): (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map