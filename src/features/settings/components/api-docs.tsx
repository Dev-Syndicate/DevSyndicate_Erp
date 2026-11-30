import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// In-app copy of docs/API.md (PRD §47–§49); keep the two in step.
const BASE = "https://erp.devsyndicate.in";

type Row = [string, string];

function Rows({ head, rows }: { head: Row; rows: Row[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-1/3">{head[0]}</TableHead>
          <TableHead>{head[1]}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(([a, b]) => (
          <TableRow key={a}>
            <TableCell className="font-mono text-xs">{a}</TableCell>
            <TableCell className="whitespace-normal">{b}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Code({ children }: { children: string }) {
  return <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-xs">{children}</pre>;
}

function Endpoint({ method, path, children }: { method: "GET" | "POST"; path: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 font-mono text-sm font-medium">
        <Badge variant={method === "GET" ? "secondary" : "default"}>{method}</Badge>
        {path}
      </h3>
      {children}
    </section>
  );
}

export function ApiDocs() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
          <CardDescription>
            Base URL <code className="font-mono">{BASE}</code>. JSON bodies; errors are <code className="font-mono">{`{ "error": "…" }`}</code>. Dates are ISO
            8601 (UTC). Nothing else in the ERP has a public API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Rows
            head={["API", "Auth"]}
            rows={[
              ["Blog", "None: public, read-only, published posts only"],
              ["Website contact form", "Bearer form key from Settings → Integrations"],
              ["Claude connector (MCP)", "OAuth 2.1 sign-in as the ERP user"],
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Blog API</CardTitle>
          <CardDescription>
            For the company website. Drafts and internal fields are never returned. Responses are cached for 5 minutes, so a new post can take that long
            to appear.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <Endpoint method="GET" path="/api/blog/categories">
            <p className="text-sm text-muted-foreground">Every category, by name.</p>
            <Code>{`[{ "name": "Tech News", "slug": "tech-news", "description": "" }]`}</Code>
          </Endpoint>

          <Endpoint method="GET" path="/api/blog/posts?category=<slug>&page=<n>">
            <p className="text-sm text-muted-foreground">Published posts, newest first, 25 per page, without the body. Both query parameters are optional.</p>
            <Code>{`{
  "posts": [{
    "title": "…", "slug": "…", "excerpt": "…",
    "published_at": "2026-11-20T04:30:00+00:00", "updated_at": "…",
    "category": { "name": "Tech News", "slug": "tech-news" },
    "cover": { "url": "https://…", "alt": "…" }   // or null
  }],
  "page": 1, "page_size": 25, "total": 1
}`}</Code>
            <Rows head={["Status", "When"]} rows={[["200", "OK (empty posts past the last page)"], ["400", "category isn't a valid slug"]]} />
          </Endpoint>

          <Endpoint method="GET" path="/api/blog/posts/<slug>">
            <p className="text-sm text-muted-foreground">
              One published post. <code className="font-mono">content</code> is cleaned HTML (p, br, h2–h4, strong, em, u, s, a, ul, ol, li, blockquote,
              code, pre, hr). <code className="font-mono">seo.title</code> and <code className="font-mono">seo.description</code> already fall back to the
              title and excerpt.
            </p>
            <Code>{`{
  "title": "…", "slug": "…", "excerpt": "…", "content": "<p>…</p>",
  "published_at": "…", "updated_at": "…",
  "category": { "name": "Tech News", "slug": "tech-news" },
  "cover": { "url": "https://…", "alt": "…" },
  "seo": { "title": "…", "description": "…", "canonical_url": null }
}`}</Code>
            <Rows head={["Status", "When"]} rows={[["200", "OK"], ["404", "No published post with that slug (drafts too)"]]} />
          </Endpoint>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Website contact form API</CardTitle>
          <CardDescription>
            Saves an enquiry as a Website lead with a follow-up due today. Call it from the website&apos;s server only: the form key is a secret.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <Endpoint method="POST" path="/api/leads/website">
            <Rows
              head={["Header", "Notes"]}
              rows={[
                ["Authorization: Bearer <key>", "Required. Generate it on the Integrations page; it's shown once and regenerating revokes the old key."],
                ["Content-Type: application/json", "Required."],
                ["X-Visitor-IP", "Recommended. The visitor's IP for the per-visitor limit; only a salted hash is stored."],
              ]}
            />
            <Rows
              head={["Field", "Rules"]}
              rows={[
                ["name", "Required, up to 200 characters"],
                ["email", "Required, valid email"],
                ["message", "Required, up to 4000 characters"],
                ["company", "Optional, up to 200 characters"],
                ["need", "Optional, up to 100 characters"],
              ]}
            />
            <Code>{`curl -X POST ${BASE}/api/leads/website \\
  -H "Authorization: Bearer $ERP_FORM_KEY" \\
  -H "Content-Type: application/json" \\
  -H "X-Visitor-IP: 203.0.113.7" \\
  -d '{"name":"Priya Shah","email":"priya@example.com","message":"We need a website."}'`}</Code>
            <Rows
              head={["Status", "When"]}
              rows={[
                ["201", "Saved. A repeat from the same email within 10 minutes also returns 201 but isn't saved twice."],
                ["400", "Invalid fields; the body has fields with a message per field"],
                ["401", "Missing, wrong or revoked key"],
                ["429", "Rate limit (10 per visitor an hour, 10 per email a day, 30 in total an hour). Retry-After: 3600"],
                ["500", "Server error; try again later"],
              ]}
            />
            <p className="text-sm text-muted-foreground">
              Before calling, the website should check a Cloudflare Turnstile token and a hidden honeypot field, and the form should say why the details are
              collected and link the privacy policy (DPDP Act 2023).
            </p>
          </Endpoint>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Claude connector (MCP)</CardTitle>
          <CardDescription>
            Remote MCP server at <code className="font-mono">{BASE}/api/mcp</code>. In Claude, add it under Settings → Connectors → Add custom connector,
            then sign in to the ERP and click Allow. Claude works as you, with your role&apos;s permissions; every change is in the{" "}
            <Link href="/settings/audit-logs" className="underline underline-offset-4">
              audit log
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Code>{`claude mcp add --transport http devsyndicate-erp ${BASE}/api/mcp`}</Code>
        </CardContent>
      </Card>
    </div>
  );
}
