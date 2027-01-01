
import React from "react";
import type { Session } from "@/lib/session";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import RecipeForm from "@/components/RecipeForm";
import HowItWorks from "@/components/HowItWorks";
import UpgradeBanner from "@/components/UpgradeBanner";
import { useRecipeUserStatus } from "@/hooks/useRecipeUserStatus";

interface IndexProps {
  session: Session | null;
}

const Index: React.FC<IndexProps> = ({ session }) => {
  const { isLoggedIn, isPaid } = useRecipeUserStatus(session);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-lime-50">
      <Navbar 
        loggedIn={!!session} 
        userEmail={session?.user?.email} 
        session={session} 
      />
      
      <main className="container mx-auto px-4 py-8">
        {/* Upgrade Banner - Show prominently at the top */}
        <UpgradeBanner 
          isLoggedIn={!!session} 
          isPaid={isPaid} 
        />

        <div className="max-w-4xl mx-auto">
          <RecipeForm session={session} />
        </div>
        
        <section className="max-w-4xl mx-auto my-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-300 bg-white p-5">
          <div>
            <h2 className="text-xl font-semibold text-emerald-900">Need a week of meals?</h2>
            <p className="text-emerald-800">Build a 7-day plan with a grocery list and PDF. Free, no account needed.</p>
          </div>
          <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white"><Link to="/planner">Open the free planner</Link></Button>
        </section>

        <HowItWorks />
      </main>
    </div>
  );
};

export default Index;
