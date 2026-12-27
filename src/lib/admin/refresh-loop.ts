import { refreshFollowersIfDue } from "@/lib/admin/follower-sync";
import { refreshIfDue } from "@/lib/admin/sync";

const loopState = globalThis as unknown as { adminRefreshLoop?: boolean };

export function startAdminRefreshLoop(): void {
  if (loopState.adminRefreshLoop) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  loopState.adminRefreshLoop = true;

  const tick = () => {
    refreshIfDue().catch((error) => {
      console.error("admin refresh failed", error);
    });
    refreshFollowersIfDue().catch((error) => {
      console.error("follower refresh failed", error);
    });
  };

  setTimeout(tick, 4000);
  setInterval(tick, 60 * 60 * 1000);
}
