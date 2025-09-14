import { randomBytes } from 'crypto';
import argon2 from 'argon2';
import { nanoid } from 'nanoid';

/**
 * Opaque token components:
 * - tokenId: small stable id so we can look up the doc directly
 * - token: random secret (hashed in DB)
 */
export function newRefreshTokenMaterial() {
  const tokenId = nanoid(24);
  const token = randomBytes(64).toString('base64url');
  return { tokenId, token };
}

export async function hashToken(token) {
  return argon2.hash(token);
}

export async function verifyTokenHash(token, hash) {
  return argon2.verify(hash, token);
}
