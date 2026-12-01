const secret = process.env.JWT_SECRET;
if (!secret) {
  console.error("JWT_SECRET is not set. Refusing to start the HTTP server.");
  process.exit(1);
}

export const JWT_SECRET: string = secret;
export const PORT = Number(process.env.PORT) || 4000;
/** Comma-separated list of allowed browser origins. Empty = allow all (dev only). */
export const CORS_ORIGINS = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
