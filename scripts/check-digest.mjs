// Local check of phase O1's daily feedback digest: the counts (new reports, new appeals, still waiting), that the
// email carries only counts and the /admin link (no message text, no player ids), that the owner's test send works
// (a preview locally) and the 00:05 cron runs it. Local only (needs DEV_SIGN_IN_LINKS=1 in .dev.vars):
//   node scripts/check-digest.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8" }))[0].results;
const test = async () => {
  const res = await fetch(`${base}/api/admin/digest-test`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, Origin: base, "Content-Type": "application/json" }, body: "{}" });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};

const TAG = "O1CHECK";
const now = Date.now();
const secret = "someone@example.com device-0123456789abcdef";
try {
  sql(`DELETE FROM feedback`);
  const before = await test();
  check(before.status === 200 && before.ok && before.counts.feedback === 0 && before.counts.appeals === 0, "empty inbox: counts are zero");
  check(/nothing new/i.test(before.preview?.subject ?? ""), "a forced digest with nothing new says so");

  sql(`INSERT INTO feedback (at, kind, message, account_id) VALUES (${now - 3600000}, 'bug', '${TAG} ${secret}', 'acc-secret-1'), (${now - 7200000}, 'idea', '${TAG}', NULL), (${now - 1800000}, 'appeal', '${TAG} ${secret}', 'acc-secret-1'), (${now - 3 * 86400000}, 'bug', '${TAG} old', NULL), (${now - 5 * 86400000}, 'other', '${TAG} done', NULL)`);
  sql(`UPDATE feedback SET done_at = ${now} WHERE message = '${TAG} done'`);
  const r = await test();
  check(r.counts?.feedback === 2, `2 new reports in the last 24 hours (got ${r.counts?.feedback})`);
  check(r.counts?.appeals === 1, `1 new appeal (got ${r.counts?.appeals})`);
  check(r.counts?.waiting === 4, `4 still waiting, the done one not counted (got ${r.counts?.waiting})`);
  const body = `${r.preview?.subject}\n${r.preview?.text}`;
  check(/2 new reports and ideas/.test(body) && /1 new appeal/.test(body), "the email gives the counts");
  check(body.includes("/admin"), "the email links to /admin");
  check(!body.includes("example.com") && !body.includes("device-") && !body.includes("acc-secret") && !body.includes(TAG), "no message text, email, device or account id in it");

  const noKey = await fetch(`${base}/api/admin/digest-test`, { method: "POST", headers: { Origin: base } });
  check(noKey.status === 401 || noKey.status === 403, `refused without the admin key (${noKey.status})`);

  const cron = await fetch(`${base}/cdn-cgi/handler/scheduled?cron=5+0+*+*+*`);
  check(cron.ok, `the 00:05 cron runs (${cron.status}, digest included; nothing is sent locally)`);
} finally {
  sql(`DELETE FROM feedback WHERE message LIKE '${TAG}%'`);
}
console.log(failures ? `\n${failures} FAILED` : "\nAll passed.");
process.exit(failures ? 1 : 0);
