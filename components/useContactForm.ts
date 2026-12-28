"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { limits, success, validate, type Field, type FieldErrors, type Source } from "@/lib/inquiry";

type Turnstile = {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
declare global { interface Window { turnstile?: Turnstile } }

let loading: Promise<void> | undefined;
function loadWidget() {
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(fail, 10000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(Error());
    }
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

async function verify(element: HTMLElement, source: Source) {
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!sitekey) return ""; // Only a local mock accepts an empty token.
  await loadWidget();
  const api = window.turnstile!;
  let id: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = setTimeout(reject, 120000);
      id = api.render(element, {
        sitekey, action: "contact_" + source, theme: "dark", appearance: "interaction-only",
        size: element.clientWidth < 300 ? "compact" : "normal", retry: "never",
        callback: resolve, "error-callback": reject, "expired-callback": reject,
        "timeout-callback": reject, "response-field": false,
        "before-interactive-callback": () => element.scrollIntoView({ block: "nearest" }),
      });
    });
  } finally {
    clearTimeout(timer);
    if (id !== undefined) api.remove(id);
  }
}

export function useContactForm(source: Source) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const busy = useRef(false);
  const challenge = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const prefix = source === "widget" ? "quick-" : "";

  useEffect(() => {
    if (confirmation || failure) status.current?.focus();
  }, [confirmation, failure]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (process.env.NEXT_PUBLIC_BASE_PATH || busy.current || confirmation) return;
    setFailure("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const showErrors = (next: FieldErrors) => {
      setErrors(next);
      const first = Object.keys(next)[0];
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return Boolean(first);
    };
    if (showErrors(validate({ name: values.name, email: values.email, message: values.message, company: values.company ?? "" }))) return;
    busy.current = true;
    setPending("Verifying…");
    try {
      const token = await verify(challenge.current!, source);
      setPending("Sending…");
      const res = await fetch("/api/contact/", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, source, token }), signal: AbortSignal.timeout(26000),
        redirect: "error",
      });
      const result = await res.json();
      if (res.ok && result.accepted === true) setConfirmation(success);
      else if (res.ok && result.preview === true) setConfirmation("Local preview only. The form passed validation. No email was sent.");
      else if (res.status === 422 && result.errors) showErrors(result.errors);
      else if (res.status === 429) setFailure("Too many attempts. Please try again later.");
      else if (res.status === 403) setFailure("Verification failed. Please try again.");
      else if (res.status === 503) setFailure("Contact is temporarily unavailable. Your details are still here. Please try again later.");
      else if (res.status === 409) setFailure("This message is being processed. Please wait 20 seconds before retrying.");
      else throw Error();
    } catch {
      setFailure("We couldn’t confirm your submission. Please wait 20 seconds and try again.");
    } finally {
      setPending("");
      busy.current = false;
    }
  };

  const clearError = (field: Field) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };
  const fieldProps = (field: Field) => ({
    maxLength: limits[field],
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${prefix}${field}-error` : undefined,
  });
  return { errors, handleSubmit, clearError, fieldProps, pending, failure, confirmation,
    reset: () => setConfirmation(""), challenge, status };
}
