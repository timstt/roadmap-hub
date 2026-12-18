export type AuthUser = { id: number; role: "user" | "admin" };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}