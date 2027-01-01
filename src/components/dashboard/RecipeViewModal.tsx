
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { stripNutrition } from "@/lib/nutrition/recipe";
import NutritionFacts from "@/components/NutritionFacts";
import { parseRecipeMarkdown } from "@/lib/parseRecipeMarkdown";
import RecipeReviews from "@/components/rating/RecipeReviews";

interface Recipe {
  id: string;
  title: string;
  analysis: string | null;
  created_at: string;
  updated_at: string;
}

interface RecipeViewModalProps {
  recipe: Recipe | null;
  isOpen: boolean;
  onClose: () => void;
  session?: any;
}

const RecipeViewModal: React.FC<RecipeViewModalProps> = ({
  recipe,
  isOpen,
  onClose,
  session,
}) => {
  if (!recipe || !recipe.analysis) return null;

  const { title, servings, ingredients, instructions } = parseRecipeMarkdown(recipe.analysis);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl text-emerald-800">
            {recipe.title}
          </DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="recipe" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="recipe">Recipe</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>
          
          <TabsContent value="recipe" className="space-y-6 mt-6">
            {!ingredients.length && !instructions.length && <pre className="whitespace-pre-wrap font-sans text-sm">{stripNutrition(recipe.analysis)}</pre>}
            {servings && <p className="text-emerald-700">{servings}</p>}
            {/* Ingredients */}
            {ingredients.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold mb-3 text-green-900">Ingredients</h3>
                <ul className="list-disc ml-6 text-green-800 space-y-1">
                  {ingredients.map((ingredient, i) => (
                    <li key={i}>{ingredient}</li>
                  ))}
                </ul>
              </section>
            )}

            {/* Instructions */}
            {instructions.length > 0 && (
              <section>
                <h3 className="text-xl font-semibold mb-3 text-yellow-900">Instructions</h3>
                <ol className="list-decimal ml-6 text-yellow-900 space-y-2">
                  {instructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </section>
            )}

            <NutritionFacts text={recipe.analysis} />
          </TabsContent>
          
          <TabsContent value="reviews" className="mt-6">
            <RecipeReviews recipeId={recipe.id} session={session} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default RecipeViewModal;
