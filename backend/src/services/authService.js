import crypto from "crypto";
import jwt from "jsonwebtoken";
import ms from "ms";
import User from "../models/User.js";
import { StatusError } from "../middleware/error.js";
import { sendVerificationEmail } from "../config/mailer.js";

function signAccessToken(user) {
  const ttl = process.env.ACCESS_TOKEN_TTL || "15m";
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: ttl }
  );
}

function signRefreshToken() {
  const ttl = process.env.REFRESH_TOKEN_TTL || "7d";
  const token = crypto.randomBytes(48).toString("hex"); // opaque token
  const exp = new Date(Date.now() + ms(ttl));
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, hash, exp };
}

async function saveRefresh(userId, hash, exp) {
  await User.updateOne({ _id: userId }, { $push: { refreshTokens: { hash, exp } } });
}

async function rotateRefresh(userId, oldHash, newHash, exp) {
  await User.updateOne(
    { _id: userId, "refreshTokens.hash": oldHash, "refreshTokens.revoked": { $ne: true } },
    { $set: { "refreshTokens.$.revoked": true }, $push: { refreshTokens: { hash: newHash, exp } } }
  );
}

function generateVerificationCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function register({ email, password, role }) {
  const exists = await User.findOne({ email });
  if (exists) throw new StatusError(409, "Email already registered");

  const code = generateVerificationCode();
  const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

  const user = await User.create({
    email,
    password,
    role: role ?? "user",
    isVerified: false,
    verificationCode: code,
    verificationExpires: expires,
  });

  await sendVerificationEmail(email, code);

  return { id: user._id, email: user.email, role: user.role };
}

export async function verifyEmail({ email, code }) {
  const user = await User.findOne({ email }).select("+verificationCode +verificationExpires");
  if (!user) throw new StatusError(404, "User not found");
  if (user.isVerified) return { message: "Already verified" };

  if (!user.verificationCode || !user.verificationExpires)
    throw new StatusError(400, "No verification pending");

  if (user.verificationExpires < new Date())
    throw new StatusError(400, "Verification code expired");

  if (user.verificationCode !== code)
    throw new StatusError(400, "Invalid verification code");

  user.isVerified = true;
  user.verificationCode = undefined;
  user.verificationExpires = undefined;
  await user.save();

  return { message: "Email verified" };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+password +refreshTokens");
  if (!user) throw new StatusError(401, "Invalid credentials");
  if (!user.isVerified) throw new StatusError(403, "Email not verified");

  const ok = await user.comparePassword(password);
  if (!ok) throw new StatusError(401, "Invalid credentials");

  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash, exp } = signRefreshToken();
  await saveRefresh(user._id, hash, exp);

  return {
    accessToken,
    refreshToken,
    user: { id: user._id, email: user.email, role: user.role },
  };
}

export async function refresh({ refreshToken }) {
  const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");
  const user = await User.findOne({
    refreshTokens: { $elemMatch: { hash, revoked: { $ne: true }, exp: { $gt: new Date() } } },
  }).select("+refreshTokens");

  if (!user) throw new StatusError(401, "Invalid refresh token");

  const accessToken = signAccessToken(user);
  const { token: newRefreshToken, hash: newHash, exp } = signRefreshToken();
  await rotateRefresh(user._id, hash, newHash, exp);

  return { accessToken, refreshToken: newRefreshToken };
}

export async function logout({ refreshToken }) {
  const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");
  const res = await User.updateOne(
    { "refreshTokens.hash": hash },
    { $set: { "refreshTokens.$.revoked": true } }
  );
  if (res.matchedCount === 0) throw new StatusError(400, "Token not found");
  return { message: "Logged out" };
}


// Issue tokens for a known user (used by Google OAuth callback)
export async function issueTokensForUserId(userId) {
  const user = await User.findById(userId).select("+refreshTokens");
  if (!user) throw new StatusError(404, "User not found");

  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash, exp } = signRefreshToken();
  await saveRefresh(user._id, hash, exp);

  return {
    accessToken,
    refreshToken,
    user: { id: user._id, email: user.email, role: user.role },
  };
}

