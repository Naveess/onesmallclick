// The crew link's preview picture (prompt 359): every share moment's link names a picture that exists, the right one
// for its detail. Run against a local dev server (needs the first-run D1 migrations):
//   node scripts/check-share.mjs [http://localhost:5173]

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures++;
};

const s = await fetch(`${base}/api/session`);
const cookie = s.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const { code } = await (await fetch(`${base}/api/crew-link`, { headers: { cookie } })).json();
check(/^[a-z0-9]{6}$/.test(code ?? ""), "a crew code");

const WANT = [
  ["rank", "", "rank"],
  ["country", "", "countries"],
  ["header", "", "default"],
  ["milestone", "4", "milestone-halfway"],
  ["milestone", "ceres-3", "milestone-ceres-halfway"],
  ["milestone", "99", "default"],
  ["arrival", "vesta", "arrival-vesta"],
  ["branch", "jupiter", "branch-jupiter"],
  ["fact", "ceres-1", "destination-ceres"],
  ["badge", "", "badge"],
  ["signal", "", "signal"],
  ["safe", "", "safe"],
  ["goal", "", "goal"],
  ["burn", "", "burn"],
  ["nonsense", "<x>", "default"],
];
await Promise.all(
  WANT.map(async ([m, d, want]) => {
    const html = await (await fetch(`${base}/c/${code}?m=${m}${d ? `&d=${encodeURIComponent(d)}` : ""}&v=copy`)).text();
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? "";
    const file = await fetch(image);
    const png = file.ok && file.headers.get("content-type") === "image/png";
    await file.arrayBuffer();
    check(image === `${base}/share/${want}.png` && png, `${m}${d ? ` ${d}` : ""}: ${want}.png`);
    check(/property="og:title" content="[^"{}]+ invited you to the crew"/.test(html) && !/content="[^"]*\{\w+\}/.test(html), `${m}${d ? ` ${d}` : ""}: the words are filled in`);
  }),
);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
