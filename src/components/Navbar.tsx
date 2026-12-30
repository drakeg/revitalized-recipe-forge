
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "@/starter/client";
import { useRecipeUserStatus } from "@/hooks/useRecipeUserStatus";
import type { Session } from "@/lib/session";
import NavbarLogo from "./navbar/NavbarLogo";
import AuthButtons from "./navbar/AuthButtons";
import DesktopNavigation from "./navbar/DesktopNavigation";
import MobileNavigation from "./navbar/MobileNavigation";
import PremiumModal from "./PremiumModal";

type NavbarProps = {
  loggedIn: boolean;
  userEmail?: string | null;
  session?: Session | null;
};

const Navbar: React.FC<NavbarProps> = ({ loggedIn, userEmail, session: propSession }) => {
  const navigate = useNavigate();
  
  // Use prop session if available, otherwise get it from the hook
  const { isPaid, loading, session: hookSession, refreshSubscription } = useRecipeUserStatus(propSession);
  const effectiveSession = propSession || hookSession;
  
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [modalFeature, setModalFeature] = useState({ name: "", description: "" });

  const handleLogout = async () => {
    await auth.signOut();
    window.location.href = "/";
  };

  const handlePremiumFeatureClick = (feature: string) => {
    if (!loggedIn) {
      navigate("/login");
      return;
    }
    if (!isPaid) {
      // Show premium modal instead of browser alert
      if (feature === "Meal Plans") {
        setModalFeature({
          name: "Meal Planning",
          description: "Plan your meals for the week, organize your cooking schedule, and create shopping lists automatically from your meal plans."
        });
      } else if (feature === "Shopping Lists") {
        setModalFeature({
          name: "Shopping Lists",
          description: "Create and manage your shopping lists, automatically generate them from your meal plans, and organize your grocery shopping efficiently."
        });
      }
      setShowPremiumModal(true);
      return;
    }
    // Navigate to the actual feature
    if (feature === "Meal Plans") {
      navigate("/meal-planning");
    } else if (feature === "Shopping Lists") {
      navigate("/shopping-lists");
    }
  };

  const handleNavClick = (path: string) => {
    navigate(path);
  };

  return (
    <>
      <nav className="w-full bg-gradient-to-r from-emerald-400/80 via-lime-200/70 to-yellow-100/90 border-b shadow-sm backdrop-blur relative z-50">
        <div className="container mx-auto flex items-center justify-between py-3 px-4">
          <NavbarLogo onClick={() => handleNavClick("/")} />

          {!loggedIn ? (
            <AuthButtons 
              onLogin={() => navigate("/login")}
              onSignup={() => navigate("/signup")}
            />
          ) : (
            <>
              <DesktopNavigation
                isPaid={isPaid}
                loading={loading}
                onDashboardClick={() => navigate("/dashboard")}
                onMealPlansClick={() => handlePremiumFeatureClick("Meal Plans")}
                onShoppingListsClick={() => handlePremiumFeatureClick("Shopping Lists")}
                onLogout={handleLogout}
                refreshSubscription={refreshSubscription}
              />
              <MobileNavigation
                isPaid={isPaid}
                loading={loading}
                onDashboardClick={() => handleNavClick("/dashboard")}
                onMealPlansClick={() => handlePremiumFeatureClick("Meal Plans")}
                onShoppingListsClick={() => handlePremiumFeatureClick("Shopping Lists")}
                onLogout={handleLogout}
                refreshSubscription={refreshSubscription}
              />
            </>
          )}
        </div>
      </nav>

      <PremiumModal
        featureName={modalFeature.name}
        description={modalFeature.description}
        isOpen={showPremiumModal}
        onClose={() => setShowPremiumModal(false)}
      />
    </>
  );
};

export default Navbar;
