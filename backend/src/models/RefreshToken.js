import mongoose from 'mongoose';

const RefreshTokenSchema = new mongoose.Schema({
  tokenId: { type: String, unique: true, index: true, required: true },
  familyId: { type: String, index: true, required: true }, // used to revoke an entire chain on reuse
  userId: { type: String, index: true, required: true },   // Clerk user id
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: true },
  createdAt: { type: Date, default: () => new Date() },
  lastUsedAt: Date,
  userAgent: String,
  ip: String,
  revokedAt: Date,
  replacedByTokenId: String
}, { versionKey: false });

export const RefreshToken = mongoose.model('RefreshToken', RefreshTokenSchema);
