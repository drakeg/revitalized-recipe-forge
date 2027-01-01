import { RemovalForm, Shell, useSettings, useTitle } from "@/starter";

export default function Privacy() {
  const { settings } = useSettings();
  useTitle("Privacy");
  return (
    <Shell>
      <div className="st-head">
        <h1>Privacy</h1>
        <p>We store your email address, a one-way hash of your password, and what you save: recipes, plans, lists, preferences and messages. Only you can see them, apart from messages, which the other person sees too, with your username or email address.</p>
        <p>Recipes you analyze are sent to DeepSeek, which writes the healthier version. Files are read in your browser; only their text is sent. Payments are handled by Stripe. We count visits without identifying anyone, and we don't sell your information.</p>
        <p>The free meal planner works in your browser. If you save a plan to your account, we store its meals, dates and grocery list, not your shot day or anything about medicines.</p>
        <p className="st-muted">To have everything deleted, enter your email. We'll do it within {settings.removal_days} days.</p>
      </div>
      <div style={{ maxWidth: 440 }}><RemovalForm /></div>
    </Shell>
  );
}
