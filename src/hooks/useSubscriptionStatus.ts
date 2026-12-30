
import { useState, useEffect, useCallback } from "react";
import type { Session } from "@/lib/session";
import { call } from "@/lib/server";
import { toast } from "sonner";

interface SubscriptionStatus {
  subscribed: boolean;
  subscription_tier?: string | null;
  subscription_end?: string | null;
}

export const useSubscriptionStatus = (session: Session | null) => {
  const [status, setStatus] = useState<SubscriptionStatus>({ subscribed: false });
  const [loading, setLoading] = useState(true);

  const checkSubscription = useCallback(async (refresh = false) => {
    if (!session?.user) {
      setStatus({ subscribed: false });
      setLoading(false);
      return;
    }
    const { data, error } = await call("subscription", { refresh });
    if (error) console.error("Error checking subscription:", error.message);
    setStatus(data || { subscribed: false });
    setLoading(false);
  }, [session?.user?.id]);

  const refreshSubscription = useCallback(async () => {
    setLoading(true);
    await checkSubscription(true);
  }, [checkSubscription]);

  useEffect(() => {
    checkSubscription();
  }, [checkSubscription]);

  // Check for subscription success in URL params
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('subscription') === 'success') {
      toast.success("Subscription activated! Welcome to Premium!");
      // Remove the parameter from URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
      // Refresh subscription status
      setTimeout(() => {
        refreshSubscription();
      }, 2000);
    } else if (urlParams.get('subscription') === 'cancelled') {
      toast.error("Subscription cancelled. You can try again anytime.");
      // Remove the parameter from URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, [refreshSubscription, session?.user?.id]);

  return {
    ...status,
    loading,
    refreshSubscription,
  };
};
