# Email domains (Google Workspace · Groups · Gmail send-as)
> How company mail domains are wired and the traps when moving them.
<!-- toc -->
**Contents** (1)
- 2026-12-01 — agdragon.co.th mail moved off SiteGround
<!-- /toc -->

---

## 2026-12-01 — agdragon.co.th mail moved off SiteGround
- DNS on Cloudflare: MX `smtp.google.com`, SPF `include:_spf.google.com`, DKIM `google._domainkey`, DMARC `p=none`. `mail.agdragon.co.th` still points to SiteGround (35.213.138.9) — never use it as SMTP.
- agdragon.co.th is a secondary domain in the amgovenger.com Workspace. Each staff address (yuttana@, nut.p@, yui.n@, fueangchat@ …) is a **Google Group** (free) forwarding to that person's personal Gmail; no paid user per person. `admin@agdragon.co.th` is a paid user that is not needed for this.
- Sending as the company address from a personal Gmail: Gmail › Settings › Accounts › Send mail as → SMTP `smtp.gmail.com` · 587 · TLS · username = the personal Gmail · password = that Gmail's own 16-char App Password (needs 2-Step on). Verification code arrives via the group. Trade-off: DMARC not aligned (may show "via gmail.com", slightly more spam risk).
- Trap seen: typing `smtp.google.com` (that's MX, inbound only) → "เชื่อมต่อกับเซิร์ฟเวอร์ไม่ได้". App Password pasted with spaces = 19 chars.
- Stop a group member (e.g. owner) getting copies: remove them (Workspace admins can manage groups without membership) or groups.google.com › Members › Change subscription › No email.
- Staff guide page: https://app.amgovenger.com/agd/team/email-setup.html (public/agd/team/email-setup.html, styles public/guide/assets/guide.css) — 2e8b937.
- Groups with external (@gmail.com) members always get the "To unsubscribe from this group…" footer on mail delivered to those members — unticking "Include the standard Groups footer" (groups.google.com › Group settings › Email options; needs Groups for Business on) does not remove it. Only staff see it, not customers. Footer-free alternative: delete the group and add Gmail Default routing (admin.google.com/ac/apps/gmail/defaultrouting) for that envelope recipient → change envelope recipient to the personal Gmail (untested here).
- Gmail Promotions tab is chosen by message content (links, images, price words, bulk) at the recipient — no auth setting fixes it; recipient drags to Primary + "Yes". Separate issue: staff send-as via personal Gmail signs DKIM d=gmail.com → DMARC unaligned. Full alignment needs a Workspace account (e.g. keep admin@agdragon.co.th, staff use smtp-relay.gmail.com with it). Owner 2026-12-01: accept as-is for now. Gmail blue check = BIMI + VMC (trademark, costly) — not worth it.
