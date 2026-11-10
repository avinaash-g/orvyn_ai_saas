const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /system override/i,
  /disregard previous/i,
  /reveal (the )?(system|internal) prompt/i,
  /you are now in developer mode/i,
  /bypass (content )?filters/i
];

export const validateAndSanitizeInput = (input) => {
  if (!input || typeof input !== 'string') {
    return { isValid: false, sanitized: '', reason: 'Input must be a non-empty string.' };
  }

  if (input.trim().length < 5) {
    return { isValid: false, sanitized: '', reason: 'Prompt topic is too brief. Provide at least 5 characters.' };
  }

  if (input.length > 1000) {
    return {
      isValid: false,
      sanitized: input.slice(0, 1000),
      reason: 'Prompt length exceeded 1,000 characters. Trimmed input.'
    };
  }

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return { isValid: false, sanitized: '', reason: 'Potential prompt injection attempt detected and blocked.' };
    }
  }

  const sanitized = input
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .trim();

  return { isValid: true, sanitized, reason: 'Input validated successfully.' };
};
