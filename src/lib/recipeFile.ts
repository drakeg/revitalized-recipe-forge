const MAX_FILE = 5_000_000;

/** Reads the text out of a recipe file in the browser, so the file itself is never uploaded. */
export async function readRecipeFile(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!["txt", "pdf", "doc", "docx"].includes(ext || "")) throw new Error("Unsupported file format. Please use PDF, DOC, DOCX, or TXT files.");
  if (file.size > MAX_FILE) throw new Error("That file is too large. Please paste the recipe text instead.");
  const raw = await file.text();
  if (ext === "txt") return raw.trim();
  // Basic: finds readable text, which works for simple documents but not compressed ones.
  const text = (raw.match(/[a-zA-Z0-9\s.,!?;:'"()-]+/g) || []).join(" ").replace(/\s+/g, " ").trim();
  if (text.length < 50) throw new Error("Could not read text from this file. Please copy and paste the recipe text instead.");
  return text;
}
