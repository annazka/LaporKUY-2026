import {DataUnavailable} from "@/components/data-unavailable";
import Link from "next/link";
import { ArrowUpRight, Activity } from "lucide-react";
import { PageTitle, Stats, Empty } from "@/components/ui";
import { ReportExplorer } from "@/components/widgets";
import { DashboardNav } from "@/components/dashboard-nav";
import { requireViewer, backend, accessToken } from "@/lib/backend";
import type { Report, Update } from "@/lib/types";
import { formatDate, statusLabels } from "@/lib/types";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const u = await requireViewer(),
    token = await accessToken();
  const [submissionResult, ledgerResult] = await Promise.allSettled([
    backend(
      `/rest/v1/submissions?select=report_id&user_id=eq.${u.id}`,
      {},
      token,
    ),
    backend(
      `/rest/v1/point_ledger?select=amount&user_id=eq.${u.id}`,
      {},
      token,
    ),
  ]);
  const submissions = submissionResult.status === "fulfilled" ? submissionResult.value : null;
  const ledger = ledgerResult.status === "fulfilled" ? ledgerResult.value : null;
  const ids = [
    ...new Set<string>(
      (submissions ?? []).map((s: { report_id: string }) => s.report_id),
    ),
  ];
  const mine: Report[] | null = submissions === null ? null : ids.length
    ? await backend(
        `/rest/v1/reports?select=*&id=in.(${ids.join(",")})&order=created_at.desc`,
        {},
        token,
      ).catch(() => null)
    : [];
  const updates: Update[] | null = submissions === null ? null : ids.length
    ? await backend(
        `/rest/v1/report_updates?select=*&report_id=in.(${ids.join(",")})&order=created_at.desc&limit=6`,
        {},
        token,
      ).catch(() => null)
    : [];
  const active = (mine ?? []).filter(
      (r) => !["completed", "rejected"].includes(r.status),
    ).length,
    balance = ledger?.reduce(
      (a: number, r: { amount: number }) => a + r.amount,
      0,
    );
  return (
    <div className="container page dashboard-shell">
      <DashboardNav />
      <div className="dashboard-content">
        <PageTitle
          eyebrow="RESIDENT DASHBOARD"
          title={`Halo, ${u.name}.`}
          description="View your contributions and repair updates."
          action={
            <Link className="button" href="/reports/new">
              Submit a report <ArrowUpRight size={18} />
            </Link>
          }
        />
        {ledger === null && <DataUnavailable message="Point balance unavailable."/>}
        <Stats
          items={[
            {
              label: "Active reports",
              value: mine === null ? "—" : `${active}/10`,
              note: "Reports still in progress",
            },
            {
              label: "Completed reports",
              value: mine === null ? "—" : mine.filter((r) => r.status === "completed").length,
              note: "Repairs have been confirmed",
            },
            {
              label: "Your points",
              value: balance ?? "—",
              note: "Demo points earned from your contributions",
            },
          ]}
        />
        <div className="status-list">
          {["submitted", "in_progress", "awaiting_confirmation"].map(
            (status) => (
              <span key={status}>
                {statusLabels[status]}{" "}
                <b>{mine === null ? "—" : mine.filter((r) => r.status === status).length}</b>
              </span>
            ),
          )}
        </div>
        <div className="section-heading">
          <h2>My reports</h2>
          <Link className="text-button" href="/#laporan">
            Explore reports <ArrowUpRight size={17} />
          </Link>
        </div>
        {mine === null ? <DataUnavailable message="Your reports could not load."/> : mine.length ? (
          <ReportExplorer reports={mine} />
        ) : (
          <Empty title="Submit your first report." />
        )}
        <section className="panel dashboard-activity">
          <h2>
            <Activity size={19} /> Recent activity
          </h2>
          {updates === null ? <DataUnavailable message="Recent activity could not load."/> : updates.length ? (
            updates.map((update) => (
              <article className="activity-row" key={update.id}>
                <div>
                  <Link href={`/reports/${update.report_id}`}>
                    {mine?.find((r) => r.id === update.report_id)?.title ||
                      "Report details"}
                  </Link>
                  <p>{update.message}</p>
                  <small>
                    {formatDate(update.created_at)} · {update.progress}% progres
                  </small>
                </div>
              </article>
            ))
          ) : (
            <p>No activity yet. Updates to your reports will appear here.</p>
          )}
        </section>
      </div>
    </div>
  );
}
