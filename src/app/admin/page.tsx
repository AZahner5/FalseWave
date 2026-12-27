import { adminUnlocked, currentSession } from "@/lib/admin/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminLogin } from "@/components/admin/AdminLogin";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await adminUnlocked())) {
    return (
      <main className="admin-shell">
        <section className="admin-card admin-locked">
          <p className="admin-kicker">Private</p>
          <h1>Admin locked</h1>
          <p>Set the admin password and session secret before this dashboard can open.</p>
        </section>
      </main>
    );
  }

  const session = await currentSession();
  if (!session) {
    return (
      <main className="admin-shell">
        <AdminLogin />
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <AdminDashboard />
    </main>
  );
}
