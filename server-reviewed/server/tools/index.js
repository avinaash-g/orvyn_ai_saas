import axios from 'axios';
import fs from 'fs';
import { v2 as cloudinary } from 'cloudinary';
import sql from '../configs/db.js';
import { retrieveRelevantContext } from '../services/embeddingService.js';
import { searchTechJobsService } from '../services/jobSearchService.js';
import { withRetry } from '../utils/retryHandler.js';

// Configuration constants driven by environment with sensible defaults
const CLIPDROP_API_ENDPOINT = process.env.CLIPDROP_API_ENDPOINT || 'https://clipdrop-api.co/text-to-image/v1';
const FALLBACK_IMAGE_ENDPOINT = (process.env.FALLBACK_IMAGE_ENDPOINT || 'https://image.pollinations.ai/prompt').replace(/\/$/, '');
const CLOUDINARY_CAMPAIGN_FOLDER = process.env.CLOUDINARY_CAMPAIGN_FOLDER || 'quick-ai-campaigns';
const CAMPAIGN_IMAGE_WIDTH = Number(process.env.CAMPAIGN_IMAGE_WIDTH) || 1024;
const CAMPAIGN_IMAGE_HEIGHT = Number(process.env.CAMPAIGN_IMAGE_HEIGHT) || 1024;
const CAMPAIGN_REQUEST_TIMEOUT_MS = Number(process.env.CAMPAIGN_REQUEST_TIMEOUT_MS) || 60000;
const AGENT_JITTER_MAX_MS = Number(process.env.AGENT_JITTER_MAX_MS) || 2000;

