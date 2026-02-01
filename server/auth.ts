import { SignJWT, jwtVerify } from 'jose';
import * as crypto from 'crypto';
import { ENV } from './_core/env';

// Use same secret as SDK verification (server/_core/sdk.ts) so custom login JWT verifies correctly
const JWT_SECRET = new TextEncoder().encode(ENV.cookieSecret);
const TOKEN_EXPIRY = '7d';

export interface JWTPayload {
  userId: number;
  openId: string;
  role: string;
  email: string;
  name: string;
}

/**
 * Hash password using SHA-256
 */
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Verify password
 */
export function verifyPassword(password: string, hashedPassword: string): boolean {
  return hashPassword(password) === hashedPassword;
}

/**
 * Generate JWT token
 */
export async function generateToken(payload: JWTPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

/**
 * Verify JWT token
 */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Generate unique open ID for users
 */
export function generateOpenId(): string {
  return `user_${crypto.randomBytes(16).toString('hex')}`;
}
