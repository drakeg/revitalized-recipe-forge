import { useMemo } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Toaster as Notices } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, starterRoute, useAuth } from "./starter";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Collections from "./pages/Collections";
import Exchange from "./pages/Exchange";
import MealPlanning from "./pages/MealPlanning";
import MealPlanView from "./pages/MealPlanView";
import Privacy from "./pages/Privacy";
import ShoppingLists from "./pages/ShoppingLists";
import ShoppingListView from "./pages/ShoppingListView";
import RecipeView from "./pages/RecipeView";
import RecipeEditor from "./pages/RecipeEditor";
import CollectionView from "./pages/CollectionView";
import Planner from "./pages/Planner";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

/** /signup /login /confirm /reset /setup and everything under /admin */
const StarterPage = () => starterRoute(useLocation().pathname.replace(/\/+$/, "")) ?? <NotFound />;

const Pages = () => {
  const { user, loading } = useAuth();
  const id = user?.id, email = user?.email;
  // The same object until someone else signs in, so pages don't reload their data.
  const session = useMemo(() => (id ? { user: { id, email } } : null), [id, email]);
  if (loading) return <div>Loading...</div>;

  return (
    <Routes>
      <Route path="/" element={<Index session={session} />} />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      {["/signup", "/login", "/confirm", "/reset", "/setup", "/admin/*"].map((p) => <Route key={p} path={p} element={<StarterPage />} />)}
      <Route path="/planner" element={<Planner session={session} />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/dashboard" element={<Dashboard session={session} />} />
      <Route path="/profile" element={<Profile session={session} />} />
      <Route path="/collections" element={<Collections session={session} />} />
      <Route path="/collections/:id" element={<CollectionView session={session} />} />
      <Route path="/exchange" element={<Exchange session={session} />} />
      <Route path="/meal-planning" element={<MealPlanning session={session} />} />
      <Route path="/meal-plan/:id" element={<MealPlanView session={session} />} />
      <Route path="/shopping-lists" element={<ShoppingLists session={session} />} />
      <Route path="/shopping-list/:id" element={<ShoppingListView session={session} />} />
      <Route path="/recipe/:id" element={<RecipeView />} />
      <Route path="/recipe/new" element={<RecipeEditor session={session} />} />
      <Route path="/recipe/:id/edit" element={<RecipeEditor session={session} />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Notices />
      <BrowserRouter>
        <AuthProvider>
          <Pages />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
