// controllers/paymentController.js

import {
  // eSewa
  createEsewaPayment,
  getPaymentByPid,
  markPaymentVerified,
  markPaymentFailed,
  createSubscriptionForPayment,

  // Admin + lists
  adminUpdatePaymentStatus,
  listPayments,
  listSubscriptions,

  // Khalti
  createKhaltiPaymentAndInitiate,
  khaltiFinalizeByLookup,
} from "../services/paymentService.js";

import {
  buildSignedMessage,
  signBase64,
  verifySignature,
  renderAutoPostForm,
  getEsewaSecret,
  ESEWA_FORM_URL,
} from "../utils/esewa.js";

/* ------------------------------ ENV ------------------------------ */

const BASE_URL = process.env.BASE_URL || "http://localhost:4000";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";
const ESEWA_MERCHANT_CODE = (process.env.ESEWA_MERCHANT_CODE || "EPAYTEST").trim();
const ESEWA_DEBUG = process.env.ESEWA_DEBUG === "1";
const ESEWA_SECRET = getEsewaSecret() || "8gBm/:&EnhH.1/q"; // RC fallback

/* ============================== eSewa ============================== */

/** POST /api/payments/esewa/initiate  { productId } */
export async function initiateEsewaPayment(req, res) {
  try {
    const user = req.user;
    if (!user?.id) return res.status(401).json({ message: "Unauthorized" });
    if (user.role === "admin" || user.role === "superadmin") {
      return res.status(403).json({ message: "Only normal users can purchase." });
    }

    const { productId } = req.body;
    if (!productId) return res.status(400).json({ message: "productId is required" });

    const { payment, product } = await createEsewaPayment({ user, productId });
    const redirectUrl = `${BASE_URL}/api/payments/esewa/redirect/${encodeURIComponent(payment.pid)}`;

    return res.json({
      pid: payment.pid,
      product: { id: product._id, name: product.name },
      redirectUrl,
    });
  } catch (err) {
    console.error("initiateEsewaPayment:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

/**
 * GET /api/payments/esewa/redirect/:pid[?debug=1]
 * Signs name=value triplets in EXACT order and posts the same values.
 */
export async function renderEsewaRedirect(req, res) {
  try {
    const { pid } = req.params;
    const debug = req.query.debug === "1";
    const row = await getPaymentByPid(pid);
    if (!row) return res.status(404).send("Payment not found");

    // Coerce to integers (RC works fine with integer paisa-less rupees)
    const toIntStr = (n) => String(Math.round(Number(n || 0)));

    const amountStr = toIntStr(row.amt);
    const taxStr    = toIntStr(row.txAmt);
    const pscStr    = toIntStr(row.psc);
    const pdcStr    = toIntStr(row.pdc);
    const totalStr  = toIntStr(row.tAmt);

    // sanity: must add up using the same coercion
    const recomputed = Number(amountStr) + Number(taxStr) + Number(pscStr) + Number(pdcStr);
    if (Number(totalStr) !== recomputed) {
      console.error("[eSewa] total mismatch", { amountStr, taxStr, pscStr, pdcStr, totalStr, recomputed });
      return res.status(400).send("Invalid totals for eSewa");
    }

    const fields = {
      amount: amountStr,
      tax_amount: taxStr,
      total_amount: totalStr,
      transaction_uuid: row.pid,
      product_code: ESEWA_MERCHANT_CODE, // EPAYTEST on RC
      product_service_charge: pscStr,
      product_delivery_charge: pdcStr,
      success_url: `${BASE_URL}/api/payments/esewa/success`,
      failure_url: `${BASE_URL}/api/payments/esewa/failure`,
      signed_field_names: "total_amount,transaction_uuid,product_code",
    };

    // HMAC over name=value pairs in the exact order above
    const message = buildSignedMessage(fields, fields.signed_field_names);
    const signature = signBase64(message, ESEWA_SECRET);
    fields.signature = signature;

    if (ESEWA_DEBUG || debug) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      return res.send(`
<!doctype html><html><body style="font-family:system-ui;padding:16px">
  <h2>eSewa v2 Debug (RC)</h2>
  <p><b>Form action:</b> ${ESEWA_FORM_URL}</p>
  <h3>signed_field_names</h3><pre>${fields.signed_field_names}</pre>
  <h3>HMAC message (must be name=value)</h3><pre>${message}</pre>
  <h3>Signature (Base64)</h3><pre>${signature}</pre>
  <h3>POST payload</h3><pre>${JSON.stringify(fields, null, 2)}</pre>
  <form action="${ESEWA_FORM_URL}" method="POST">
    ${Object.entries(fields).map(([k,v]) => `<input type="hidden" name="${k}" value="${String(v)}" />`).join("\n")}
    <button type="submit">POST to eSewa</button>
  </form>
</body></html>`);
    }

    const nonce = res.locals?.cspNonce || "";
    const html = renderAutoPostForm(ESEWA_FORM_URL, fields, nonce);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.send(html);
  } catch (err) {
    console.error("renderEsewaRedirect:", err);
    return res.status(500).send("Server error");
  }
}

/** ALL /api/payments/esewa/success */
export async function esewaSuccess(req, res) {
  try {
    const base64 = (req.method === "POST" ? req.body?.data : req.query?.data) || null;

    if (base64) {
      const jsonStr = Buffer.from(String(base64), "base64").toString("utf8");
      let payload;
      try { payload = JSON.parse(jsonStr); }
      catch { return res.redirect(`${FRONTEND_URL}/payment/failed?reason=bad_payload`); }

      const ok = verifySignature(payload, ESEWA_SECRET);
      if (!ok) {
        await markPaymentFailed({ pid: String(payload.transaction_uuid), raw: { payload, reason: "bad_signature" } });
        return res.redirect(`${FRONTEND_URL}/payment/failed?reason=verify_failed`);
      }

      if (payload.status !== "COMPLETE") {
        await markPaymentFailed({ pid: String(payload.transaction_uuid), raw: { payload, reason: payload.status } });
        return res.redirect(`${FRONTEND_URL}/payment/failed?reason=${encodeURIComponent(payload.status)}`);
      }

      const payment = await markPaymentVerified({
        pid: String(payload.transaction_uuid),
        refId: String(payload.transaction_code || ""),
        raw: payload,
      });
      await createSubscriptionForPayment(payment);

      return res.redirect(
        `${FRONTEND_URL}/payment/success?pid=${encodeURIComponent(payment.pid)}&refId=${encodeURIComponent(String(payload.transaction_code || ""))}`
      );
    }

    // legacy fallback (rare on v2)
    const legacy = req.query || {};
    if (legacy.transaction_uuid && legacy.signature && legacy.signed_field_names) {
      const ok = verifySignature(legacy, ESEWA_SECRET);
      if (!ok || legacy.status !== "COMPLETE") {
        await markPaymentFailed({ pid: String(legacy.transaction_uuid), raw: { legacy } });
        return res.redirect(`${FRONTEND_URL}/payment/failed?reason=verify_failed`);
      }
      const payment = await markPaymentVerified({
        pid: String(legacy.transaction_uuid),
        refId: String(legacy.transaction_code || ""),
        raw: legacy,
      });
      await createSubscriptionForPayment(payment);
      return res.redirect(
        `${FRONTEND_URL}/payment/success?pid=${encodeURIComponent(payment.pid)}&refId=${encodeURIComponent(String(legacy.transaction_code || ""))}`
      );
    }

    return res.redirect(`${FRONTEND_URL}/payment/failed?reason=missing_data`);
  } catch (err) {
    console.error("esewaSuccess:", err);
    return res.redirect(`${FRONTEND_URL}/payment/failed?reason=server_error`);
  }
}

/** ALL /api/payments/esewa/failure */
export async function esewaFailure(req, res) {
  try {
    const base64 = (req.method === "POST" ? req.body?.data : req.query?.data) || null;

    if (base64) {
      try {
        const jsonStr = Buffer.from(String(base64), "base64").toString("utf8");
        const payload = JSON.parse(jsonStr);
        await markPaymentFailed({ pid: String(payload.transaction_uuid), raw: payload });
        return res.redirect(`${FRONTEND_URL}/payment/failed?pid=${encodeURIComponent(String(payload.transaction_uuid))}`);
      } catch { /* fall through */ }
    }

    const pid = req.query?.transaction_uuid || req.query?.oid;
    if (pid) {
      await markPaymentFailed({ pid: String(pid), raw: { query: req.query } });
      return res.redirect(`${FRONTEND_URL}/payment/failed?pid=${encodeURIComponent(String(pid))}`);
    }

    return res.redirect(`${FRONTEND_URL}/payment/failed?reason=unknown`);
  } catch (err) {
    console.error("esewaFailure:", err);
    return res.redirect(`${FRONTEND_URL}/payment/failed?reason=server_error`);
  }
}

/* ============================== Khalti ============================== */

export async function initiateKhaltiPayment(req, res) {
  try {
    const user = req.user;
    if (!user?.id) return res.status(401).json({ message: "Unauthorized" });
    if (user.role === "admin" || user.role === "superadmin") {
      return res.status(403).json({ message: "Only normal users can purchase." });
    }

    const { productId } = req.body;
    if (!productId) return res.status(400).json({ message: "productId is required" });

    const { payment, product, paymentUrl } = await createKhaltiPaymentAndInitiate({ user, productId });
    return res.json({
      pid: payment.pid,
      pidx: payment.pidx,
      product: { id: product._id, name: product.name },
      paymentUrl,
    });
  } catch (err) {
    console.error("initiateKhaltiPayment:", err?.response?.data || err);
    return res.status(500).json({ message: "Failed to initiate Khalti payment" });
  }
}

export async function khaltiReturn(req, res) {
  try {
    const { pidx } = req.query;
    if (!pidx) return res.redirect(`${FRONTEND_URL}/payment/failed?reason=missing_pidx`);

    const { ok, payment, status } = await khaltiFinalizeByLookup(String(pidx));

    if (ok) {
      return res.redirect(
        `${FRONTEND_URL}/payment/success?pid=${encodeURIComponent(payment.pid)}&refId=${encodeURIComponent(status.transaction_id || "")}`
      );
    }

    return res.redirect(
      `${FRONTEND_URL}/payment/failed?pid=${encodeURIComponent(payment?.pid || "")}&reason=${encodeURIComponent(status?.status || "failed")}`
    );
  } catch (err) {
    console.error("khaltiReturn:", err?.response?.data || err);
    return res.redirect(`${FRONTEND_URL}/payment/failed?reason=server_error`);
  }
}

/* ============================== Admin ============================== */

export async function adminSetPaymentStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!["paid", "failed", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const updated = await adminUpdatePaymentStatus({ id, status });
    return res.json(updated);
  } catch (err) {
    console.error("adminSetPaymentStatus:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function adminListPayments(_req, res) {
  try {
    const list = await listPayments();
    return res.json(list);
  } catch (err) {
    console.error("adminListPayments:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function adminListSubscriptions(_req, res) {
  try {
    const list = await listSubscriptions();
    return res.json(list);
  } catch (err) {
    console.error("adminListSubscriptions:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}