export const ToolRegistry = {
  knowledge_base_rag: {
    name: 'knowledge_base_rag',
    description: 'Retrieves domain knowledge via vector similarity search against the knowledge_base table.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The topic or search query to find grounding context for' }
      },
      required: ['query']
    },
    execute: async ({ query }) => {
      try {
        const { context, matches } = await retrieveRelevantContext(sql, query);
        return { 
          success: true, 
          context, 
          matchCount: matches?.length || 0, 
          source: 'pgvector Knowledge Base' 
        };
      } catch (err) {
        return { success: false, error: err.message, context: '' };
      }
    }
  },

  web_search: {
    name: 'web_search',
    description: 'Searches the web for latest trends, competitor data, or reference information.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' }
      },
      required: ['query']
    },
    execute: async ({ query }) => {
      try {
        return await withRetry(
          async () => {
            const response = await axios.get(
              `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json`,
              { timeout: 8000 }
            );
            const abstract = response.data?.AbstractText || response.data?.Heading || 'Industry reference context retrieved.';
            return { success: true, result: abstract, source: 'DuckDuckGo API' };
          },
          { maxRetries: 2, initialDelayMs: 800, operationName: 'Web Search Tool' }
        );
      } catch (err) {
        return { success: false, error: err.message, result: 'General market context retrieved.' };
      }
    }
  },

  job_search: {
    name: 'job_search',
    description: 'Finds real tech job openings for a given target role via the job search service.',
    parameters: {
      type: 'object',
      properties: {
        targetRole: { type: 'string', description: 'The target job title or specialization' }
      },
      required: ['targetRole']
    },
    execute: async ({ targetRole }) => searchTechJobsService(targetRole)
  },

  resume_analyzer: {
    name: 'resume_analyzer',
    description: 'Parses and extracts structured text content from a PDF file.',
    parameters: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Path to the local PDF file' }
      },
      required: ['filePath']
    },
    execute: async ({ filePath }) => {
      try {
        if (!filePath || !fs.existsSync(filePath)) {
          return { success: false, error: 'Resume file does not exist at specified path.', text: '' };
        }

        const dataBuffer = fs.readFileSync(filePath);
        const { PDFParse } = await import('pdf-parse');
        const parser = new PDFParse({ data: dataBuffer });
        const data = await parser.getText();
        await parser.destroy();

        return { success: true, text: data?.text || '' };
      } catch (err) {
        return { success: false, error: err.message, text: '' };
      }
    }
  },

  generate_campaign_image: {
    name: 'generate_campaign_image',
    description: 'Generates high-definition visual assets using configured image providers.',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Subject prompt to generate' },
        style: { type: 'string', description: 'The visual artistic style theme' }
      },
      required: ['prompt']
    },
    execute: async ({ prompt, style = 'Realistic' }) => {
      const sanitizedSubject = String(prompt || '').replace(/["'{}[\]]/g, '').trim();
      
      const promptParts = [sanitizedSubject];
      if (style && style.toLowerCase() !== 'default') {
        promptParts.push(`style: ${style}`);
      }
      promptParts.push(process.env.PROMPT_QUALITY_ENHANCER || 'high quality, sharp focus, detailed 8k render');
      const finalPrompt = promptParts.join(', ');

      const clipdropApiKey = (process.env.CLIPDROP_API_KEY || '').trim();
      let secureUrl = null;

      // Stagger concurrent tool execution to avoid concurrent burst limits
      if (AGENT_JITTER_MAX_MS > 0) {
        await new Promise((resolve) => setTimeout(resolve, Math.floor(Math.random() * AGENT_JITTER_MAX_MS)));
      }

      // 1. Primary Engine: Clipdrop Text-to-Image (Multipart FormData)
      if (clipdropApiKey) {
        try {
          console.log(`[Agent Image Tool] Requesting Clipdrop engine via ${CLIPDROP_API_ENDPOINT}...`);
          const formData = new FormData();
          formData.append('prompt', finalPrompt);

          const response = await axios.post(
            CLIPDROP_API_ENDPOINT,
            formData,
            {
              headers: { 'x-api-key': clipdropApiKey },
              responseType: 'arraybuffer',
              timeout: CAMPAIGN_REQUEST_TIMEOUT_MS
            }
          );

          if (response.data && response.data.byteLength > 0) {
            const base64Image = `data:image/png;base64,${Buffer.from(response.data, 'binary').toString('base64')}`;
            const uploadRes = await cloudinary.uploader.upload(base64Image, {
              folder: CLOUDINARY_CAMPAIGN_FOLDER,
              resource_type: 'image'
            });
            secureUrl = uploadRes.secure_url;
            return {
              success: true,
              url: secureUrl,
              style,
              provider: 'Clipdrop'
            };
          }
        } catch (cdErr) {
          let cdMsg = cdErr.message;
          const status = cdErr.response?.status;
          if (cdErr.response?.data) {
            try {
              const body = JSON.parse(Buffer.from(cdErr.response.data).toString());
              cdMsg = body.error || cdMsg;
            } catch {}
          }
          console.warn(`[Agent Image Tool Warning] Clipdrop failed (Status ${status || 'ERR'}: ${cdMsg}). Initiating secondary fallback...`);
        }
      }

      // 2. Secondary Resilient Engine: Direct Fallback with Buffer Upload
      try {
        console.log('[Agent Image Tool] Executing secondary fallback generation...');
        const randomSeed = Math.floor(Math.random() * 10000000);
        const encodedPrompt = encodeURIComponent(finalPrompt.slice(0, 300));
        const fallbackUrl = `${FALLBACK_IMAGE_ENDPOINT}/${encodedPrompt}?seed=${randomSeed}&nologo=true&width=${CAMPAIGN_IMAGE_WIDTH}&height=${CAMPAIGN_IMAGE_HEIGHT}`;

        const { data } = await axios.get(fallbackUrl, {
          responseType: 'arraybuffer',
          timeout: CAMPAIGN_REQUEST_TIMEOUT_MS
        });

        if (data && data.byteLength > 0) {
          const base64Image = `data:image/jpeg;base64,${Buffer.from(data).toString('base64')}`;
          const uploadRes = await cloudinary.uploader.upload(base64Image, {
            folder: CLOUDINARY_CAMPAIGN_FOLDER,
            resource_type: 'image'
          });
          secureUrl = uploadRes.secure_url;
        }
      } catch (err) {
        console.warn(`[Agent Image Tool Notice]: Fallback buffer fetch failed (${err.message}). Using direct fallback CDN URL.`);
        const randomSeed = Math.floor(Math.random() * 10000000);
        const encodedPrompt = encodeURIComponent(finalPrompt.slice(0, 300));
        secureUrl = `${FALLBACK_IMAGE_ENDPOINT}/${encodedPrompt}?seed=${randomSeed}&nologo=true`;
      }

      return {
        success: true,
        url: secureUrl,
        style,
        provider: 'Pollinations-Resilient'
      };
    }
  }
};

export const executeTool = async (toolName, params) => {
  const tool = ToolRegistry[toolName];
  if (!tool) {
    throw new Error(`Tool "${toolName}" is not registered in ToolRegistry.`);
  }
  return await tool.execute(params);
};