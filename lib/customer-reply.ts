import { escape } from "./letterhead";

const brand = "Gargantua Software Solutions";
const team = "Gargantua Client Relations Team";
const motto = "Engineering the Future of Finance.";
const heading = "Thank you for reaching out.";

function documentHtml(title: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title></head><body style="background:#06070a;margin:0">${body}</body></html>`;
}

// Offline authoring only. No recipient, delivery credentials or send operation.
export function customerReply(name: string, message: string, includeHeading = true) {
  const greeting = "Dear " + name.trim() + ",";
  const lines = message.trim().replace(/\r\n?/g, "\n");
  const text = [includeHeading ? heading : "", greeting, lines,
    "Kind regards,\n" + team + "\n" + brand, motto].filter(Boolean).join("\n\n");
  const paragraphs = lines.split(/\n{2,}/).map(p =>
    `<p style="margin:0 0 20px">${escape(p).replaceAll("\n", "<br>")}</p>`).join("");
  const html = documentHtml(brand + " | Customer reply", `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#06070a"><tr>
<td align="center" style="padding:24px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0e0f12"
style="max-width:640px;table-layout:fixed;color:#f4f5f7;font-family:Arial,Helvetica,sans-serif">
<tr><td align="center" bgcolor="#030405" background="./public/brand/inquiry.jpg"
style="background-image:url('./public/brand/inquiry.jpg');background-size:cover;background-position:center;border-bottom:2px solid #c4c6ca;padding:42px 4% 30px;color:white">
<img width="407" src="./public/brand/gargantua-logo-horizontal.png" alt="GARGANTUA"
style="display:block;max-width:407px;width:72%;height:auto;font-size:22px;color:white">
<div style="margin-top:11px;letter-spacing:3px;font-size:11px">SOFTWARE SOLUTIONS</div>
<div style="margin-top:21px;font-size:14px;letter-spacing:1.8px">${motto}</div>
</td></tr>
<tr><td bgcolor="#0e0f12" style="padding:34px 6% 40px;font-size:19px;line-height:1.5;color:#f3f4f6;overflow-wrap:anywhere;word-break:break-word">
${includeHeading ? `<h1 style="margin:0 0 30px;font-size:34px;line-height:1.15;letter-spacing:-1px">${heading}</h1>` : ""}
<p style="margin:0 0 24px">${escape(greeting)}</p>
${paragraphs}
<p style="margin:38px 0 10px">Kind regards,</p>
<strong style="font-size:21px">${team}</strong><br>${brand}
<div style="margin-top:48px;border-top:1px solid #abafb7;padding-top:22px;text-align:center;font-size:16px;letter-spacing:2px">${motto}</div>
</td></tr></table></td></tr></table>`);
  return { html, text };
}

export function signature() {
  return documentHtml(brand + " | Signature", `<table role="presentation" cellspacing="0" cellpadding="0" bgcolor="#111216"
style="border-top:2px solid #c5c8cc;color:#f5f6f7;font:14px/1.5 Arial,Helvetica,sans-serif">
<tr><td style="padding:14px 20px"><strong>${team}</strong><br>${brand}<br>
<span style="color:#d4d7de;font-size:12px">${motto}</span></td></tr></table>`);
}
