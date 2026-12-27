import { adminSessionConfigured, setupTokenConfigured } from "@/lib/admin/config";
import { getAdminCredentials } from "@/lib/admin/credentials";
import { AdminSetup } from "@/components/admin/AdminSetup";

export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  const credentials = adminSessionConfigured() ? await getAdminCredentials() : null;
  const alreadySet = Boolean(credentials?.passwordHash || credentials?.setupConsumedAt);
  const available = adminSessionConfigured() && setupTokenConfigured() && !alreadySet;

  return (
    <main className="admin-shell">
      {available ? (
        <AdminSetup />
      ) : (
        <section className="admin-card admin-locked">
          <p className="admin-kicker">Private</p>
          <h1>Setup locked</h1>
          <p>
            {alreadySet
              ? "The admin password is already set. This setup link can no longer be used."
              : "Password setup is locked until the session secret and setup token hash are configured."}
          </p>
        </section>
      )}
    </main>
  );
}
