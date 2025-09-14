// src/middleware/csp.js
import crypto from "crypto";

export function cspWithNonce(req, res, next) {
  const nonce = crypto.randomBytes(16).toString("base64");
  res.locals.cspNonce = nonce;

  // Make sure no previous CSP survives (helmet/global). This overwrites it.
  res.removeHeader("Content-Security-Policy");

  const rc = "https://rc-epay.esewa.com.np";
  const prod = "https://epay.esewa.com.np";

  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      // allow only this nonce'd script
      `script-src 'self' 'nonce-${nonce}'`,
      "script-src-attr 'none'",            // blocks onload/onclick etc.
      "style-src 'self' 'unsafe-inline'",  // optional
      "img-src 'self' data:",
      "connect-src 'self'",
      `form-action 'self' ${rc} ${prod}`,  // allow POST to eSewa
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join("; ")
  );

  next();
}
