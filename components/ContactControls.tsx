import type { useContactForm } from "./useContactForm";
import Icon from "./Icons";

type State = ReturnType<typeof useContactForm>;

export function ContactControls({ form, button, note }: { form: State; button: string; note: string }) {
  if (process.env.NEXT_PUBLIC_BASE_PATH) return <p className={note}>Online submissions are unavailable on this static copy. Please use our published contact details.</p>;
  return (
    <>
      <div hidden>
        <input name="website" autoComplete="off" tabIndex={-1} aria-label="Leave blank" />
      </div>
      <div ref={form.challenge} className="contact-challenge" />
      {form.failure && <p className="field-error" role="alert" tabIndex={-1} ref={form.status}>{form.failure}</p>}
      <button type="submit" className={button} disabled={!!form.pending} aria-live="polite">
        {form.pending || "Send message"}
        {form.pending ? <span className="contact-spinner" aria-hidden="true" /> : <Icon name="arrowRight" size={18} />}
      </button>
      <p className={note}>We use your details to reply. Resend handles email, Cloudflare checks for bots, and Upstash limits abuse.</p>
    </>
  );
}

export function Confirmation({ form }: { form: State }) {
  return (
    <div className="form-success" role="status">
      <p tabIndex={-1} ref={form.status}>{form.confirmation}</p>
      <button type="button" className="btn btn-ghost" onClick={form.reset}>Send another message</button>
    </div>
  );
}
