import { customerReply, signature } from "../lib/customer-reply";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { submit } from "../lib/contact-server";
import { budgets, projectTypes } from "../lib/content";
import { sources } from "../lib/inquiry";

const env = {
  VERCEL: "1", VERCEL_ENV: "production", CONTACT_MODE: "live", CONTACT_ORIGIN: "https://site.example",
  EMAIL_FROM: "sender@example.com", CONTACT_EMAIL_TO: "owner@example.com", EMAIL_API_KEY: "mock",
  TURNSTILE_SECRET_KEY: "mock", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "mock",
  UPSTASH_REDIS_REST_URL: "https://mock.upstash.io", UPSTASH_REDIS_REST_TOKEN: "mock",
  CONTACT_HASH_SECRET: randomUUID(),
};
const widget = { name: "Sample Customer", email: "visitor@example.com", website: "", source: "widget",
  message: "Please advise.\n<script>alert(1)</script> & <img>", token: "valid" };
const page = { ...widget, source: "page", company: "A & B", projectType: projectTypes[0], budget: budgets[0] };
const headers = { origin: env.CONTACT_ORIGIN, host: "site.example", "content-type": "application/json",
  "x-vercel-forwarded-for": "192.0.2.1" };

// Simulate service contracts, with synchronous atomic state changes and no network.
function fixture(source = "widget") {
  const diagnostics: { stage: string; settings?: string[] }[] = [];
  const db = new Map<string, string>();
  const outgoing: { body: string; key: string | null }[] = [];
  const behavior = { action: "contact_" + source, hostname: headers.host, status: 200, offline: false };
  const transport: typeof fetch = async (url, options) => {
    const body = String(options?.body);
    const data = JSON.parse(body);
    if (url === env.UPSTASH_REDIS_REST_URL) {
      if (behavior.offline) throw Error();
      const [op, arg, value, key, other, stamp] = data;
      let result: string | number | null = "OK";
      if (op === "SET") {
        if (data.includes("NX") && db.has(arg)) result = null;
        else db.set(arg, value);
      } else if (op === "EVAL" && value === 1) {
        result = Number(db.get(key) ?? 0) + 1;
        db.set(key, String(result));
      } else if (op === "EVAL" && value === 2) {
        if (db.get(key) === "accepted") result = "accepted";
        else if (db.has(other)) result = "busy";
        else {
          db.set(other, "busy");
          result = db.get(key) ?? stamp;
          db.set(key, String(result));
        }
      } else throw Error();
      return Response.json({ result });
    }
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify")
      return Response.json({ success: data.response.startsWith("valid"), ...behavior });
    if (url !== "https://api.resend.com/emails") throw Error();
    outgoing.push({ body, key: new Headers(options?.headers).get("Idempotency-Key") });
    if (!behavior.status) throw new DOMException("timeout", "TimeoutError");
    return Response.json({ id: randomUUID() }, { status: behavior.status });
  };
  const send = (input: unknown = widget, options: RequestInit = {}, config: Record<string, string> = env) =>
    submit(new Request(env.CONTACT_ORIGIN + "/api/contact/", {
      method: "POST", headers, body: JSON.stringify(input), ...options,
    }), config, transport, event => diagnostics.push(event));
  return { send, behavior, outgoing, db, diagnostics };
}

for (const source of ["widget", "page"] as const) {
  test(source + " branded mail, source, escaped input, private envelope", async () => {
    const { send, outgoing, db } = fixture(source);
    const result = await send(source === "page" ? page : widget);
    assert.deepEqual(await result.json(), { accepted: true });
    const mail = JSON.parse(outgoing[0].body);
    assert.deepEqual(mail.to, [env.CONTACT_EMAIL_TO]);
    assert.equal(mail.reply_to, widget.email);
    assert.equal(mail.from, "Gargantua Software Solutions <" + env.EMAIL_FROM + ">");
    assert.equal(mail.subject, "[GARGANTUA INQUIRY] Sample Customer - " + sources[source]);
    assert.match(mail.html, /gargantua-logo-horizontal.png/);
    assert.match(mail.html, /<br>&lt;script&gt;/);
    assert.doesNotMatch(mail.html, /<script>|<img>/);
    assert.ok(mail.text.includes(widget.message));
    assert.match(mail.text, /Asia\/Colombo/);
    if (source === "page") assert.ok(mail.html.includes("A &amp; B"));
    assert.ok(!JSON.stringify([...db]).includes(widget.email));
  });
}

