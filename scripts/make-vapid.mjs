// Phase Q1b-2: makes the VAPID key pair that signs the game's push notifications (once; the public half is in
// wrangler.jsonc `vars` as VAPID_PUBLIC_KEY, the private half is the secret VAPID_PRIVATE_KEY).
//   node scripts/make-vapid.mjs            → writes VAPID_PRIVATE_KEY into .dev.vars and prints only the public key
// The game has had its real pair since Q1b-2. On a copy without .dev.vars' key (a cloud session), this makes a pair
// for local tests only: both halves go in .dev.vars, where the public one stands in for wrangler.jsonc's. Never put that
// pair in wrangler.jsonc or in production: every subscription would be orphaned.
// For production: npx wrangler secret put VAPID_PRIVATE_KEY (paste the value from .dev.vars; never print it in chat).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const path = fileURLToPath(new URL("../.dev.vars", import.meta.url));
const vars = readFileSync(path, "utf-8");
if (/^VAPID_PRIVATE_KEY=./m.test(vars)) {
  console.log("VAPID_PRIVATE_KEY is already in .dev.vars; not making a new pair (that would orphan every subscription).");
  process.exit(0);
}
const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
const b64 = (u8) => Buffer.from(u8).toString("base64url");
const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)); // 0x04 || x || y
const priv = JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d });
if (/"VAPID_PUBLIC_KEY":\s*"[^"]/.test(readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf-8"))) {
  writeFileSync(path, vars.replace(/\s*$/, "\n") + `\n# For local tests only (scripts/make-vapid.mjs): not the game's real pair. Never use it in production.\nVAPID_PUBLIC_KEY=${b64(raw)}\nVAPID_PRIVATE_KEY=${priv}\n`);
  console.log("A push key pair for local tests is in .dev.vars. Restart npm run dev. Leave wrangler.jsonc and production as they are.");
  process.exit(0);
}
writeFileSync(path, vars.replace(/\s*$/, "\n") + `\n# Phase Q1b-2: signs the push notifications (scripts/make-vapid.mjs). Production: npx wrangler secret put VAPID_PRIVATE_KEY\nVAPID_PRIVATE_KEY=${priv}\n`);
console.log("public key (for wrangler.jsonc VAPID_PUBLIC_KEY):", b64(raw));
