const SECRET_STRING =
  process.env.SESSION_SECRET || "duress-pin-secret-key-hackathon-2026-default-32-bytes";

export interface BankingSession {
  mode: "real" | "decoy";
  iat?: number;
  exp?: number;
}

export interface AdminSession {
  role: "admin";
  iat?: number;
  exp?: number;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64").toString("utf-8");
}

async function createJwt(payload: Record<string, any>, expiresInSeconds: number): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  const key = await getHmacKey(SECRET_STRING);
  const signatureArrayBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(dataToSign)
  );

  const signatureBase64Url = Buffer.from(signatureArrayBuffer)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${dataToSign}.${signatureBase64Url}`;
}

async function verifyJwt<T = Record<string, any>>(token: string): Promise<T | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, signatureBase64Url] = parts;
    const dataToVerify = `${encodedHeader}.${encodedPayload}`;

    const key = await getHmacKey(SECRET_STRING);

    let base64Sig = signatureBase64Url.replace(/-/g, "+").replace(/_/g, "/");
    while (base64Sig.length % 4 !== 0) {
      base64Sig += "=";
    }
    const signatureBuffer = Buffer.from(base64Sig, "base64");

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBuffer,
      new TextEncoder().encode(dataToVerify)
    );

    if (!isValid) return null;

    const payloadJson = base64UrlDecode(encodedPayload);
    const payload = JSON.parse(payloadJson);

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null;
    }

    return payload as T;
  } catch {
    return null;
  }
}

/**
 * Sign a banking session JWT (real vs decoy mode)
 */
export async function createBankingSessionToken(mode: "real" | "decoy"): Promise<string> {
  return await createJwt({ mode }, 60 * 60 * 2); // 2 hours
}

/**
 * Verify banking session JWT
 */
export async function verifyBankingSessionToken(token: string): Promise<BankingSession | null> {
  const payload = await verifyJwt<{ mode?: string }>(token);
  if (payload && (payload.mode === "real" || payload.mode === "decoy")) {
    return { mode: payload.mode as "real" | "decoy" };
  }
  return null;
}

/**
 * Sign an admin session JWT
 */
export async function createAdminSessionToken(): Promise<string> {
  return await createJwt({ role: "admin" }, 60 * 60 * 8); // 8 hours
}

/**
 * Verify admin session JWT
 */
export async function verifyAdminSessionToken(token: string): Promise<AdminSession | null> {
  const payload = await verifyJwt<{ role?: string }>(token);
  if (payload && payload.role === "admin") {
    return { role: "admin" };
  }
  return null;
}
