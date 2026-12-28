import { readFile } from "node:fs/promises";
import path from "node:path";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import { budgets, projectTypes } from "./content";
import { limits, validate } from "./inquiry";
import { letterhead } from "./letterhead";

const common = {
  name: z.string().max(limits.name), email: z.string().max(limits.email),
  message: z.string().max(limits.message), website: z.literal(""),
  token: z.string().max(2048),
};
const schema = z.discriminatedUnion("source", [
  z.strictObject({ ...common, source: z.literal("widget") }),
  z.strictObject({ ...common, source: z.literal("page"), company: z.string().max(limits.company),
    projectType: z.enum(projectTypes), budget: z.enum(budgets) }),
]);
const secret = z.string().trim().min(1);
const emailAddress = z.string().trim().pipe(z.email());
const config = z.object({
  EMAIL_FROM: emailAddress, CONTACT_EMAIL_TO: emailAddress, EMAIL_API_KEY: secret,
  TURNSTILE_SECRET_KEY: secret, NEXT_PUBLIC_TURNSTILE_SITE_KEY: secret,
  UPSTASH_REDIS_REST_URL: z.string().regex(/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/),
  UPSTASH_REDIS_REST_TOKEN: secret, CONTACT_HASH_SECRET: secret.min(32),
});

function response(status: number, result: Record<string, unknown> = {}) {
  return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

async function read(request: Request) {
  const max = 24576;
  if (Number(request.headers.get("content-length")) > max) return response(413);
  const reader = request.body?.getReader();
  if (!reader) return response(400);
  const buffer = new Uint8Array(max);
  let size = 0;
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => {});
  }, 5000);
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (expired) return response(408);
      if (done) break;
      if (size + value.length > max) return response(413);
      buffer.set(value, size);
      size += value.length;
    }
    return schema.parse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, size))));
  } catch {
    return response(400);
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
  }
}

// Atomic counters with a fixed TTL, including when several instances race.
const count = `local n=redis.call('INCR',KEYS[1])
if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end
return n`;

// Keep the original timestamp for byte-identical retries. No customer data in Redis.
const reserve = `local stamp=redis.call('GET',KEYS[1])
if stamp=='accepted' then return 'accepted' end
if not redis.call('SET',KEYS[2],'busy','EX',20,'NX') then return 'busy' end
if not stamp then
  stamp=ARGV[1]
  redis.call('SET',KEYS[1],stamp,'EX',86400)
end
return stamp`;

type Stage = "origin" | "configuration" | "client-ip" | "upstash" | "turnstile" | "template" | "resend";
type Diagnostic = { stage: Stage; settings?: string[]; upstreamStatus?: number };

