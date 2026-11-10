export const TOOLS = [
  {
    id: "summarize",
    label: "Summarize",
    icon: "📝",
    type: "text",
    systemPrompt: "Provide a concise, executive summary of the following text with key takeaways:"
  },
  {
    id: "explain",
    label: "Explain",
    icon: "💡",
    type: "text",
    systemPrompt: "Explain this concept in plain, simple terms with an illustrative real-world analogy:"
  },
  {
    id: "audit",
    label: "Audit Code",
    icon: "🛡️",
    type: "code",
    systemPrompt: "Analyze the following code for security vulnerabilities, logic bugs, and runtime inefficiencies:"
  },
  {
    id: "article",
    label: "Write Article",
    icon: "✍️",
    type: "text",
    systemPrompt: "Write an in-depth, well-structured technical article expanding on this premise:"
  },
  {
    id: "image",
    label: "Image Studio",
    icon: "🎨",
    type: "image",
    systemPrompt: ""
  }
];

export const detectContentType = (text) => {
  if (!text) return "text";
  const trimmed = text.trim();
  
  const codeIndicators = [/function\s*\(/, /const\s+\w+\s*=/, /import\s+.*from/, /def\s+\w+\(/, /class\s+\w+/, /[{}[\];]/];
  const codeMatches = codeIndicators.filter(regex => regex.test(trimmed)).length;
  return codeMatches >= 2 ? "audit" : "summarize";
};