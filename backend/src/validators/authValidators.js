import { body } from "express-validator";
import { RoleList } from "../constants/roles.js";

export const registerRules = [
  body("email").isEmail().withMessage("Valid email required"),
  body("password").isLength({ min: 6 }).withMessage("Password min length 6"),
];

export const loginRules = [
  body("email").isEmail().withMessage("Valid email required"),
  body("password").isString().notEmpty().withMessage("Password required"),
];

export const verifyRules = [
  body("email").isEmail().withMessage("Valid email required"),
  body("code").isLength({ min: 6, max: 6 }).withMessage("6-digit code required"),
];

export const refreshRules = [
  body("refreshToken").isString().notEmpty().withMessage("refreshToken required"),
];
