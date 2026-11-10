import { validateAndSanitizeInput } from '../guardrails/inputGuard.js';

/**
 * Previously guardrails/inputGuard.js was only ever called from
 * agents/contentAgent.js (the autonomous pipeline). The directly-exposed
 * endpoints (generate-article, generate-blog-title, generate-code) accepted
 * `prompt` completely unvalidated — no length cap, no prompt-injection
 * pattern check. Since those endpoints hit a real paid LLM per request,
 * that's both a cost/abuse risk and a prompt-injection gap.
 *
 * This middleware applies the same guard at the route level for any field
 * name you pass it, and rewrites req.body[field] to the sanitized value so
 * downstream controllers don't need to change.
 */
export const validateAIInput = (field = 'prompt') => (req, res, next) => {
  const raw = req.body?.[field];
  const result = validateAndSanitizeInput(raw);

  if (!result.isValid) {
    return res.status(400).json({ success: false, message: result.reason });
  }

  req.body[field] = result.sanitized;
  next();
};
