import axios from "axios";
import { v2 as cloudinary } from "cloudinary";
import { withRetry } from "../utils/retryHandler.js";

export const generateImageService = async (prompt) => {
  const cleanSubject = prompt
    .replace(/["'{}[\]]/g, "")
    .replace(/^(launch campaign|impactful campaign with|powering the future:?)/i, "")
    .trim()
    .slice(0, 80);

  const enhancedPrompt = encodeURIComponent(
    `${cleanSubject}, smart technology product photography, clean modern studio lighting, 8k render`
  );

  return await withRetry(
    async () => {
      const seed = Math.floor(Math.random() * 90000) + 1000;
      const imageUrl = `https://image.pollinations.ai/prompt/${enhancedPrompt}?width=800&height=800&nologo=true&seed=${seed}&model=turbo`;

      const { data } = await axios.get(imageUrl, {
        responseType: "arraybuffer",
        timeout: 14000
      });

      const base64Image = `data:image/png;base64,${Buffer.from(data, "binary").toString("base64")}`;

      const uploadRes = await cloudinary.uploader.upload(base64Image, {
        folder: "quick-ai-creations"
      });

      return {
        success: true,
        url: uploadRes.secure_url
      };
    },
    { maxRetries: 2, initialDelayMs: 1000, operationName: "Image Service Generation" }
  );
};