export async function submit(
  request: Request,
  env: Record<string, string | undefined>,
  transport: typeof fetch,
  report: (event: Diagnostic) => void = () => {},
) {
  // Emit only controlled identifiers. Never log provider bodies, submitted data or exceptions.
  let stage: Stage = "origin";
  function unavailable(status = 503, upstreamStatus?: number) {
    report({ stage, upstreamStatus });
    return response(status);
  }
  try {
    if (request.method !== "POST") return response(405);
    const preview = env.VERCEL === "1" && env.VERCEL_ENV === "preview";
    // Never derive a trusted origin from user-controlled request headers.
    const origin = env.CONTACT_ORIGIN || (preview && env.VERCEL_URL ? "https://" + env.VERCEL_URL : "");
    if (!origin || new URL(origin).origin !== origin) return unavailable();
    const url = new URL(origin);
    if (request.headers.get("origin") !== origin || request.headers.get("host") !== url.host ||
      ![null, "same-origin"].includes(request.headers.get("sec-fetch-site"))) return response(403);
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type") ?? "") ||
        request.headers.has("content-encoding")) return response(415);

    const mock = !env.VERCEL && env.NODE_ENV === "development" && env.CONTACT_MODE === "mock"
      && ["localhost", "127.0.0.1"].includes(url.hostname);
    const ip = request.headers.get("x-vercel-forwarded-for") ?? "";
    const parsed = config.safeParse({ ...env, EMAIL_API_KEY: env.RESEND_API_KEY || env.EMAIL_API_KEY });
    const live = (env.VERCEL === "1" && env.VERCEL_ENV === "production" && env.CONTACT_MODE === "live")
      || (preview && env.CONTACT_MODE === "preview-live");
    if (!mock) {
      const settings = parsed.success ? [] : parsed.error.issues.map(({ path }) =>
        path[0] === "EMAIL_API_KEY" ? "RESEND_API_KEY" : String(path[0]));
      if (!live) settings.push("CONTACT_MODE");
      if (url.protocol !== "https:") settings.push("CONTACT_ORIGIN");
      if (settings.length) {
        report({ stage: "configuration", settings });
        return response(503);
      }
      if (!isIP(ip)) {
        report({ stage: "client-ip" });
        return response(503);
      }
    }

    const input = await read(request);
    if (input instanceof Response) return input;
    const errors = validate({ company: "", ...input });
    if (!z.email().safeParse(input.email.trim()).success) errors.email = "Enter a valid email address.";
    if (Object.keys(errors).length) return response(422, { errors });
    const data = {
      source: input.source, name: input.name.trim().normalize(), email: input.email.trim(),
      message: input.message.trim().replace(/\r\n?/g, "\n"),
      ...(input.source === "page" ? { company: input.company.trim(), projectType: input.projectType, budget: input.budget } : {}),
    };
    if (mock) {
      letterhead(data, origin, new Date(), "preview");
      return response(200, { preview: true });
    }
    if (!parsed.success) return response(503);
    if (!input.token.trim()) return response(403);
    const settings = parsed.data;
    const hash = (value: string) => createHmac("sha256", settings.CONTACT_HASH_SECRET)
      .update(env.VERCEL_ENV + ":" + value).digest("hex");
    const deadline = AbortSignal.timeout(18000);
    function post(endpoint: string, body: unknown, headers: Record<string, string>, timeout: number) {
      return transport(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body), cache: "no-store", redirect: "error",
        signal: AbortSignal.any([deadline, AbortSignal.timeout(timeout)]),
      });
    }
    async function redis(...args: (string | number)[]) {
      stage = "upstash";
      const r = await post(settings.UPSTASH_REDIS_REST_URL, args,
        { Authorization: "Bearer " + settings.UPSTASH_REDIS_REST_TOKEN }, 2500);
      if (!r.ok) throw Error();
      const json = await r.json();
      if (json.error || !("result" in json)) throw Error();
      return json.result;
    }
    async function over(key: string, seconds: number, limit: number) {
      const n = await redis("EVAL", count, 1, "inquiry:" + key, seconds);
      if (!Number.isSafeInteger(n) || n < 1) throw Error();
      return n > limit;
    }
    if (await over("attempt:" + hash(ip), 600, 8) || await over("burst", 60, 60)) return response(429);
    stage = "turnstile";
    const check = await post("https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { secret: settings.TURNSTILE_SECRET_KEY, response: input.token, remoteip: ip }, {}, 4000);
    if (!check.ok) return unavailable(503, check.status);
    const proof = await check.json();
    if (proof.success !== true || proof.hostname !== url.hostname || proof.action !== "contact_" + data.source)
      return response(403);
    if (await redis("SET", "inquiry:token:" + hash(input.token), "1", "EX", 360, "NX") !== "OK")
      return response(403);

    const key = hash(JSON.stringify(data));
    const record = "inquiry:message:" + key;
    const state = await redis("EVAL", reserve, 2, record, record + ":lock", Date.now().toString());
    if (state === "accepted") return response(200, { accepted: true });
    if (state === "busy") return response(409);
    if (typeof state !== "string" || !/^\d{13}$/.test(state)) return unavailable();
    if (await over("send:" + hash(ip), 3600, 4) || await over("daily", 86400, 80)) return response(429);
    const reference = key.slice(0, 16);
    // Protected Preview assets are inaccessible to mail clients. Only these two
    // packaged images can be embedded. No visitor-provided paths or uploads.
    stage = "template";
    const mail = letterhead(data, preview ? "cid:" : origin, new Date(Number(state)), reference);
    const inline = preview ? { attachments: [
      { filename: "inquiry.jpg", content_id: "inquiry.jpg",
        content: (await readFile(path.join(process.cwd(), "public/brand/inquiry.jpg"))).toString("base64") },
      { filename: "gargantua-logo-horizontal.png", content_id: "gargantua-logo-horizontal.png",
        content: (await readFile(path.join(process.cwd(), "public/brand/gargantua-logo-horizontal.png"))).toString("base64") },
    ] } : {};
    stage = "resend";
    const sent = await post("https://api.resend.com/emails", {
      from: "Gargantua Software Solutions <" + settings.EMAIL_FROM + ">", to: [settings.CONTACT_EMAIL_TO], reply_to: data.email, ...mail, ...inline,
    }, { Authorization: "Bearer " + settings.EMAIL_API_KEY, "Idempotency-Key": key + "-" + state }, 6500);
    if (!sent.ok) return unavailable(sent.status === 429 ? 429 : 502, sent.status);
    if (!z.uuid().safeParse((await sent.json()).id).success) return unavailable(502);
    await redis("SET", record, "accepted", "EX", 86400);
    return response(200, { accepted: true });
  } catch {
    return unavailable();
  }
}
