export const sources = { widget: "Let's Talk Widget", page: "Contact Us Page" };
export type Source = keyof typeof sources;
export const limits = { name: 100, email: 254, message: 4000, company: 120 };
export type Field = keyof typeof limits;
export type FieldErrors = Partial<Record<Field, string>>;
export const success = "Thank you for reaching out. Your message has been received. Our team will get back to you soon.";

export function validate(values: Record<Field, string>) {
  const errors: FieldErrors = {};
  const { name, email, message } = values;
  if (name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errors.email = "Enter a valid email address.";
  if (message.trim().length < 10) errors.message = "Please enter at least 10 characters.";
  for (const field of Object.keys(limits) as Field[]) {
    const value = values[field];
    if (value.length > limits[field]) errors[field] = `Use at most ${limits[field]} characters.`;
    const line = field === "message" ? value.replace(/[\r\n\t]/g, "") : value;
    if (/[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(line))
      errors[field] = "Remove unsupported control characters.";
  }
  return errors;
}
