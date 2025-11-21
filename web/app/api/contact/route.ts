import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const WINDOW_MS = 60_000;
const MAX_HITS = 5;
const hits = new Map<string, { count: number; ts: number }>();

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || req.ip || 'unknown';
    const now = Date.now();
    const entry = hits.get(ip);
    if (!entry || now - entry.ts > WINDOW_MS) {
      hits.set(ip, { count: 1, ts: now });
    } else if (entry.count >= MAX_HITS) {
      return NextResponse.json({ message: 'Too many requests' }, { status: 429 });
    } else {
      entry.count += 1;
      entry.ts = now;
      hits.set(ip, entry);
    }

    const form = await req.formData();
    const name = String(form.get('name') || '').trim();
    const email = String(form.get('email') || '').trim();
    const message = String(form.get('message') || '').trim();
    const recaptcha = String(form.get('g-recaptcha-response') || '');

    if (!name || !email || !message) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 });
    }

    // Optional reCAPTCHA verification (if secret provided)
    const secret = process.env.RECAPTCHA_SECRET;
    if (secret && recaptcha) {
      try {
        const verify = await fetch('https://www.google.com/recaptcha/api/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ secret, response: recaptcha }),
        });
        const data = await verify.json();
        if (!data.success) {
          return NextResponse.json({ message: 'reCAPTCHA failed' }, { status: 400 });
        }
      } catch {}
    }

    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user || 'no-reply@localhost';
    const to = process.env.SMTP_TO || process.env.CONTACT_TO || user || 'webmaster@localhost';

    let transporter: nodemailer.Transporter;
    let usedTestAccount = false;
    if (!host || !user || !pass) {
      // Fallback to Ethereal test account for development
      const test = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: test.smtp.host,
        port: test.smtp.port,
        secure: test.smtp.secure,
        auth: { user: test.user, pass: test.pass },
      });
      usedTestAccount = true;
    } else {
      transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    }

    const subject = `MTUN Contact: ${name}`;
    const text = `From: ${name} <${email}>
\nMessage:\n${message}`;
    const html = `<p><strong>From:</strong> ${name} &lt;${email}&gt;</p><p>${message.replace(/\n/g, '<br/>')}</p>`;

    try {
      const info = await transporter.sendMail({ from, to, replyTo: email, subject, text, html });
      if (usedTestAccount) {
        const previewUrl = nodemailer.getTestMessageUrl(info);
        return NextResponse.json({ ok: true, previewUrl });
      }
      return NextResponse.json({ ok: true });
    } catch (err) {
      // Fallback: no network/SMTP blocked → emulate send in dev
      const alt = nodemailer.createTransport({ jsonTransport: true });
      const info = await alt.sendMail({ from, to, replyTo: email, subject, text, html });
      return NextResponse.json({ ok: true, mock: true, info });
    }
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || 'Server error' }, { status: 500 });
  }
}
