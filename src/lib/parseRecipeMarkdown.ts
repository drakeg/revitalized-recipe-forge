import { parseShoppingIngredients, formatShoppingIngredient } from "./shoppingIngredients";
import { servingsLine, stripNutrition } from "./nutrition/recipe";
// This improved utility parses markdown returned by the backend into { title, servings, ingredients, instructions }. Nutrition is worked out separately, in nutrition/recipe.js.
// Now more robust to changes in markdown heading level and stray whitespace, and strips "Healthier" from titles.

export function parseRecipeMarkdown(result: string) {
  // Split into lines & clean up leading/trailing whitespace
  const lines = stripNutrition(result).split('\n').map(l => l.trim()).filter(line => line.length > 0);

  let title = "";
  let ingredients: string[] = [];
  let instructions: string[] = [];

  let section: "title" | "ingredients" | "instructions" | null = null;

  for (let i = 0; i < lines.length; ++i) {
    const line = lines[i];

    // Recognize section headings (robust to markdown levels)
    if (/^(?:#+\s*|\*\*)?ingredients?\s*:?(?:\*\*)?$/i.test(line)) {
      section = "ingredients";
      continue;
    }
    if (/^(?:#+\s*|\*\*)?(?:instructions?|directions?|method)\s*:?(?:\*\*)?$/i.test(line)) {
      section = "instructions";
      continue;
    }
    // Only treat first non-empty line (not a heading or a section) as the recipe title
    if ((i === 0 && !/^#+/.test(line)) || (/^#+\s+/.test(line) && !/^#+\s*(ingredients?|instructions?|nutrition)/i.test(line))) {
      if (!title && !/ingredients?|instructions?|nutrition/i.test(line)) {
        title = line.replace(/^#+\s*/, "");
        continue;
      }
    }

    // Parse section content
    if (section === "ingredients") {
      // Collect bullet, numbered, or plain lines till next heading
      if (/^[-*]\s+/.test(line)) {
        ingredients.push(line.replace(/^[-*]\s+/, ""));
      } else if (/^\d+\.\s+/.test(line)) {
        ingredients.push(line.replace(/^\d+\.\s+/, ""));
      } else if (line && !/^#+/.test(line) && !/\|/.test(line)) {
        ingredients.push(line);
      }
      continue;
    }
    if (section === "instructions") {
      // Numbered or plain
      // Filter out line/section breaks
      if (
        line === "---" ||
        /^-{3,}$/.test(line) || // "---" or similar
        /^\*{3,}$/.test(line)   // "***" or similar
      ) {
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        instructions.push(line.replace(/^\d+\.\s+/, ""));
      } else if (line && !/^#+/.test(line) && !/\|/.test(line)) {
        instructions.push(line);
      }
      continue;
    }
  }

  // Remove any "Healthier" prefix/casing in the title
  if (title && /^healthier\b.*$/i.test(title)) {
    title = title.replace(/^healthier\b\s*/i, "");
  }

  ingredients = parseShoppingIngredients(result).map(formatShoppingIngredient);

  return { title, servings: servingsLine(result), ingredients, instructions };
}
