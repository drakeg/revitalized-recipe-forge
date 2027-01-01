
import React from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "@/starter/client";
import { useRecipeUserStatus } from "@/hooks/useRecipeUserStatus";
import type { Session } from "@/lib/session";
import NavbarLogo from "./navbar/NavbarLogo";
import AuthButtons from "./navbar/AuthButtons";
import DesktopNavigation from "./navbar/DesktopNavigation";
import MobileNavigation from "./navbar/MobileNavigation";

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
  
  const handleLogout = async () => {
    await auth.signOut();
    window.location.href = "/";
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
                onMealPlansClick={() => handleNavClick("/meal-planning")}
                onShoppingListsClick={() => handleNavClick("/shopping-lists")}
                onLogout={handleLogout}
                refreshSubscription={refreshSubscription}
              />
              <MobileNavigation
                isPaid={isPaid}
                loading={loading}
                onDashboardClick={() => handleNavClick("/dashboard")}
                onMealPlansClick={() => handleNavClick("/meal-planning")}
                onShoppingListsClick={() => handleNavClick("/shopping-lists")}
                onLogout={handleLogout}
                refreshSubscription={refreshSubscription}
              />
            </>
          )}
        </div>
      </nav>
    </>
  );
};

export default Navbar;
