import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';

/**
 * payload: { sub: clerkUserId, roles?: [] }
 */
export function signAccessToken(payload) {
  return jwt.sign(payload, ENV.JWT_ACCESS_SECRET, {
    expiresIn: ENV.JWT_ACCESS_EXPIRES
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ENV.JWT_ACCESS_SECRET);
}
