import { requireViewer } from "@/lib/backend";
import { PageTitle } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";
import { DashboardNav } from "@/components/dashboard-nav";
export default async function Profile() {
  const user = await requireViewer(false, "/profile");
  return (
    <div className="container page dashboard-shell">
      <DashboardNav />
      <div className="dashboard-content">
        <PageTitle
          eyebrow="MY ACCOUNT"
          title="Your profile."
          description="Manage the profile linked to your contributions."
        />
        <div className="profile-grid">
          <section className="panel">
            <h2>Account information</h2>
            <dl>
              <dt>Email</dt>
              <dd>{user.email}</dd>
              <dt>Role</dt>
              <dd>{user.role === "operator" ? "Operator" : "Resident"}</dd>
              <dt>Email status</dt>
              <dd>
                {user.emailConfirmed
                  ? "Email confirmed"
                  : "Email unconfirmed"}
              </dd>
            </dl>
          </section>
          <section className="panel">
            <h2>Display name</h2>
            <ProfileForm name={user.name} />
          </section>
        </div>
      </div>
    </div>
  );
}
