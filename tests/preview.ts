import { writeFileSync } from "node:fs";
import { letterhead } from "../lib/letterhead";
import { customerReply, signature } from "../lib/customer-reply";

const { html } = letterhead({
  source: "widget", name: "Sample Customer", email: "customer@example.com",
  message: "I’d like to learn more about BOOKKEEPER and your financial management solutions.",
}, "./public", new Date("2026-12-28T05:00:00Z"), "sample-0001");
writeFileSync("email-preview.html", html);

const sample = customerReply("Sample Customer", [
  "Thank you for contacting Gargantua Software Solutions.",
  "We appreciate your interest in BOOKKEEPER and our financial technology solutions.",
  "Our team would be happy to discuss your requirements and help you find the right solution.",
].join("\n\n"));
const template = customerReply("[Customer Name]", "[Write your personalized response here]");
writeFileSync("customer-reply-preview.html", sample.html);
writeFileSync("customer-reply-template.html", template.html);
writeFileSync("customer-reply-template.txt", template.text);
writeFileSync("gmail-signature.html", signature());
