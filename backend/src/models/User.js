import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { RoleList, Roles } from "../constants/roles.js";

const RefreshSchema = new mongoose.Schema(
  {
    hash: { type: String, required: true },
    exp: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: RoleList, default: Roles.USER },
    isVerified: { type: Boolean, default: false },

    // email verification (local)
    verificationCode: { type: String, select: false },
    verificationExpires: { type: Date, select: false },

    // refresh tokens
    refreshTokens: { type: [RefreshSchema], select: false },

    // social login
    provider: { type: String, enum: ["local", "google"], default: "local" },
    googleId: { type: String, index: true, sparse: true },
    avatarUrl: { type: String },
  },
  { timestamps: true }
);

UserSchema.pre("save", async function (next) {
  // hash only if password present & modified (local accounts)
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model("User", UserSchema);
export default User;
