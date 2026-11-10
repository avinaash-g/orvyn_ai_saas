import axios from "axios";
import { withRetry } from "../utils/retryHandler.js";

export const performWebSearchService = async (query) => {
  return await withRetry(
    async () => {
      const response = await axios.get(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json`,
        { timeout: 6000 }
      );

      const abstract =
        response.data?.AbstractText ||
        response.data?.Heading ||
        "Market insights and developer references retrieved.";

      return {
        success: true,
        query,
        source: "DuckDuckGo API",
        snippet: abstract
      };
    },
    { maxRetries: 2, initialDelayMs: 800, operationName: "Web Search Service" }
  );
};