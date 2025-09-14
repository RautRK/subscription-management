import axios from "axios";

export const KHALTI_BASE =
  process.env.KHALTI_ENV === "prod"
    ? "https://khalti.com/api/v2"
    : "https://dev.khalti.com/api/v2";

export const KHALTI_EP = {
  initiate: `${KHALTI_BASE}/epayment/initiate/`,
  lookup: `${KHALTI_BASE}/epayment/lookup/`,
};

function authHeaders() {
  const key = process.env.KHALTI_SECRET_KEY;
  if (!key) throw new Error("Missing KHALTI_SECRET_KEY");
  return {
    Authorization: `Key ${key}`,
    "Content-Type": "application/json",
  };
}

// POST /epayment/initiate/
export async function khaltiInitiate(payload) {
  const { data } = await axios.post(KHALTI_EP.initiate, payload, {
    headers: authHeaders(),
    timeout: 15000,
  });
  return data; // { pidx, payment_url, expires_at, expires_in }
}

// POST /epayment/lookup/
export async function khaltiLookup(pidx) {
  const { data } = await axios.post(
    KHALTI_EP.lookup,
    { pidx },
    { headers: authHeaders(), timeout: 15000 }
  );
  return data; // { pidx, total_amount, status, transaction_id, ... }
}
