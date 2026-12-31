import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Session } from "@/lib/session";
import { api } from "@/starter/client";
import { withRecipes } from "@/lib/recipes";
import { parseShoppingIngredients } from "@/lib/shoppingIngredients";
import { useToast } from "@/hooks/use-toast";

interface MealPlan {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  created_at: string;
}

export const useMealPlanActions = (
  mealPlan: MealPlan | null,
  session: Session | null,
  mealPlanId: string
) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [preselectedDate, setPreselectedDate] = useState<string>("");
  const [preselectedMealType, setPreselectedMealType] = useState<string>("");

  const handleAddRecipe = (date?: string, mealType?: string) => {
    if (date && mealType) {
      setPreselectedDate(date);
      setPreselectedMealType(mealType);
    } else {
      setPreselectedDate("");
      setPreselectedMealType("");
    }
    setShowAddRecipeModal(true);
  };

  const handleCloseModal = () => {
    setShowAddRecipeModal(false);
    setPreselectedDate("");
    setPreselectedMealType("");
  };

  const handleGenerateShoppingList = async () => {
    try {
      if (!session?.user?.id || !mealPlan) throw new Error("Sign in and select a meal plan first.");
      // Get all meal plan items for this plan
      const { data: items, error: itemsError } = await api
        .from("meal_plan_items")
        .select("*")
        .eq("meal_plan_id", mealPlanId);

      if (itemsError) throw itemsError;

      const mealPlanItems = await withRecipes(items);
      if (mealPlanItems.length === 0) {
        toast({
          title: "No recipes",
          description: "Add some recipes to your meal plan first!",
          variant: "destructive",
        });
        return;
      }

      // Extract ingredients from all recipes and add to shopping list
      const ingredients: Array<{
        ingredient: string;
        quantity: string | null;
        unit: string | null;
        recipe_id: string;
      }> = [];

      for (const item of mealPlanItems) {
        const parsed = parseShoppingIngredients(item.recipes?.analysis);
        if (!parsed.length) throw new Error(`No readable ingredients for "${item.recipes?.title || "a recipe"}". Add an Ingredients list before retrying.`);
        ingredients.push(...parsed.map(ingredient => ({ ...ingredient, recipe_id: item.recipes.id })));
      }

      if (!ingredients.length) {
        toast({
          title: "No ingredients found",
          description: "Add recipes with an Ingredients section before generating a shopping list.",
          variant: "destructive",
        });
        return;
      }
      const { data: listId, error: listError } = await api.rpc("generate_shopping_list", {
        plan_id: mealPlanId,
        payload: { items: ingredients },
      });
      if (listError) throw listError;
      if (!listId) throw new Error("No shopping list was returned.");

      toast({
        title: "Success",
        description: "Shopping list generated successfully!",
      });

      navigate(`/shopping-list/${listId}`);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to generate shopping list: " + error.message,
        variant: "destructive",
      });
    }
  };

  return {
    showAddRecipeModal,
    preselectedDate,
    preselectedMealType,
    handleAddRecipe,
    handleCloseModal,
    handleGenerateShoppingList,
  };
};
