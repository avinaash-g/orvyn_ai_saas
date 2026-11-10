const FORMAT_PRESETS = {
  CODE: (lang) => `
Mode: Code Generation
Target Language: ${lang}
Constraints:
- Return ONLY executable, standard multi-line code formatted with 2-space or 4-space indentation.
- Every statement and curly brace must occupy its own line. Never minify.
- Do NOT generate documentation blocks, Javadoc, summaries, or type catalogs.
- Maximum 1-2 comments only for non-obvious algorithmic decisions.
`,

  MARKDOWN_DOCUMENT: () => `
Mode: Markdown Documentation
Constraints:
- Return valid GitHub-Flavored Markdown only.
- Convert all itemized comparisons, matrices, and steps into Markdown tables with pipe columns (| Header | Header |).
- Use standard Markdown headings (##, ###). Do NOT emit HTML tags (<center>, <br>, <table>).
`
};

export const buildPrompt = ({ type, language = 'javascript', userTask, context = '' }) => {
  const preset = FORMAT_PRESETS[type] 
    ? FORMAT_PRESETS[type](language) 
    : FORMAT_PRESETS.MARKDOWN_DOCUMENT();

  return [
    { role: 'system', content: preset.trim() },
    ...(context ? [{ role: 'system', content: `Context:\n${context}` }] : []),
    { role: 'user', content: String(userTask).trim() }
  ];
};