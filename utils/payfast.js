const crypto = require("crypto");
const dns = require("dns").promises;

const mode = () => String(process.env.PAYFAST_MODE || "").toLowerCase();
const live = mode() === "live";
const host = live ? "www.payfast.co.za" : "sandbox.payfast.co.za";
const isMock = () => mode() === "mock" && process.env.NODE_ENV !== "production";

const VALID_HOSTS = [
  "www.payfast.co.za",
  "sandbox.payfast.co.za",
  "w1w.payfast.co.za",
  "w2w.payfast.co.za",
];

const isConfigured = () => {
  if (isMock()) return true;
  const { PAYFAST_MERCHANT_ID: id, PAYFAST_MERCHANT_KEY: key } = process.env;
  const base = String(process.env.BASE_URL || "").replace(/\/+$/, "");
  if (!/^\d{8}$/.test(id || "")) console.warn("[payfast] PAYFAST_MERCHANT_ID should be 8 digits");
  if (!/^[A-Za-z0-9]{13}$/.test(key || "")) console.warn("[payfast] PAYFAST_MERCHANT_KEY should be 13 characters");
  if (!/^https:\/\/[^/\s]+\.[^/\s]+$/.test(base)) console.warn("[payfast] BASE_URL should look like https://your-domain");
  return Boolean(id && key);
};



// PayFast expects PHP-style urlencoding: spaces as "+", uppercase hex
const encode = (value) =>
  encodeURIComponent(String(value).trim())
    .replace(/%20/g, "+")
    .replace(/[!'()*~]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

// fields in the order given, signature excluded
const paramString = (data) =>
  Object.entries(data)
    .filter(([key]) => key !== "signature")
    .map(([key, value]) => `${key}=${encode(value ?? "")}`)
    .join("&");

const sign = (data) => {
  let str = paramString(data);
  if (process.env.PAYFAST_PASSPHRASE) {
    str += `&passphrase=${encode(process.env.PAYFAST_PASSPHRASE)}`;
  }
  return crypto.createHash("md5").update(str).digest("hex");
};

const hasValidSignature = (data) => data.signature === sign(data);

const buildPayment = ({ orderId, amount, itemName, firstName, lastName, email }) => {
  const base = String(process.env.BASE_URL || "").replace(/\/+$/, "");
  const fields = {
    merchant_id: process.env.PAYFAST_MERCHANT_ID,
    merchant_key: process.env.PAYFAST_MERCHANT_KEY,
    return_url: `${base}/checkout/success?order=${orderId}`,
    cancel_url: `${base}/cart`,
    notify_url: `${base}/payfast/notify`,
    name_first: firstName,
    name_last: lastName,
    email_address: email,
    m_payment_id: orderId,
    amount: amount.toFixed(2),
    item_name: itemName,
  };

  // empty fields must not be sent or signed
  const clean = Object.fromEntries(
    Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
  );
  clean.signature = sign(clean);

  // an array of pairs keeps the field order the signature depends on
  return { action: `https://${host}/eng/process`, fields: Object.entries(clean) };
};

// is the request from one of PayFast's servers?
const isPayFastIp = async (ips) => {
  const wanted = ips.map((ip) => String(ip).trim().replace(/^::ffff:/, "")).filter(Boolean);
  const lookups = await Promise.all(
    VALID_HOSTS.map((h) => dns.lookup(h, { all: true, family: 4 }).catch(() => []))
  );
  const allowed = new Set(lookups.flat().map((r) => r.address));
  return wanted.some((ip) => allowed.has(ip));
};

// ask PayFast to confirm the notification is genuine
const confirmWithPayFast = async (data) => {
  const res = await fetch(`https://${host}/eng/query/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: paramString(data),
  });
  return (await res.text()).trim() === "VALID";
};

module.exports = {
  isConfigured,
  isMock,
  buildPayment,
  hasValidSignature,
  isPayFastIp,
  confirmWithPayFast,
};