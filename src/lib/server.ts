type Result = { data: any; error: { code: string; message: string } | null };

/** Calls one of this app's own server routes (server/app.js). Never throws. */
export async function call(route: "analyze" | "subscription" | "checkout" | "portal", body: object = {}): Promise<Result> {
  try {
    const res = await fetch(`/api/${route}`, {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const out = await res.json();
    return { data: out.data ?? null, error: out.error ?? null };
  } catch {
    return { data: null, error: { code: "network", message: "Couldn't reach the server. Check your connection and try again." } };
  }
}
