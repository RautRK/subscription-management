import dotenv from "dotenv";
dotenv.config();

import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import User from "../models/User.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      passReqToCallback: false,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        const googleId = profile.id;
        const picture = profile.photos?.[0]?.value;
        const name = profile.displayName;

        if (!email) return done(null, false, { message: "Google account has no email" });

        // Find by email first to link local accounts
        let user = await User.findOne({ email });

        if (!user) {
          // create as Google user
          user = await User.create({
            email,
            password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), // random
            role: "user",
            isVerified: true,
            provider: "google",
            googleId,
            avatarUrl: picture,
          });
        } else {
          // Link Google identity & mark verified
          let changed = false;
          if (!user.googleId) { user.googleId = googleId; changed = true; }
          if (!user.isVerified) { user.isVerified = true; changed = true; }
          if (!user.provider) { user.provider = "google"; changed = true; }
          if (!user.avatarUrl && picture) { user.avatarUrl = picture; changed = true; }
          if (changed) await user.save();
        }

        // Put minimal data into req.user (no sessions)
        return done(null, {
          id: user._id.toString(),
          email: user.email,
          role: user.role,
          name,
          avatarUrl: user.avatarUrl,
        });
      } catch (err) {
        return done(err);
      }
    }
  )
);

export default passport;