test("bounded schema, required values, header controls, honeypot and envelope", async () => {
  const { send, outgoing } = fixture();
  for (const diff of [{ name: "" }, { email: "bad" }, { email: "a@b.c" }, { message: "" },
    { name: "Joe\r\nBcc: injected" }, { email: "user@example.com\n" }, { source: "unknown" },
    { website: "spam" }, { to: "other@example.com" }, { from: "other@example.com" },
    { html: "custom" }, { token: undefined }, { message: "a".repeat(4001) }, { ...page, budget: "unknown" }])
    assert.ok([400, 422].includes((await send({ ...widget, ...diff })).status));
  assert.equal((await send({})).status, 400);
  assert.equal((await send({}, { body: "bad" })).status, 400);
  assert.equal((await send({}, { body: "a".repeat(24577) })).status, 413);
  assert.equal(outgoing.length, 0);
});

test("request and deployment restrictions", async () => {
  const { send } = fixture();
  assert.equal((await send({}, { method: "GET", body: null })).status, 405);
  assert.equal((await send(widget, { headers: { ...headers, origin: "https://other.example" } })).status, 403);
  assert.equal((await send(widget, { headers: { ...headers, "content-type": "text/plain" } })).status, 415);
  assert.equal((await send(widget, { headers: { ...headers, "x-vercel-forwarded-for": "" } })).status, 503);
  for (const diff of [{ VERCEL_ENV: "preview" }, { CONTACT_MODE: "mock" }, { EMAIL_API_KEY: "" },
    { CONTACT_EMAIL_TO: "" }, { TURNSTILE_SECRET_KEY: "" }, { UPSTASH_REDIS_REST_TOKEN: "" }])
    assert.equal((await send(widget, {}, { ...env, ...diff })).status, 503);
});

test("invalid, expired, missing, reused and mismatched proofs", async () => {
  const { send, behavior, outgoing } = fixture();
  for (const token of ["invalid", "expired", ""]) assert.equal((await send({ ...widget, token })).status, 403);
  behavior.action = "contact_page";
  assert.equal((await send()).status, 403);
  behavior.action = "contact_widget";
  behavior.hostname = "other.example";
  assert.equal((await send()).status, 403);
  behavior.hostname = headers.host;
  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 403);
  assert.equal(outgoing.length, 1);
});

test("concurrent reservations and accepted retry", async () => {
  const { send, outgoing } = fixture();
  const pair = await Promise.all([send(), send({ ...widget, token: "valid2" })]);
  assert.deepEqual(pair.map(r => r.status).sort(), [200, 409]);
  assert.equal((await send({ ...widget, token: "valid3" })).status, 200);
  assert.equal(outgoing.length, 1);
});

test("rate limits, global quotas, unavailable store", async () => {
  const { send, db, outgoing, behavior } = fixture();
  for (let i = 0; i < 8; i++) await send({ ...widget, token: "invalid" });
  assert.equal((await send()).status, 429);
  db.clear();
  db.set("inquiry:daily", "80");
  assert.equal((await send()).status, 429);
  db.clear();
  db.set("inquiry:burst", "60");
  assert.equal((await send()).status, 429);
  behavior.offline = true;
  assert.equal((await send()).status, 503);
  assert.equal(outgoing.length, 0);
});

test("timeouts, rejection, quota and stable manual retry", async () => {
  for (const status of [0, 400, 429, 500]) {
    const { send, outgoing, db, behavior } = fixture();
    behavior.status = status;
    const result = await send();
    assert.equal(result.status, status === 0 ? 503 : status === 429 ? 429 : 502);
    assert.deepEqual(await result.json(), {});
    for (const key of db.keys()) if (key.endsWith(":lock")) db.delete(key);
    behavior.status = 200;
    assert.equal((await send({ ...widget, token: "valid2" })).status, 200);
    assert.ok(outgoing[0].key);
    assert.deepEqual(outgoing[1], outgoing[0]);
  }
});

test("Preview needs explicit opt-in, a trusted deployment host and own configuration", async () => {
  const { send, outgoing } = fixture();
  const preview = { ...env, CONTACT_ORIGIN: "", VERCEL_ENV: "preview", VERCEL_URL: headers.host,
    CONTACT_MODE: "preview-live", EMAIL_API_KEY: "", RESEND_API_KEY: "mock" };
  assert.equal((await send(widget, {}, { ...preview, VERCEL_URL: "other.example" })).status, 403);
  assert.equal((await send(widget, {}, { ...preview, RESEND_API_KEY: "" })).status, 503);
  assert.equal((await send(widget, {}, { ...preview, VERCEL_ENV: "production" })).status, 503);
  assert.equal((await send(widget, {}, preview)).status, 200);
  const mail = JSON.parse(outgoing[0].body);
  assert.match(mail.html, /cid:gargantua-logo-horizontal.png/);
  assert.ok(!mail.html.includes(headers.host));
  assert.deepEqual(mail.attachments.map((a: {content_id: string}) => a.content_id),
    ["inquiry.jpg", "gargantua-logo-horizontal.png"]);
  assert.equal(outgoing.length, 1);
});

