import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
export const BASE = "http://127.0.0.1:3000";
export const SHOTS = new URL("./.state/shots/", import.meta.url).pathname;
export async function latestMail(to, since) {
  for (let i = 0; i < 40; i++) {
    const r = await fetch("http://127.0.0.1:54324/api/v1/messages").then((r) => r.json());
    const m = r.messages.find((m) => m.To.some((t) => t.Address === to) && new Date(m.Created).getTime() >= since);
    if (m) return fetch(`http://127.0.0.1:54324/api/v1/message/${m.ID}`).then((r) => r.json());
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("keine Mail für " + to);
}
export const PASSWORD = "Test-Passwort-1";
const PW_STATE = new URL("./.state/passwort-gesetzt.json", import.meta.url);
const withPassword = () => (fs.existsSync(PW_STATE) ? JSON.parse(fs.readFileSync(PW_STATE, "utf8")) : []);
export function rememberPassword(email) {
  const known = withPassword();
  if (!known.includes(email)) fs.writeFileSync(PW_STATE, JSON.stringify([...known, email]));
}
/** Link aus der zuletzt an `to` geschickten Mail (href auf /auth/confirm). */
export async function confirmLink(to, since) {
  const mail = await latestMail(to, since);
  const href = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(mail.HTML)?.[1];
  if (!href) throw new Error("kein Link in Mail: " + mail.Text.slice(0, 300));
  return href.replaceAll("&amp;", "&");
}
/** Erstes Passwort über „Passwort vergessen oder noch keins?“ und den Link aus der Mail festlegen. */
export async function setPasswordViaMail(page, email) {
  const since = Date.now() - 1000;
  await page.goto(BASE + "/login");
  await page.click("text=Passwort vergessen oder noch keins?");
  await page.waitForSelector("button:has-text('Link senden')");
  await page.fill("#email", email);
  await page.click("button:has-text('Link senden')");
  await page.waitForSelector("text=Wenn diese Adresse freigeschaltet ist");
  await page.goto(await confirmLink(email, since));
  await page.waitForURL(/\/passwort$/);
  await page.fill("#password", PASSWORD);
  await page.fill("#repeat", PASSWORD);
  await page.click("button:has-text('Passwort speichern')");
  await page.waitForURL(/\/(coach|kunde)/);
  rememberPassword(email);
}
export async function login(page, email) {
  if (!withPassword().includes(email)) return setPasswordViaMail(page, email);
  await page.goto(BASE + "/login");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.click("button:has-text('Anmelden')");
  await page.waitForURL(/\/(coach|kunde)/);
}
export async function browser() {
  const b = await chromium.launch();
  return b;
}
export async function newPage(b, mobile = false) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1200, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  return page;
}
export function check(cond, msg) {
  console.log((cond ? "OK   " : "FAIL ") + msg);
  if (!cond) process.exitCode = 1;
}
