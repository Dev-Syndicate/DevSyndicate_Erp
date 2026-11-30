# DevSyndicate ERP API

Base URL: `https://erp.devsyndicate.in`

The ERP exposes three APIs for outside systems:

| API | For | Auth |
|---|---|---|
| [Blog](#blog-api) | The company website reads published posts | None (public, read-only) |
| [Website contact form](#website-contact-form-api) | The website's server sends enquiries, which become leads | Form key (Bearer) |
| [Claude connector](#claude-connector-mcp) | Claude works in the ERP as the signed-in user | OAuth 2.1 (Supabase Auth) |

Everything else in the ERP has no public API. The app talks to the database directly, protected by row-level security.

All bodies are JSON (UTF-8). Errors look like `{ "error": "Message" }`. Dates and times are ISO 8601 (UTC). Amounts are in INR.

---

## Blog API

Public. No key needed. Returns only **published** posts. Drafts and internal fields (creator, organisation) are never returned; the database enforces this. Responses are cached for 5 minutes (`Cache-Control: public, s-maxage=300, stale-while-revalidate=3600`), so a newly published post can take up to 5 minutes to appear.

### `GET /api/blog/categories`

Every category, by name.

```json
[
  { "name": "Tech News", "slug": "tech-news", "description": "" }
]
```

### `GET /api/blog/posts`

Published posts, newest first, 25 per page. The list doesn't include the post body.

| Query | Required | Notes |
|---|---|---|
| `category` | no | Category slug, e.g. `tech-news`. Unknown slugs return an empty list. |
| `page` | no | 1 or more. Default 1. |

```json
{
  "posts": [
    {
      "title": "Choosing an ERP for a small agency",
      "slug": "choosing-an-erp-for-a-small-agency",
      "excerpt": "What to look for…",
      "published_at": "2026-11-20T04:30:00+00:00",
      "updated_at": "2026-11-21T10:12:00+00:00",
      "category": { "name": "Tech News", "slug": "tech-news" },
      "cover": { "url": "https://…/blog/…/cover.webp", "alt": "Dashboard on a laptop" }
    }
  ],
  "page": 1,
  "page_size": 25,
  "total": 1
}
```

`cover` is `null` when a post has no cover image. Number of pages = `ceil(total / page_size)`.

| Status | When |
|---|---|
| 200 | OK (an empty `posts` list past the last page) |
| 400 | `category` isn't a valid slug (lowercase letters, digits and hyphens) |

### `GET /api/blog/posts/{slug}`

One published post with its HTML body and SEO fields.

```json
{
  "title": "Choosing an ERP for a small agency",
  "slug": "choosing-an-erp-for-a-small-agency",
  "excerpt": "What to look for…",
  "content": "<p>…</p>",
  "published_at": "2026-11-20T04:30:00+00:00",
  "updated_at": "2026-11-21T10:12:00+00:00",
  "category": { "name": "Tech News", "slug": "tech-news" },
  "cover": { "url": "https://…/cover.webp", "alt": "Dashboard on a laptop" },
  "seo": {
    "title": "ERP for small agencies: what to look for",
    "description": "What to look for…",
    "canonical_url": null
  }
}
```

- `content` is cleaned HTML, limited to `p br h2 h3 h4 strong em u s a ul ol li blockquote code pre hr` (links keep only `href`, `target`, `rel`). Render it as-is and style these tags. The post title is the page's `<h1>`.
- `seo.title` falls back to `title` and `seo.description` falls back to `excerpt`, so you can use them directly for `<title>`, the meta description and Open Graph tags. Use `canonical_url` when it isn't `null`; otherwise use the post's own URL.
- The author isn't exposed. Show the organisation as the author (Google's Article markup allows this).

| Status | When |
|---|---|
| 200 | OK |
| 404 | No published post with that slug (drafts are 404 too) |

---

## Website contact form API

### `POST /api/leads/website`

Saves a contact-form enquiry as a lead: source Website, status New, with a follow-up due today. Every user who can see leads gets a notification.

**Call it from the website's server, never from the browser.** The form key is a secret.

| Header | Required | Notes |
|---|---|---|
| `Authorization: Bearer <form key>` | yes | Made in **Settings → Integrations** (needs `settings.update`). It's shown only once; regenerating it stops the old key at once. |
| `Content-Type: application/json` | yes | |
| `X-Visitor-IP` | recommended | The visitor's IP, used for the per-visitor rate limit. The ERP stores only a salted hash of it. |

| Field | Required | Limit |
|---|---|---|
| `name` | yes | 200 characters |
| `email` | yes | Valid email, 320 characters |
| `message` | yes | 4000 characters |
| `company` | no | 200 characters |
| `need` | no | 100 characters ("What do you need?") |

```bash
curl -X POST https://erp.devsyndicate.in/api/leads/website \
  -H "Authorization: Bearer $ERP_FORM_KEY" \
  -H "Content-Type: application/json" \
  -H "X-Visitor-IP: 203.0.113.7" \
  -d '{"name":"Priya Shah","email":"priya@example.com","company":"Bright Foods","need":"Website","message":"We need a new website."}'
```

| Status | Body | When |
|---|---|---|
| 201 | `{ "ok": true }` | Saved. A repeat from the same email within 10 minutes also returns 201 but isn't saved again. |
| 400 | `{ "error": "Invalid enquiry", "fields": { "email": "Invalid email" } }` | Missing or invalid fields (`fields` is included when the body fails validation) |
| 401 | `{ "error": "Missing form key" }` / `{ "error": "Invalid form key" }` | No key, or a wrong or revoked key |
| 429 | `{ "error": "…" }` + `Retry-After: 3600` | Over a rate limit. Nothing is saved. |
| 500 | `{ "error": "Could not save the enquiry" }` | Server error. Try again later. |

**Rate limits:** 10 enquiries per visitor IP an hour, 10 per email a day, and 30 website enquiries an hour in total.

**Before calling the ERP, the website should:**

- verify a Cloudflare Turnstile token and check a hidden honeypot field to stop spam;
- state on the form why the details are collected (to reply to the enquiry) and link the privacy policy (DPDP Act 2023).

```ts
// Next.js route handler / server action on the website
const res = await fetch("https://erp.devsyndicate.in/api/leads/website", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.ERP_FORM_KEY}`,
    "Content-Type": "application/json",
    "X-Visitor-IP": visitorIp,
  },
  body: JSON.stringify({ name, email, company, need, message }),
});
if (!res.ok) throw new Error((await res.json()).error);
```

---

## Claude connector (MCP)

`https://erp.devsyndicate.in/api/mcp` is a remote MCP server (Streamable HTTP). Claude signs in through Supabase Auth's OAuth 2.1 server, and every tool runs as that user with their permissions. The OAuth metadata is at `/.well-known/oauth-protected-resource`.

How to connect it and what it can do: [MCP.md](MCP.md).
