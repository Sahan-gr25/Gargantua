# Gargantua customer replies

## Choose an identity

Resend sends the internal inquiry notification. Its authenticated From is the verified EMAIL_FROM mailbox with the display name Gargantua Software Solutions. Its Reply-To is the validated visitor email. The private CONTACT_EMAIL_TO receives the notification. Replying in Gmail uses Gmail's selected sender identity. **Replying from personal Gmail may reveal the personal address**, including through headers, quotations or an “on behalf of” label. Changing a display name cannot conceal an address.

For the most reliable company identity use the official mailbox directly once authorized. Alternatively, in desktop Gmail open Settings → See all settings → Accounts and Import → Send mail as → Add another email address. Enter Gargantua Software Solutions and the authorized address. Follow the mailbox provider's authenticated SMTP and TLS instructions, verify ownership using the confirmation email, then choose that identity per reply. Keep personal defaults unchanged. Check From, Reply-To and full headers in a separate controlled mailbox. Configure SPF, DKIM and DMARC for both the mailbox provider and Resend with your DNS owner. See [Google's Send mail as guide](https://support.google.com/mail/answer/22370).

## Save a template once

1. Run `npm run preview:email` to regenerate the HTML and text files from the templates and synthetic sample. This replaces those generated files. Keep personalized drafts in Gmail, outside the repository. Open [incoming](email-preview.html) and [sample reply](customer-reply-preview.html) to compare designs.
2. In Gmail on a computer, open Settings → See all settings → Advanced → Templates → Enable → Save Changes. See [Google's template instructions](https://support.google.com/mail/answer/14864208).
3. Open [customer-reply-template.html](customer-reply-template.html) locally in a browser. Select the rendered page and copy it. In Gmail create an empty rich-text draft with no recipient, switch off Plain text mode, remove any duplicated automatic signature and paste normally. Do not paste HTML source.
4. Gmail can remove backgrounds and local file links. Replace the logo in the draft using Insert photo → Upload → Inline with [the official horizontal PNG](public/brand/gargantua-logo-horizontal.png). Preserve its proportions. Check contrast since the wordmark is white on transparent pixels. Never paste private deployment links, access tokens or local file paths into an email. If formatting or contrast deteriorates use the [plain-text version](customer-reply-template.txt) and the [compact signature](gmail-signature.html). The signature uses selectable text without remote images. Paste it manually or save it as a separate template. No account default changes are needed.
5. In the compose window choose More options → Templates → Save draft as template → Save as new template. Name it Gargantua customer reply. Reinsert into a fresh draft and check the saved result. Save a second version without the heading if useful for follow-ups. Test only with a separate authorized mailbox. Desktop Gmail manages templates. On mobile use the plain-text fallback if templates are unavailable.

## Reply to each inquiry

1. Open the relevant inquiry under Gargantua / Website Inquiries. The customer address is supplied by a visitor and has not been verified for ownership. Review the message before replying.
2. Click **Reply** in the existing thread. Avoid Reply all and Forward.
3. Expand the recipient line. Confirm To matches the original customer email, with no extra recipients. Leave the original subject and normal Re prefix alone. Gmail controls threading.
4. Check From and select the verified company identity if available. Stop if you do not want the selected address disclosed.
5. Remove unnecessary quoted internal details, including collapsed text behind the ellipsis. Insert the saved template through More options → Templates. Native Reply does not apply it automatically.
6. Replace [Customer Name] with the verified greeting. Remove the optional thank-you heading for follow-ups.
7. Replace the entire message placeholder with your specific answer. For example, ask which BOOKKEEPER workflow needs support, clarify a finance integration requirement, give a support next step or propose a partnership discussion. Avoid confidential documents and credentials.
8. Review To, From, signature, subject, formatting, all placeholders, links and quoted history. Confirm no private address or internal metadata is in the body.
9. Send manually. Check Sent, provider status if available and actual receipt separately. For the controlled test confirm the recipient sees the expected identity, signature and formatting with images on and off.

No OAuth, extension, automatic response or public reply API was added. Automatic insertion would need a separately approved Gmail integration, browser extension or authenticated internal tool.

## Filter both sources

Create the parent label Gargantua and nest Website Inquiries under it. In Gmail search options use the authorized notification sender in From and the quoted phrase "GARGANTUA INQUIRY" in Subject. Check both sources in the results. Choose Create filter → Apply the label → Gargantua / Website Inquiries and save. Do not bypass spam filtering. See [Gmail filters](https://support.google.com/mail/answer/6579).

When the official inbox is ready, change CONTACT_EMAIL_TO in the relevant Vercel environment, redeploy that environment, recreate the Gmail filter and send a fresh controlled inquiry. Changing the notification destination does not authorize a new sender. See [security and deployment notes](INQUIRIES.md).

