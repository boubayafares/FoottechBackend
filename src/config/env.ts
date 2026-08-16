import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '4000', 10),

  DB_HOST: process.env.DB_HOST ?? 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT ?? '5432', 10),
  DB_NAME: process.env.DB_NAME ?? 'foottech',
  DB_USER: process.env.DB_USER ?? 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD ?? 'postgres',
  DB_SCHEMA: process.env.DB_SCHEMA ?? 'platform',
  DB_SSL: process.env.DB_SSL === 'true',
  DB_POOL_MAX: parseInt(process.env.DB_POOL_MAX ?? '20', 10),

  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-me',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',

  CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',

  UPLOAD_DIR: process.env.UPLOAD_DIR ?? path.resolve(process.cwd(), 'src/uploads'),
  MAX_UPLOAD_MB: parseInt(process.env.MAX_UPLOAD_MB ?? '20', 10),

  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10),

  OTP_LENGTH: parseInt(process.env.OTP_LENGTH ?? '6', 10),
  OTP_EXPIRES_MIN: parseInt(process.env.OTP_EXPIRES_MIN ?? '10', 10),

  // SMS/WhatsApp provider — left unconfigured by default; sendOtp() logs the
  // code via winston so local dev works without a real provider account.
  SMS_PROVIDER_API_KEY: process.env.SMS_PROVIDER_API_KEY ?? '',
};

export type Env = typeof env;
