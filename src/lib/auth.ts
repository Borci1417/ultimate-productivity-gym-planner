import { createHmac, timingSafeEqual } from "crypto";

const encoder = new TextEncoder();

const base64Url = (value: string | Buffer) =>
  Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

export function signJwt(payload: Record<string, unknown>) {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64Url(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) }));
  const secret = process.env.JWT_SECRET ?? "local-dev-secret";
  const signature = createHmac("sha256", secret).update(`${header}.${body}`).digest();
  return `${header}.${body}.${base64Url(signature)}`;
}

export function verifyJwt(token: string) {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) return null;
  const secret = process.env.JWT_SECRET ?? "local-dev-secret";
  const expected = base64Url(createHmac("sha256", secret).update(`${header}.${body}`).digest());
  const expectedBytes = encoder.encode(expected);
  const signatureBytes = encoder.encode(signature);
  if (expectedBytes.length !== signatureBytes.length) return null;
  if (!timingSafeEqual(expectedBytes, signatureBytes)) return null;
  return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Record<string, unknown>;
}
