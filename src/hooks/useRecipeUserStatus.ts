import type { Session } from "@/lib/session";
import { useSubscriptionStatus } from "./useSubscriptionStatus";

export function useRecipeUserStatus(session?: Session | null) {
  const { subscribed: isPaid, loading, refreshSubscription } = useSubscriptionStatus(session ?? null);
  return { isLoggedIn: !!session?.user?.id, isPaid, loading, session, refreshSubscription };
}
