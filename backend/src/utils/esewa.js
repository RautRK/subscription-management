// utils/esewa.js
import crypto from "crypto";

const RAW_ENV = (process.env.ESEWA_ENV || "").toLowerCase().trim();

/** RC(UAT) vs PROD form URL */
export const ESEWA_FORM_URL =
  RAW_ENV === "prod"
    ? "https://epay.esewa.com.np/api/epay/main/v2/form"
    : "https://rc-epay.esewa.com.np/api/epay/main/v2/form";

/** RC(UAT) vs PROD status URL */
export const ESEWA_STATUS_URL_BASE =
  RAW_ENV === "prod"
    ? "https://epay.esewa.com.np/api/epay/transaction/status/"
    : "https://rc.esewa.com.np/api/epay/transaction/status/";

/** sanitize .env secret (strip quotes/newlines/whitespace) */
export function getEsewaSecret() {
  const raw = process.env.ESEWA_SECRET || "";
  return raw.replace(/\r|\n|^"+|"+$|^'+|'+$/g, "").trim();
}

/**
 * Build canonical HMAC message:
 * signed_field_names: "total_amount,transaction_uuid,product_code"
 * message:           "total_amount=110,transaction_uuid=241028,product_code=EPAYTEST"
 */
export function buildSignedMessage(src, signedFieldNames) {
  const names = String(signedFieldNames)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return names.map((n) => `${n}=${String(src[n] ?? "")}`).join(",");
}

/** HMAC-SHA256 → Base64 */
export function signBase64(message, secret) {
  return crypto.createHmac("sha256", secret).update(message, "utf8").digest("base64");
}

/** Verify a v2 payload signature */
export function verifySignature(payload, secret) {
  const sfn = payload?.signed_field_names;
  const sig = payload?.signature;
  if (!sfn || !sig) return false;
  const msg = buildSignedMessage(payload, sfn);
  const want = signBase64(msg, secret);
  return sig === want;
}

/**
 * Render an auto-submitting POST form.
 * We POST the exact same textual values we used to sign.
 */
export function renderAutoPostForm(action, fields, nonce = "") {
  const inputs = Object.entries(fields)
    .map(
      ([k, v]) =>
        `<input type="hidden" name="${escapeHtml(k)}" value="${escapeHtml(String(v))}" />`
    )
    .join("\n");

  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Redirecting…</title></head>
  <body>
    <form id="esewaForm" method="POST" action="${escapeHtml(action)}">
      ${inputs}
      <noscript><button type="submit">Continue</button></noscript>
    </form>
    <script ${nonce ? `nonce="${nonce}"` : ""}>
      document.getElementById('esewaForm')?.submit();
    </script>
  </body>
</html>`;
}

function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
