import crypto from "crypto";

const algorithm = "aes-256-gcm";

function getKey() {
  const key = process.env.DATA_ENCRYPTION_KEY || "";
  if (!key || (key.length !== 64 && key.length !== 44)) {
    throw new Error("Invalid DATA_ENCRYPTION_KEY. Provide 32-byte hex or base64.");
  }
  // Support hex or base64 input
  const isHex = /^[0-9a-fA-F]+$/.test(key);
  return isHex ? Buffer.from(key, "hex") : Buffer.from(key, "base64");
}

export function encryptSecret(plainText) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(algorithm, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decryptSecret(payload) {
  const buf = Buffer.from(String(payload), "base64");
  const iv = buf.subarray(0, 12);
  const authTag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = crypto.createDecipheriv(algorithm, getKey(), iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString("utf8");
}


