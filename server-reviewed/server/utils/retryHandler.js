export const withRetry = async (fn, options = {}) => {
  const {
    maxRetries = 3,
    initialDelayMs = 1000,
    backoffFactor = 2,
    operationName = 'Async Operation'
  } = options;

  let lastError;
  let delay = initialDelayMs;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      console.warn(`⚠ [${operationName}] Attempt ${attempt}/${maxRetries} failed: ${error.message}`);

      if (attempt < maxRetries) {
        const jitter = Math.random() * 200;
        const totalDelay = delay + jitter;

        console.log(`⏳ Waiting ${(totalDelay / 1000).toFixed(2)}s before retry...`);

        await new Promise((resolve) => setTimeout(resolve, totalDelay));
        delay *= backoffFactor;
      }
    }
  }

  throw new Error(`[${operationName}] Failed after ${maxRetries} attempts: ${lastError.message}`);
};