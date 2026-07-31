import { createHash, randomBytes } from "node:crypto";

export function hashKey(plain: string): string {
  return createHash("sha256").update(plain).digest("hex");
}

export function generateKey(): { plain: string; prefix: string; hash: string } {
  const raw = randomBytes(32).toString("hex");
  const plain = `zf_live_${raw}`;
  const prefix = plain.slice(0, 16);
  const hash = hashKey(plain);
  return { plain, prefix, hash };
}
