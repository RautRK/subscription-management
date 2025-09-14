import 'dotenv/config';

function req(name, fallback) {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env ${name}`);
  return v;
}

export const ENV = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '4000', 10),
  MONGO_URI: req('MONGO_URI'),


  // App auth
  JWT_ACCESS_SECRET: req('ACCESS_TOKEN_SECRET'),
  JWT_ACCESS_EXPIRES: req('JWT_ACCESS_EXPIRES', '15m'),

  // Refresh
  REFRESH_TOKEN_TTL_DAYS: parseInt(req('REFRESH_TOKEN_TTL_DAYS', '7'), 10),

  // CORS / Cookies
  CORS_ORIGIN: req('CORS_ORIGIN'),
  COOKIE_NAME: req('COOKIE_NAME', 'rt'),
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN,

  // 🔥 Dev-only backend register/login
  ENABLE_DEV_AUTH: (process.env.ENABLE_DEV_AUTH ?? 'false').toLowerCase(), // "true"/"false"
  DEV_AUTH_KEY: process.env.DEV_AUTH_KEY ?? ''
};
