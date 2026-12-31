
import { useState } from "react";
import { api } from "@/starter/client";
import { call } from "@/lib/server";
import { readRecipeFile } from "@/lib/recipeFile";
import { toast } from "@/hooks/use-toast";

export const useRecipeForm = (session?: any, onSubmit?: (data: { title: string; text: string; file: File | null; url: string }) => void) => {
  const [title, setTitle] = useState("");
  const [recipeText, setRecipeText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<React.ReactNode | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setAnalysis(null);

    try {
      const textToAnalyze = recipeText || (file ? await readRecipeFile(file) : "");

      if (textToAnalyze || url) {
        const { data, error: failed } = await call("analyze", { title, text: textToAnalyze, url });
        if (failed?.code === "too_long" || failed?.code === "too_big") {
          setError(
            <div className="space-y-2">
              <div>{failed.message}</div>
              <div className="text-xs text-muted-foreground">
                💡 <strong>Tip:</strong> Try copying just the recipe ingredients and instructions from your file and pasting them in the text area above.
              </div>
            </div>
          );
        } else if (failed) {
          setError(failed.message);
        } else {
          setAnalysis(data.result);
          setSubmitted(true);
          setRecipeText(data.extractedText || textToAnalyze);
        }
      } else {
        setError("Please provide recipe text, upload a file, or enter a recipe URL to analyze.");
      }
      
      setIsSubmitting(false);
      if (onSubmit) onSubmit({ title, text: recipeText, file, url });
    } catch (err: any) {
      console.error("Error in handleFormSubmit:", err);
      setIsSubmitting(false);
      setError(err.message || "Unexpected error while analyzing. Please try again.");
      setAnalysis(null);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setAnalysis(null);
    setError(null);
    setTitle("");
    setRecipeText("");
    setFile(null);
    setUrl("");
    setSaveSuccess(null);
  };

  const saveRecipe = async () => {
    if (saving || saveSuccess) return;
    if (!session?.user?.id) {
      toast({
        title: "Not Signed In",
        description: "You need to be signed in to save recipes.",
        variant: "destructive"
      });
      return;
    }

    if (!title || !analysis) {
      toast({
        title: "Missing Data",
        description: "Recipe title and analysis are required to save.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    setSaveSuccess(null);

    try {
      const insertData = {
        user_id: session.user.id,
        title,
        original_text: recipeText,
        analysis,
        source_url: url || null,
      };

      const { data, error: dbError } = await api
        .from("recipes")
        .insert([insertData])
        .select();

      setSaving(false);
      
      if (dbError) {
        setSaveSuccess(null);
        toast({
          title: "Save Failed",
          description: dbError.message,
          variant: "destructive"
        });
      } else {
        setSaveSuccess("Recipe saved to your Recipe Book!");
        toast({
          title: "Recipe Saved",
          description: "Recipe added to your personal Recipe Book.",
          variant: "default"
        });
      }
    } catch (err: any) {
      setSaving(false);
      setSaveSuccess(null);
      toast({
        title: "Save Failed",
        description: "An unexpected error occurred while saving.",
        variant: "destructive"
      });
    }
  };

  return {
    title,
    setTitle,
    recipeText,
    setRecipeText,
    file,
    setFile,
    url,
    setUrl,
    isSubmitting,
    analysis,
    error,
    submitted,
    saving,
    saveSuccess,
    handleFormSubmit,
    resetForm,
    saveRecipe
  };
};
