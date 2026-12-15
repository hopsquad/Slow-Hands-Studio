import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { authSecret } from "./env";

// Integration keys are stored AES-256-GCM encrypted; the key derives from AUTH_SECRET, which never touches the database.
function key(): Buffer {
  return createHash("sha256").update(`slowhands-secrets:${authSecret()}`).digest();
}

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${body.toString("base64url")}`;
}

// Returns "" when the value is missing or was sealed under a different AUTH_SECRET.
export function open(sealed: unknown): string {
  if (typeof sealed !== "string" || !sealed.startsWith("v1.")) return "";
  const [, iv, tag, body] = sealed.split(".");
  if (!iv || !tag || !body) return "";
  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(body, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

// "sk_live_abc...wxyz" for display; never the whole key.
export function mask(plain: string): string {
  if (!plain) return "";
  if (plain.length <= 10) return "••••";
  return `${plain.slice(0, 7)}••••${plain.slice(-4)}`;
}
