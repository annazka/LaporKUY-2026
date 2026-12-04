import { reportUpdateMessage } from '@/lib/report-update.mjs';
import { reportCategoryLabel } from '@/lib/report-categories.mjs';
import {DataUnavailable} from "@/components/data-unavailable";
import {ReportImage} from '@/components/report-image';
import {usesRepairPhoto} from '@/lib/report-photo.mjs';
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ArrowUpRight } from "lucide-react";
import { backend, viewer, accessToken, photoUrl } from "@/lib/backend";
import { Status, DailyFlag, DetailFacts } from "@/components/ui";
import { OperatorForm, ConfirmRepair } from "@/components/forms";
import { formatDate, type Report, type Update } from "@/lib/types";
import { isOverdue } from "@/lib/rules.mjs";
export const dynamic = "force-dynamic";
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const [rows, u, query] = await Promise.all([
    backend(`/rest/v1/reports?id=eq.${id}&select=*`).catch(() => null),
    viewer(),
    searchParams,
  ]);
  if (rows === null) return <div className="container page"><DataUnavailable message="Report details could not load."/></div>;
  const r: Report = rows[0];
  if (!r) notFound();
  const updates: Update[] | null = await backend(
    `/rest/v1/report_updates?report_id=eq.${id}&order=created_at.desc`,
  ).catch(() => null);
  const token = await accessToken();
  const own = u
    ? await backend(
        `/rest/v1/submissions?report_id=eq.${id}&user_id=eq.${u.id}&select=is_primary`,
        {},
        token,
      ).catch(() => null)
    : [];
  return (
    <div className="container page">
      <Link className="back-link" href="/dashboard/reports">
        <ArrowLeft size={16} />
        All reports
      </Link>
      {query.submitted && (
        <div className="notice success-notice">
          {query.submitted === "duplicate"
            ? "Your report was linked to this case. Each account counts once."
            : "Report submitted. An operator will verify the evidence and location."}
        </div>
      )}
      <div className="detail-title">
        <div>
          <div className="status-row">
            <Status report={r} />
            <DailyFlag report={r} />
          </div>
          <h1>{r.title}</h1>
          <p>
            <MapPin size={16} />
            {r.address}
          </p>
        </div>
        <span className="small-label">#{r.id.slice(0, 8).toUpperCase()}</span>
      </div>
      <div className="detail-layout">
        <div className="detail-main">
          <section className="panel">
            <div className="report-photo">
              <ReportImage report={r} loading="eager"/>
              <span className="photo-label">{usesRepairPhoto(r.status)?'REPAIR PHOTO':'ORIGINAL REPORT PHOTO'}</span>
            </div>
            <h2>About this report</h2>
            <p className="description">{r.description}</p>
            <div className="report-meta">
              <span>{reportCategoryLabel(r.category)}</span>
              <span>Reported {formatDate(r.created_at)}</span>
            </div>
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>Progress history</h2>
              <span className="small-label">TERBUKA & TERCATAT</span>
            </div>
            {updates === null ? <DataUnavailable message="Progress history could not load."/> : updates.length === 0 ? <p>No progress history yet.</p> : updates.map((update) => (
              <article className="timeline-entry" key={update.id}>
                <span className="timeline-dot" />
                <small>
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Jakarta",
                  }).format(new Date(update.created_at))}{" "}
                  WIB
                </small>
                <h3>
                  {(
                    {
                      submitted: "Report received",
                      verify: "Report verified",
                      priority: "Priority updated",
                      progress: "Daily update",
                      reschedule: "Schedule updated",
                      finish: "Repair completed",
                      completed: "Repair confirmed",
                      reopened: "Follow-up inspection",
                    } as Record<string, string>
                  )[update.kind] || update.kind}
                </h3>
                <p>{reportUpdateMessage(update.message)}</p>
                {update.new_target && (
                  <div className="schedule-change">
                    {update.previous_target && (
                      <>
                        Previous target {formatDate(update.previous_target)}{" "}
                        →{" "}
                      </>
                    )}
                    Target {formatDate(update.new_target)}
                  </div>
                )}
                {update.photo_path && u && (
                  <a
                    href={photoUrl(update.photo_path)!}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      className="update-photo"
                      src={photoUrl(update.photo_path)!}
                      alt="Repair update evidence photo"
                    />
                  </a>
                )}
                <span className="badge neutral">
                  Progress {update.progress}%
                </span>
              </article>
            ))}
          </section>
          <section className="panel">
            <h2>Damage location</h2>
            <iframe
              className="detail-map"
              title="Damage location on the map"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${r.longitude - 0.006}%2C${r.latitude - 0.004}%2C${r.longitude + 0.006}%2C${r.latitude + 0.004}&layer=mapnik&marker=${r.latitude}%2C${r.longitude}`}
              loading="lazy"
            />
          </section>
        </div>
        <aside className="detail-aside">
          <section className="panel">
            <h2>Repair status</h2>
            <strong className="big-progress">
              {r.progress}
              <span>%</span>
            </strong>
            <div className="progress-track">
              <span style={{ width: `${r.progress}%` }} />
            </div>
            <DetailFacts report={r} />
            {isOverdue(r) && (
              <p className="form-error">
                The target date has passed. The operator must explain the delay and update the target.
              </p>
            )}
            <p className="help-text">
              The operator must post a progress update every day once work starts.
            </p>
          </section>
          {u?.role === "operator" && (
            <section className="panel">
              <h2>Operator workspace</h2>
              <OperatorForm key={`${r.status}-${updates?.length ?? "unavailable"}`} report={r} />
            </section>
          )}
          {own === null && <DataUnavailable message="Your contribution information could not load. Reload before taking action on this report."/>}
          {r.status === "awaiting_confirmation" && own?.[0]?.is_primary && (
            <section className="panel">
              <ConfirmRepair id={r.id} />
            </section>
          )}
          {own !== null && !own.length && !["completed", "rejected"].includes(r.status) && (
            <section className="panel">
              <h3>Found the same damage?</h3>
              <p>
                Submit a photo and location using the report form. Matching reports will upvote this case.
              </p>
              <Link className="button secondary full" href="/reports/new">
                Submit evidence <ArrowUpRight size={16} />
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
