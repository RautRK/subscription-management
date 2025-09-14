import { validationResult } from "express-validator";
import { StatusError } from "./error.js";

export function validate(req, _res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const detail = errors.array().map((e) => ({ field: e.param, msg: e.msg }));
  next(new StatusError(422, "Validation failed", detail));
}
