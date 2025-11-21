import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'node:http';
import https from 'node:https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function resolveChromiumPath() {
  const candidates = [
    'C\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe',
    'C\\\\Program Files (x86)\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe',
    'C\\\\Program Files\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe',
    'C\\\\Program Files (x86)\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function main() {
  const chromiumPath = await resolveChromiumPath();
  let puppeteer;
  try {
    puppeteer = await import('puppeteer-core');
  } catch {
    console.error('puppeteer-core not installed');
    process.exit(1);
  }
  let browser;
  if (chromiumPath) {
    browser = await puppeteer.launch({ headless: true, executablePath: chromiumPath });
  } else {
    try {
      browser = await puppeteer.launch({ headless: true, channel: 'chrome' });
    } catch {
      browser = await puppeteer.launch({ headless: true, channel: 'msedge' });
    }
  }
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  page.on('console', (msg) => console.log('BROWSER:', msg.text()));
  page.on('response', async (res) => {
    const url = res.url();
    if (url.includes('/api/auth/login')) {
      console.log('BROWSER: login response', res.status());
      try { const t = await res.text(); console.log('BROWSER: login body', t.slice(0,200)); } catch {}
    }
    if (res.status() >= 400 && (url.includes('/api/') || url.includes('localhost:4000'))) {
      console.log('BROWSER: http', res.status(), url);
    }
  });
  page.on('requestfailed', (req) => {
    console.log('BROWSER: request failed', req.url(), req.failure()?.errorText);
  });

  // Direct API login to get token/role
  const payload = JSON.stringify({ email: 'dean@mtun.local', password: 'password123' });
  const res = await fetch('http://localhost:4000/api/auth/login', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: payload });
  if (!res.ok) throw new Error('API login failed: '+res.status);
  const { token, user } = await res.json();

  // Go to login and inject localStorage
  await page.goto('http://localhost:3000/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ token, role }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
  }, { token, role: user.role });
  try {
    await page.goto('http://localhost:3000/dashboard', { waitUntil: 'domcontentloaded' });
  } catch (_) {
    // ignore possible net::ERR_ABORTED from client-side redirects
  }
  await page.waitForFunction(
    (role) => location.pathname.startsWith('/dashboard') && localStorage.getItem('role')===role && !!localStorage.getItem('token'),
    { timeout: 20000 },
    user.role
  );

  const url = page.url();
  const tokenLS = await page.evaluate(() => localStorage.getItem('token'));
  const roleLS = await page.evaluate(() => localStorage.getItem('role'));

  console.log(JSON.stringify({ ok: true, url, hasToken: !!tokenLS, role: roleLS }, null, 2));
  await browser.close();
}

main().catch((e) => {
  console.error(JSON.stringify({ ok: false, error: e?.message }, null, 2));
  process.exit(1);
});
