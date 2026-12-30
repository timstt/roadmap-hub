export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

export function getPgErrorCode(error: unknown): string | undefined {
  return (error as { code?: string } | null)?.code;
}
