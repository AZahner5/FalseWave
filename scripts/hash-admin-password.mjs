import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error("Usage: node scripts/hash-admin-password.mjs <password>");
  process.exit(1);
}

const n = 16384;
const r = 8;
const p = 1;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 32, { N: n, r, p });
console.log(`scrypt$${n}$${r}$${p}$${salt.toString("base64url")}$${hash.toString("base64url")}`);
