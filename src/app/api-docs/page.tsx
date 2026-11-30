import type { Metadata } from "next";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ApiDocs } from "@/features/settings/components/api-docs";

export const metadata: Metadata = { title: "API Docs · DevSyndicate ERP" };

// Public: no sign-in, so the website's developers can read it (excluded from the auth proxy in src/proxy.ts).
export default function ApiDocsPage() {
  return (
    <main className="flex flex-col gap-6 p-6 md:p-10">
      <BrandLogo />
      <h1 className="font-heading text-2xl font-semibold tracking-tight">API Docs</h1>
      <ApiDocs />
    </main>
  );
}
