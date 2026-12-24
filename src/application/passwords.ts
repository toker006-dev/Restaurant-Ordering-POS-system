import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// One of the settings OWASP recommends for scrypt. Each hash records its own
// settings, so they can be raised later without locking anyone out.
const SETTINGS = { N: 2 ** 14, r: 8, p: 5 };
const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize(), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

/** Only tests pass their own settings, to make cheap hashes quickly. */
export async function hashPassword(password: string, settings = SETTINGS) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, settings);
  const { N, r, p } = settings;
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function passwordMatches(password: string, hash: string) {
  const [, N, r, p, salt, key] = hash.split("$");
  const options = { N: Number(N), r: Number(r), p: Number(p) };
  const derived = await derive(password, Buffer.from(salt!, "base64"), options);
  return timingSafeEqual(derived, Buffer.from(key!, "base64"));
}
