# Claude connector (MCP)

Claude can work in DevSyndicate ERP for you. It can find and update leads, log calls, add and edit clients, draft quotations and draft blog posts. It signs in as **you**, so it can see and do only what your ERP role allows, and every change it makes shows up in the audit log under your name.

**Connector URL:** `https://erp.devsyndicate.in/api/mcp`

You need an ERP account, and a Claude plan that supports custom connectors (Pro, Max, Team or Enterprise).

## Connect it

### Claude (web, desktop or mobile app)

1. Open **Settings → Connectors** in Claude.
2. Click **Add custom connector**.
3. Name: `DevSyndicate ERP`. URL: `https://erp.devsyndicate.in/api/mcp`. Leave the advanced OAuth fields empty. Click **Add**.
4. Click **Connect**. An ERP page opens. Sign in if it asks you to, then click **Allow**.
5. You're returned to Claude. In a chat, open the **+** (tools) menu and make sure **DevSyndicate ERP** is switched on.

On a **Team or Enterprise** plan, an owner adds the connector once under **Organization settings → Connectors**. Each person then clicks **Connect** and signs in with their own ERP account.

Once it's added on the web or desktop app, the connector also works in the Claude mobile app.

### Claude Code

```powershell
claude mcp add --transport http devsyndicate-erp https://erp.devsyndicate.in/api/mcp
```

Then type `/mcp` in Claude Code, choose **devsyndicate-erp → Authenticate**, sign in to the ERP in the browser and click **Allow**.

## What you can ask

- "Which leads are due for a follow-up today?"
- "I called Ravi from Acme. No answer. Remind me tomorrow."
- "Add a lead: Priya Shah, Bright Foods, priya@brightfoods.in, from Instagram, wants a website."
- "Mark the Bright Foods lead as won."
- "Add Kumar Textiles in Chennai as a client, contact Arun, arun@kumartex.in."
- "Draft a quotation for Kumar Textiles: website design ₹40,000, 1 year hosting ₹6,000."
- "Write a draft blog post in Tech News about choosing an ERP for a small agency."

Amounts are in INR. Dates are in IST.

## What it can and can't do

| Area | Claude can | Only in the ERP |
|---|---|---|
| Leads | List, search, view, add, update, log calls/meetings/emails, mark lost, mark won (creates or links the client) | Delete |
| Clients | List, view, add, update, add or edit contacts, set the primary contact | Archive, delete contacts, edit archived clients |
| Quotations | List, view, create drafts, edit drafts | Send, accept, revise, convert to invoice |
| Blog | List and add categories, list and view posts, create and edit drafts | Publish, upload cover images, delete |
| Invoices, payments, expenses, reports, settings | Nothing | Everything |

A few things work the way they do in the app:

- **Duplicates.** If a lead or client looks like one that already exists, Claude shows you the match first and saves only if you say to go ahead.
- **Quotations.** Anything you leave out (validity, terms, tax rate, SAC code) comes from Company settings. The ERP calculates discounts, GST and totals.
- **Permissions.** If your role can't do something in the app, for example you have no access to quotations, Claude can't do it either. It will tell you that it isn't allowed.

## Disconnect

In Claude, open **Settings → Connectors → DevSyndicate ERP** and choose **Disconnect** (or **Remove**). In Claude Code, run `claude mcp remove devsyndicate-erp`. Claude loses access straight away. When an ERP admin deactivates your ERP user, Claude's access stops too.

## Troubleshooting

- **"Connect" fails or the ERP page shows an error.** Make sure you can sign in at https://erp.devsyndicate.in yourself. Your account must be active.
- **Claude says it isn't allowed to do something.** Your role doesn't have that permission. Ask an ERP admin.
- **Claude doesn't use the ERP.** Check that the connector is switched on for that chat (**+** menu), or name it: "Using DevSyndicate ERP, …".
- **Claude asks you to connect again.** Your sign-in expired. Click **Connect** and sign in again.

---

For admins: setup and design are in [PRD §48](PRD.md#48-claude-connector-mcp-v16-researched). Supabase → Authentication → OAuth Server must be enabled, with Authorization Path `/oauth/consent` and dynamic client registration allowed.
