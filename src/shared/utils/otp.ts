import crypto from 'crypto';
import { env } from '../../config/env.js';
import { logger } from '../logger/logger.js';

export function generateOtp(): string {
  const max = 10 ** env.OTP_LENGTH;
  const code = crypto.randomInt(0, max);
  return code.toString().padStart(env.OTP_LENGTH, '0');
}

export function otpExpiryDate(): Date {
  return new Date(Date.now() + env.OTP_EXPIRES_MIN * 60 * 1000);
}

/**
 * Sends the activation/login code via SMS or WhatsApp. Without a configured
 * provider this just logs the code (via winston) so local dev and the
 * Postman collection can read it off the server console — mirrors how the
 * v1 backend handled unconfigured SMTP for email verification.
 */
export async function sendOtp(phone: string, code: string, channel: 'SMS' | 'WHATSAPP'): Promise<void> {
  if (!env.SMS_PROVIDER_API_KEY) {
    logger.warn(`OTP not sent (no SMS provider configured) — ${channel} to ${phone}: ${code}`);
    return;
  }
  // Wire a real provider here (Twilio, Vonage, WhatsApp Business API, etc.)
  // using env.SMS_PROVIDER_API_KEY once one is chosen.
  logger.info(`OTP sent via ${channel}`, { phone });
}
