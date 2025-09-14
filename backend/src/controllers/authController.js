import * as AuthService from "../services/authService.js";
// import { sendVerificationEmail } from "../config/mailer.js";

export const AuthController = {
  register: async (req, res, next) => {
    try {
      const user = await AuthService.register(req.body);

      // 👇 send the email here
      await sendVerificationEmail(user.email, user.verificationCode);

      res.status(201).json({
        message: "Registered. Check your email for the code.",
        user: { id: user._id, email: user.email },
      });
    } catch (e) {
      next(e);
    }
  },

  verifyEmail: async (req, res, next) => {
    try {
      const out = await AuthService.verifyEmail(req.body);
      res.json(out);
    } catch (e) { next(e); }
  },

  login: async (req, res, next) => {
    try {
      const out = await AuthService.login(req.body);
      res.json(out);
    } catch (e) { next(e); }
  },

  refresh: async (req, res, next) => {
    try {
      const out = await AuthService.refresh(req.body);
      res.json(out);
    } catch (e) { next(e); }
  },

  logout: async (req, res, next) => {
    try {
      const out = await AuthService.logout(req.body);
      res.json(out);
    } catch (e) { next(e); }
  },
};


// --- Google OAuth callback (for Passport) ---
export const GoogleAuthController = {
  callback: async (req, res, next) => {
    try {
      const { id } = req.user; // set by passport
      const loginRes = await AuthService.issueTokensForUserId(id); // { accessToken, refreshToken, user }
      const payload = encodeURIComponent(JSON.stringify(loginRes));

      const FRONTEND_ORIGIN = process.env.FRONTEND_URL || "http://localhost:3000";
      // ✅ always send the popup to your SPA
      return res.redirect(`${FRONTEND_ORIGIN}/0auth/finish#data=${payload}`);
    } catch (e) { next(e); }
  },
};