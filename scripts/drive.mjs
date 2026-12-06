// Backups to Google Drive without a person (prompt 176): rclone, linked once to the game's own account,
// onesmallclick@gmail.com, with Drive's "drive.file" access (rclone can only see and change files it made itself).
// Everything goes to one folder, "OneSmallClick backups (automatic)"; the folders Nav uploaded to by hand stay as
// history. Only encrypted files (*.sql.enc) are ever sent.
//
//   npm run backup:drive-setup     once per computer: links rclone to onesmallclick@gmail.com (opens a browser to sign
//                                  in), makes the folder, and uploads every encrypted backup not there yet
//   npm run backup:upload          uploads any encrypted backup not in Drive yet, and prunes Drive (over 90 days,
//                                  the newest 3 kept); `npm run backup` already does this after each backup
//
// rclone: `winget install Rclone.Rclone` (installed on Nav's home computer, prompt 176). Its link (an OAuth token) is
// in rclone's own config (%APPDATA%\rclone\rclone.conf), never in this repo.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REMOTE = "osc-drive";
export const FOLDER = "OneSmallClick backups (automatic)";
const ENC_DAYS = 90;
const KEEP_NEWEST = 3;
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ENC = join(ROOT, "..", "onesmallclick-backups", "encrypted");

/** rclone on PATH, or where winget puts it (a shell opened before the install doesn't have it on PATH yet). */
export function findRclone() {
  const works = (cmd) => spawnSync(cmd, ["version"], { encoding: "utf-8" }).status === 0;
  if (works("rclone")) return "rclone";
  const pkgs = join(process.env.LOCALAPPDATA ?? "", "Microsoft", "WinGet", "Packages");
  if (!existsSync(pkgs)) return null;
  for (const d of readdirSync(pkgs).filter((x) => x.startsWith("Rclone.Rclone"))) {
    for (const sub of readdirSync(join(pkgs, d))) {
      const exe = join(pkgs, d, sub, "rclone.exe");
      if (existsSync(exe) && works(exe)) return exe;
    }
  }
  return null;
}

function rclone() {
  const exe = findRclone();
  if (!exe) return null;
  return (args, opts = {}) => spawnSync(exe, args, { encoding: "utf-8", maxBuffer: 1 << 26, ...opts });
}

const linked = (run) => run(["listremotes"]).stdout.split(/\r?\n/).includes(`${REMOTE}:`);
const lastLine = (r) => (r.stderr || r.stdout || "").trim().split("\n").pop();

/**
 * Uploads the given encrypted files (those not in the folder at the same size), checks each is there at its size, and
 * prunes Drive copies over 90 days (keeping the newest 3). Never throws: { ok, message }.
 */
export function uploadToDrive(files) {
  const run = rclone();
  if (!run) return { ok: false, message: "rclone isn't installed: winget install Rclone.Rclone, then npm run backup:drive-setup." };
  if (!linked(run)) return { ok: false, message: "rclone isn't linked to the Drive yet: run npm run backup:drive-setup once (signs in as onesmallclick@gmail.com)." };
  const dest = `${REMOTE}:${FOLDER}`;
  const listNow = () => {
    const l = run(["lsjson", dest, "--files-only"]);
    return l.status === 0 ? JSON.parse(l.stdout) : null;
  };
  let there = listNow() ?? [];
  const sent = [];
  for (const file of files.filter((f) => f.endsWith(".sql.enc"))) {
    const size = statSync(file).size;
    if (there.some((f) => f.Name === basename(file) && f.Size === size)) continue;
    const copy = run(["copyto", file, `${dest}/${basename(file)}`, "--retries", "3"]);
    if (copy.status !== 0) return { ok: false, message: `rclone couldn't upload ${basename(file)}: ${lastLine(copy)}` };
    sent.push({ name: basename(file), size });
  }
  there = listNow();
  if (!there) return { ok: false, message: "rclone couldn't list the Drive folder after uploading." };
  for (const s of sent) {
    if (!there.some((f) => f.Name === s.name && f.Size === s.size)) return { ok: false, message: `${s.name} isn't in Drive at the right size after the upload.` };
  }
  const cutoff = Date.now() - ENC_DAYS * 86_400_000;
  const old = there
    .filter((f) => f.Name.endsWith(".sql.enc"))
    .sort((a, b) => Date.parse(b.ModTime) - Date.parse(a.ModTime))
    .slice(KEEP_NEWEST)
    .filter((f) => Date.parse(f.ModTime) < cutoff);
  for (const f of old) run(["deletefile", `${dest}/${f.Name}`]);
  const what = sent.length ? `uploaded ${sent.map((s) => `${s.name} (${s.size.toLocaleString("en-GB")} bytes)`).join(", ")}, checked` : "nothing new to upload";
  return { ok: true, message: `${what}; ${there.length - old.length} in onesmallclick@gmail.com › ${FOLDER}; removed ${old.length} over ${ENC_DAYS} days.` };
}

/** Every local encrypted backup, oldest first. */
function localEncrypted() {
  if (!existsSync(ENC)) return [];
  return readdirSync(ENC)
    .filter((f) => f.endsWith(".sql.enc"))
    .map((f) => join(ENC, f))
    .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs);
}

function setup() {
  const run = rclone();
  if (!run) {
    console.error("rclone isn't installed. Run: winget install Rclone.Rclone   (then this again)");
    process.exit(1);
  }
  if (!linked(run)) {
    console.log("A browser opens: sign in as onesmallclick@gmail.com and allow rclone (it can only see files it makes).");
    const made = run(["config", "create", REMOTE, "drive", "scope=drive.file"], { stdio: "inherit" });
    if (made.status !== 0 || !linked(run)) {
      console.error("The link wasn't made. Try again, or run: rclone config");
      process.exit(1);
    }
  }
  const who = run(["about", `${REMOTE}:`, "--json"]);
  if (who.status !== 0) {
    console.error(`rclone is set up but Drive didn't answer: ${lastLine(who)}`);
    process.exit(1);
  }
  run(["mkdir", `${REMOTE}:${FOLDER}`]);
  const r = uploadToDrive(localEncrypted());
  console.log(r.ok ? `Linked. ${r.message}` : `Linked, but: ${r.message}`);
  process.exit(r.ok ? 0 : 2);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const mode = process.argv[2];
  if (mode === "setup") setup();
  else if (mode === "upload") {
    const r = uploadToDrive(localEncrypted());
    console.log(r.ok ? `Drive: ${r.message}` : `Drive upload NOT done: ${r.message}`);
    process.exit(r.ok ? 0 : 2);
  } else {
    console.error("node scripts/drive.mjs setup | upload");
    process.exit(1);
  }
}
