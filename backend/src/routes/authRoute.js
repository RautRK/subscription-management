import { Router } from "express";
import { AuthController } from "../controllers/authController.js";
import passport from "../config/passport.js";
import { GoogleAuthController} from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";
import { registerRules, loginRules, verifyRules, refreshRules } from "../validators/authValidators.js";

const router = Router();

router.post("/register", registerRules, validate, AuthController.register);
router.post("/verify-email", verifyRules, validate, AuthController.verifyEmail);
router.post("/login", loginRules, validate, AuthController.login);
router.post("/refresh", refreshRules, validate, AuthController.refresh);
router.post("/logout", refreshRules, validate, AuthController.logout);

router.get("/google",
  passport.authenticate("google", { scope: ["profile","email"], session: false })
);
router.get("/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/auth/failure" }),
  GoogleAuthController.callback
);

export default router;
