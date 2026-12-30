import { call } from "@/lib/server";
import { toast } from "sonner";

/** Opens Stripe for a new subscription, or to manage one. Visitors sign up first, so the payment has an account to belong to. */
export async function openBilling(page: "checkout" | "portal") {
  const { data, error } = await call(page);
  if (data?.url) window.location.assign(data.url);
  else if (error?.code === "signed_out") window.location.assign("/signup");
  else toast.error(error?.message || "Something went wrong. Please try again.");
}
