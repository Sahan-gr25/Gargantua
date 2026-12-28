import { sources, type Source } from "./inquiry";

export type Inquiry = {
  name: string; email: string; message: string; source: Source;
  company?: string; projectType?: string; budget?: string;
};

export function escape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function letterhead(data: Inquiry, origin: string, received: Date, reference: string) {
  const source = sources[data.source];
  const asset = (file: string) => origin === "cid:" ? "cid:" + file : origin + "/brand/" + file;
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo", dateStyle: "long", timeStyle: "short", hour12: true,
  }).format(received) + " (Asia/Colombo)";
  const rows = [
    ["Name", data.name], ["Email", data.email], ["Source", source], ["Received", date],
    ["Company", data.company], ["Service", data.projectType], ["Budget", data.budget],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const intro = "A visitor has contacted Gargantua through the website.";
  const reply = "Reply to this email to respond to the customer.";
  const brand = "Gargantua Software Solutions";
  const motto = "Engineering the Future of Finance.";
  const heading = "New Website Inquiry";
  const text = [brand, motto, "", heading, intro, "", ...rows.map(([k,v]) => k + ": " + v),
    "", "Message", data.message, "", reply, "Reference: " + reference, brand].join("\n");
  const cell = "padding:11px 0;border-bottom:1px solid #484a50;vertical-align:top;color:#eee";
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading}</title></head><body style="margin:0;background:#050609">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#050609"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#101114" style="max-width:640px;table-layout:fixed;font:16px/1.55 Arial,Helvetica,sans-serif;color:#f4f5f7">
<tr><td bgcolor="#030304" background="${asset("inquiry.jpg")}" style="background-image:url('${asset("inquiry.jpg")}');background-size:cover;background-position:center;padding:42px 6%;border-bottom:2px solid #aeb1b8;color:white">
<img src="${asset("gargantua-logo-horizontal.png")}" width="350" alt="GARGANTUA" style="display:block;width:65%;max-width:350px;height:auto;color:#fff;font-size:22px">
<div style="font-size:11px;letter-spacing:3px;margin-top:9px">SOFTWARE SOLUTIONS</div>
<div style="margin-top:19px;letter-spacing:1px;font-size:14px">${motto}</div></td></tr>
<tr><td style="padding:30px 6%;color:#f4f5f7;overflow-wrap:anywhere;word-break:break-word">
<h1 style="font-size:32px;line-height:1.15;letter-spacing:-1px;margin:0 0 10px">${heading}</h1>
${intro}
<table width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0;table-layout:fixed;font:15px/1.5 Arial,sans-serif">
${rows.map(([k,v]) => `<tr><th scope="row" width="30%" align="left" style="${cell}">${k}</th><td style="${cell};word-break:break-word;overflow-wrap:anywhere">${escape(v)}</td></tr>`).join("")}
</table>
<h2 style="font-size:23px;margin:24px 0 10px">Message</h2>
<div style="border:1px solid #53555b;background:#1a1c20;color:#fff;padding:16px;border-radius:8px;white-space:pre-wrap;word-break:break-word">${escape(data.message).replace(/\r\n?|\n/g, "<br>")}</div>
<p style="font-size:14px;color:#dbdde2;margin:24px 0 4px">${reply}</p>
<div style="font-size:12px;color:#bec2cb">Reference: ${reference}</div>
<div style="border-top:1px solid #aeb1b8;margin-top:28px;padding-top:20px;text-align:center;letter-spacing:1px">${brand}</div>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: `[GARGANTUA INQUIRY] ${data.name} - ${source}`, text, html };
}