test("manual customer reply has no relay, internal metadata or active content", async () => {
  const { send, outgoing } = fixture();
  for (const props of [{ source: "reply" }, { reply_to: widget.email }, { recipient: widget.email },
    { cc: widget.email }, { bcc: widget.email }, { attachments: [] }])
    assert.equal((await send({ ...widget, ...props })).status, 400);
  assert.equal(outgoing.length, 0);
  const reply = customerReply("<script>", "One\nTwo\n\n<img src=x> & more", false);
  assert.match(reply.html, /Dear &lt;script&gt;,/);
  assert.match(reply.html, /One<br>Two/);
  assert.match(reply.text, /One\nTwo/);
  assert.match(reply.html, /gargantua-logo-horizontal.png/);
  assert.doesNotMatch(reply.html + signature(), /<script>|<img src=x>|Reference:|@|CONTACT_|Thank you for reaching out/);
  assert.match(customerReply("Customer", "Welcome").html, /Thank you for reaching out/);
});

test("Preview fails before network I/O on missing settings and records names only", async () => {
  const { send, diagnostics, outgoing, db } = fixture();
  const incomplete = { VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: headers.host,
    CONTACT_MODE: "preview-live", CONTACT_EMAIL_TO: env.CONTACT_EMAIL_TO, CONTACT_HASH_SECRET: env.CONTACT_HASH_SECRET };
  const result = await send(widget, {}, incomplete);
  assert.equal(result.status, 503);
  assert.deepEqual(await result.json(), {});
  assert.equal(db.size, 0);
  assert.equal(outgoing.length, 0);
  assert.deepEqual(diagnostics, [{ stage: "configuration", settings: [
    "EMAIL_FROM", "RESEND_API_KEY", "TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
  ] }]);
});

test("diagnostics distinguish store failures and provider timeouts without exposing details", async () => {
  const { send, diagnostics, behavior } = fixture();
  behavior.offline = true;
  assert.equal((await send()).status, 503);
  behavior.offline = false;
  behavior.status = 0;
  assert.equal((await send()).status, 503);
  assert.equal(JSON.stringify(diagnostics), JSON.stringify([{ stage: "upstash" }, { stage: "resend" }]));
});

test("email environment config trims safe whitespace while rejecting malformed addresses", async () => {
  for (const [from, to] of [
    ["sender@example.com", "owner@example.com"],
    ["  sender@example.com  ", "  owner@example.com  "],
    ["sender@example.com\r\n", "owner@example.com\n"],
  ]) {
    const { send, outgoing } = fixture();
    const res = await send(widget, {}, { ...env, EMAIL_FROM: from, CONTACT_EMAIL_TO: to });
    assert.equal(res.status, 200);
    const mail = JSON.parse(outgoing[0].body);
    assert.equal(mail.from, "Gargantua Software Solutions <sender@example.com>");
    assert.deepEqual(mail.to, ["owner@example.com"]);
  }

  for (const bad of [
    "",
    "   ",
    "not-an-email",
    "owner@invalid",
    "Gargantua <owner@example.com>",
    "<owner@example.com>",
    "\"owner@example.com\"",
    "mailto:owner@example.com",
  ]) {
    const f1 = fixture();
    assert.equal((await f1.send(widget, {}, { ...env, CONTACT_EMAIL_TO: bad })).status, 503);
    assert.deepEqual(f1.diagnostics, [{ stage: "configuration", settings: ["CONTACT_EMAIL_TO"] }]);
    assert.equal(f1.outgoing.length, 0);

    const f2 = fixture();
    assert.equal((await f2.send(widget, {}, { ...env, EMAIL_FROM: bad })).status, 503);
    assert.deepEqual(f2.diagnostics, [{ stage: "configuration", settings: ["EMAIL_FROM"] }]);
    assert.equal(f2.outgoing.length, 0);
  }

  const missingEnv: Record<string, string | undefined> = { ...env };
  delete missingEnv.CONTACT_EMAIL_TO;
  const f3 = fixture();
  assert.equal((await submit(new Request(env.CONTACT_ORIGIN + "/api/contact/", {
    method: "POST", headers, body: JSON.stringify(widget),
  }), missingEnv, fetch, event => f3.diagnostics.push(event))).status, 503);
  assert.deepEqual(f3.diagnostics, [{ stage: "configuration", settings: ["CONTACT_EMAIL_TO"] }]);
});
