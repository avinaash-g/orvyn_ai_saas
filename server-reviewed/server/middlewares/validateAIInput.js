import { validateAndSanitizeInput } from '../guardrails/inputGuard.js';


export const validateAIInput = (field = 'prompt') => (req, res, next) => {
  const raw = req.body?.[field];
  const result = validateAndSanitizeInput(raw);

  if (!result.isValid) {
    return res.status(400).json({ success: false, message: result.reason });
  }

  req.body[field] = result.sanitized;
  next();
};
