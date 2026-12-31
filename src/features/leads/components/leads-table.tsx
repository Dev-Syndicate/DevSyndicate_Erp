import Link from "next/link";
import { UserRoundSearch } from "lucide-react";
import { EmptyRow } from "@/components/list-controls";
import { StatusTile } from "@/components/status-tile";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LeadStatusBadge, leadStatusClass } from "@/features/leads/components/lead-status-badge";
import type { listLeads } from "@/features/leads/queries";
import { lostReasonLabel, shownStatus, sourceLabel } from "@/features/leads/schema";
import { formatDate, istToday } from "@/lib/dates";

type Rows = Awaited<ReturnType<typeof listLeads>>["rows"];

/** `offset`: rows before this page, so the # column keeps counting across pages. */
export function LeadsTable({ rows, offset = 0 }: { rows: Rows; offset?: number }) {
  const today = istToday();
  return (
    <Card className="flex-1">
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 text-right">#</TableHead>
              <TableHead className="w-[30%]">Lead</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Next follow-up</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <EmptyRow colSpan={6} icon={UserRoundSearch} title="No leads found" description="Leads you add appear here. If you searched or filtered, try another view." />
            )}
            {rows.map((l, i) => {
              // Only open leads and Lost (Bad timing) ones carry a follow-up date.
              const due = !!l.next_follow_up && l.next_follow_up <= today;
              const status = shownStatus(l.status, l.calls.map((c) => c.outcome));
              return (
                <TableRow key={l.id}>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{offset + i + 1}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      <StatusTile icon={UserRoundSearch} className={leadStatusClass(status)} />
                      <div className="flex flex-col">
                        <Link href={`/leads/${l.id}`} className="hover:underline">
                          {l.name}
                        </Link>
                        {l.company && <span className="text-xs font-normal text-muted-foreground">{l.company}</span>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span className="max-w-64 truncate">{l.phone || (!l.email && l.source_detail)}</span>
                      <span className="text-xs text-muted-foreground">{l.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{sourceLabel(l.source)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <LeadStatusBadge status={status} />
                      {l.status === "lost" && l.lost_reason && <span className="text-xs text-muted-foreground">{lostReasonLabel(l.lost_reason)}</span>}
                      {!!l.call_attempts && <span className="text-xs text-warning">{l.call_attempts} unanswered</span>}
                      {status === "not_reached" && l.calls.some((c) => c.outcome === "wrong_number") && <span className="text-xs text-warning">Wrong number</span>}
                    </div>
                  </TableCell>
                  <TableCell className={due ? "text-destructive tabular-nums" : "tabular-nums"}>
                    {l.next_follow_up ? (
                      <div className="flex flex-col">
                        <span>{formatDate(l.next_follow_up)}</span>
                        {l.follow_up_note && <span className="max-w-48 truncate text-xs text-muted-foreground">{l.follow_up_note}</span>}
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
