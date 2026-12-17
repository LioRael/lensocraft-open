import { Buffer } from "node:buffer";
import { randomBytes, timingSafeEqual, createHash, scrypt } from "node:crypto";
import type { ScryptOptions } from "node:crypto";
import { promisify } from "node:util";

import { HttpError } from "./contracts";

export const PASSWORD_SCHEME = "scrypt-16384-8-5-v1";
const LEGACY_SCHEME = "pbkdf2-sha256-600000-v1";
const ITERATIONS = 600_000;
const deriveLegacy = async (password: string, salt: string) => {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  return Buffer.from(
    await crypto.subtle.deriveBits(
      {
        hash: "SHA-256",
        iterations: ITERATIONS,
        name: "PBKDF2",
        salt: new TextEncoder().encode(salt),
      },
      material,
      256
    )
  );
};
const nativeScrypt: (
  password: string,
  salt: string,
  length: number,
  options: ScryptOptions,
  callback: (error: Error | null, key: Buffer) => void
) => void = scrypt;
const scryptAsync = promisify(nativeScrypt);
const derive = (password: string, salt: string) =>
  scryptAsync(password, salt, 32, {
    N: 16_384,
    maxmem: 33_554_432,
    p: 5,
    r: 8,
  });

export const passwordRecord = async (password: string) => {
  if (password.length < 12 || password.length > 256) {
    throw new HttpError(400, "Password must contain 12–256 characters");
  }
  const password_salt = Buffer.from(randomBytes(16)).toString("hex");
  const value = await derive(password, password_salt);
  return {
    password_hash: Buffer.from(value).toString("hex"),
    password_salt,
    password_scheme: PASSWORD_SCHEME,
  };
};
export const verifyPassword = async (
  password: string,
  record: {
    password_hash: string | null;
    password_salt: string | null;
    password_scheme: string | null;
  }
) => {
  if (
    ![PASSWORD_SCHEME, LEGACY_SCHEME].includes(record.password_scheme ?? "") ||
    !record.password_hash ||
    !record.password_salt
  ) {
    return false;
  }
  const value =
    record.password_scheme === LEGACY_SCHEME
      ? await deriveLegacy(password, record.password_salt)
      : await derive(password, record.password_salt);
  const expected = Buffer.from(record.password_hash, "hex");
  return expected.length === value.length && timingSafeEqual(expected, value);
};
export const secretDigest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
