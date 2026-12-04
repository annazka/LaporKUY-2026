import { PageTitle } from "@/components/ui";
import { ReportForm } from "@/components/forms";
import { DashboardNav } from "@/components/dashboard-nav";
import { requireViewer } from "@/lib/backend";
export default async function NewReport() {
  await requireViewer(false, "/reports/new");
  return (
    <div className="container page dashboard-shell">
      <DashboardNav />
      <div className="dashboard-content">
        <PageTitle
          eyebrow="SUBMIT A REPORT"
          title="Found something that needs repair?"
          description="Send evidence and the location. We’ll pass it to an operator."
        />
        <ReportForm />
      </div>
    </div>
  );
}
