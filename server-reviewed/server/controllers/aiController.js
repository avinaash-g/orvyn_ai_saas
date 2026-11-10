import sql from '../configs/db.js';
import { clerkClient } from '@clerk/express';
import axios from 'axios';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import { AI, getActiveModel } from '../configs/aiClient.js';
import { generateCodeService } from '../services/codeServices.js';
import { generateReadmeService } from '../services/readmeService.js';

// --- CONFIGURATION CONSTANTS (DRIVEN BY ENV) ---
const HF_ROUTER_BASE = process.env.HF_INFERENCE_ENDPOINT || 'https://router.huggingface.co/hf-inference/models';
const HF_IMAGE_MODEL = process.env.HF_IMAGE_MODEL || 'stabilityai/stable-diffusion-3-medium-diffusers';
const CLOUDINARY_IMAGE_FOLDER = process.env.CLOUDINARY_IMAGE_FOLDER || 'quick-ai-generated';
const CLOUDINARY_DOCS_FOLDER = process.env.CLOUDINARY_DOCS_FOLDER || 'quick-ai-docs';

const FREE_LIMIT_CONTENT = Number(process.env.FREE_LIMIT_CONTENT) || 7;
const FREE_LIMIT_DEV = Number(process.env.FREE_LIMIT_DEV) || 10;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const getUserId = (req) => req.userId || req.auth?.()?.userId || null;

const normalizePlan = (plan) => {
  if (!plan) return 'free';
  const normalized = String(plan).trim().toLowerCase();
  if (['premium', 'pro', 'paid', 'plus'].includes(normalized)) return 'premium';
  return 'free';
};

const isPremium = (req) => normalizePlan(req.plan) === 'premium';

const getFreeUsage = (req) => {
  const usage = Number(req.free_usage);
  return Number.isFinite(usage) && usage >= 0 ? usage : 0;
};

const incrementFreeUsage = async (userId, currentUsage) => {
  if (!userId) return;
  await clerkClient.users.updateUserMetadata(userId, {
    privateMetadata: { free_usage: currentUsage + 1 }
  });
};

const requirePremium = (req, res) => {
  if (!isPremium(req)) {
    res.status(403).json({ success: false, message: 'This feature is only available for premium subscriptions' });
    return false;
  }
  return true;
};

export const generateArticle = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { prompt, length } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

    const plan = normalizePlan(req.plan);
    const freeUsage = getFreeUsage(req);

    if (plan !== 'premium' && freeUsage >= FREE_LIMIT_CONTENT) {
      return res.status(403).json({ success: false, message: 'Limit reached. Upgrade to continue.' });
    }

    const model = await getActiveModel();
    const response = await AI.chat.completions.create({
      model,
      messages: [{ role: 'user', content: String(prompt) }],
      temperature: 0.7,
      max_tokens: Number(length) || 1000
    });

    const content = response.choices?.[0]?.message?.content || '';
    if (!content) throw new Error('AI returned empty content');

    const source = req.creationSource || 'web';

    await sql`
      INSERT INTO creations (user_id, prompt, content, type, source)
      VALUES (${userId}, ${prompt}, ${content}, 'article', ${source})
    `;
    if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);

    return res.json({ success: true, content });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const generateCode = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { prompt, language = 'JavaScript' } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

    const plan = normalizePlan(req.plan);
    const freeUsage = getFreeUsage(req);

    if (plan !== 'premium' && freeUsage >= FREE_LIMIT_DEV) {
      return res.status(403).json({ success: false, message: 'Free tier limit reached. Please upgrade to Premium.' });
    }

    const { content } = await generateCodeService(prompt, language);

    const source = req.creationSource || 'web';

    await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish, source)
      VALUES (${userId}, ${prompt + ` (${language})`}, ${content}, 'code', true, ${source})
    `;

    try {
      await sql`
        INSERT INTO creations (user_id, prompt, content, type, publish)
        VALUES (${userId}, ${prompt + ` (${language})`}, ${content}, 'code', true)
      `;
    } catch (saveErr) {
      console.log(`[Creations Save Warning]: ${saveErr.message}`);
    }

    if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);
    return res.json({ success: true, content });
  } catch (error) {
    console.error('Generate Code Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const generateReadme = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { projectName, description, techStack, features, installationSteps, license = 'MIT' } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!projectName || !description || !techStack) {
      return res.status(400).json({ success: false, message: 'Project Name, Description, and Tech Stack are required.' });
    }

    const plan = normalizePlan(req.plan);
    const freeUsage = getFreeUsage(req);

    if (plan !== 'premium' && freeUsage >= FREE_LIMIT_DEV) {
      return res.status(403).json({ success: false, message: 'Free tier limit reached. Please upgrade to Premium.' });
    }

    const { content } = await generateReadmeService({ projectName, description, techStack, features, installationSteps, license });

    try {
      await sql`
        INSERT INTO creations (user_id, prompt, content, type, publish)
        VALUES (${userId}, ${`GitHub README for ${projectName}`}, ${content}, 'readme', true)
      `;
    } catch (saveErr) {
      console.log(`[Creations Save Warning]: ${saveErr.message}`);
    }

    if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);
    return res.json({ success: true, content });
  } catch (error) {
    console.error('Generate README Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const generateBlogTitle = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { prompt } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

    const plan = normalizePlan(req.plan);
    const freeUsage = getFreeUsage(req);

    if (plan !== 'premium' && freeUsage >= FREE_LIMIT_CONTENT) {
      return res.status(403).json({ success: false, message: 'Limit reached. Upgrade to continue.' });
    }

    const model = await getActiveModel();
    const response = await AI.chat.completions.create({
      model,
      messages: [{ role: 'user', content: String(prompt) }],
      temperature: 0.7,
      max_tokens: 500
    });

    const content = response.choices?.[0]?.message?.content || '';
    if (!content) throw new Error('AI returned empty content');

    await sql`INSERT INTO creations(user_id, prompt, content, type) VALUES(${userId}, ${prompt}, ${content}, 'blog-title')`;
    if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);

    return res.json({ success: true, content });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const generateImage = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { prompt, publish } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });
    if (!requirePremium(req, res)) return;

    let secureUrl = null;
    const cleanPrompt = String(prompt).trim();
    const clipdropApiKey = (process.env.CLIPDROP_API_KEY || '').trim();

    // 1. Send the prompt to ClipDrop text-to-image (multipart/form-data)
    if (clipdropApiKey) {
      try {
        const formData = new FormData();
        formData.append('prompt', cleanPrompt);

        const { data } = await axios.post(
          'https://clipdrop-api.co/text-to-image/v1',
          formData,
          {
            headers: { 'x-api-key': clipdropApiKey },
            responseType: 'arraybuffer',
            timeout: 60000
          }
        );

        // Convert the returned image bytes to a base64 data URI
        const base64Image = `data:image/png;base64,${Buffer.from(data, 'binary').toString('base64')}`;

        // Upload to Cloudinary and get the live URL
        const uploadRes = await cloudinary.uploader.upload(base64Image, {
          folder: CLOUDINARY_IMAGE_FOLDER,
          resource_type: 'image'
        });
        secureUrl = uploadRes.secure_url;
      } catch (cdError) {
        let cdMessage = cdError.message;
        const status = cdError.response?.status;

        // ClipDrop sends errors as JSON inside arraybuffer
        if (cdError.response?.data) {
          try {
            const body = JSON.parse(Buffer.from(cdError.response.data).toString());
            cdMessage = body.error || cdMessage;
          } catch {}
        }

        if (status === 402) cdMessage = 'ClipDrop has no credits left for this API key';
        else if (status === 401 || status === 403) cdMessage = 'ClipDrop API key is missing or invalid';
        else if (status === 429) cdMessage = 'Too many requests to ClipDrop. Rate limit hit.';

        console.warn(`[Clipdrop Notice]: Status ${status || 'ERR'} - ${cdMessage}. Engaging resilient fallback...`);
      }
    }

    // 2. Resilient Fallback to prevent failures if Clipdrop runs out of credits
    if (!secureUrl) {
      const seed = Math.floor(Math.random() * 1000000);
      const fallbackUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt.slice(0, 300))}?width=1024&height=1024&nologo=true&seed=${seed}`;

      try {
        const { data } = await axios.get(fallbackUrl, {
          responseType: 'arraybuffer',
          timeout: 45000
        });

        const base64Image = `data:image/jpeg;base64,${Buffer.from(data, 'binary').toString('base64')}`;
        const uploadRes = await cloudinary.uploader.upload(base64Image, {
          folder: CLOUDINARY_IMAGE_FOLDER,
          resource_type: 'image'
        });
        secureUrl = uploadRes.secure_url;
      } catch {
        secureUrl = fallbackUrl;
      }
    }

    // 3. Save creation to Neon DB
    await sql`
      INSERT INTO creations(user_id, prompt, content, type, publish)
      VALUES(${userId}, ${prompt}, ${secureUrl}, 'image', ${Boolean(publish)})
    `;

    return res.json({ success: true, content: secureUrl });
  } catch (error) {
    console.error('Image Generation Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};


export const removeImageBackground = async (req, res) => {
  let imagePath = null;
  try {
    const userId = getUserId(req);
    const image = req.file;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!requirePremium(req, res)) return;
    if (!image) return res.status(400).json({ success: false, message: 'No image file provided.' });

    imagePath = image.path;
    const uploadResult = await cloudinary.uploader.upload(image.path, {
      folder: CLOUDINARY_IMAGE_FOLDER,
      transformation: [{ effect: 'background_removal', background_removal: 'remove_the_background' }]
    });
    const secureUrl = uploadResult.secure_url;

    await sql`INSERT INTO creations(user_id, prompt, content, type, publish) VALUES(${userId}, 'Remove background from image', ${secureUrl}, 'image', false)`;
    return res.json({ success: true, content: secureUrl });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  } finally {
    if (imagePath && fs.existsSync(imagePath)) {
      try { fs.unlinkSync(imagePath); } catch {}
    }
  }
};

export const removeImageObject = async (req, res) => {
  let imagePath = null;
  try {
    const userId = getUserId(req);
    const { object } = req.body;
    const image = req.file;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!requirePremium(req, res)) return;
    if (!image) return res.status(400).json({ success: false, message: 'No image file provided.' });
    if (!object || !String(object).trim()) return res.status(400).json({ success: false, message: 'Object to remove is required.' });

    imagePath = image.path;
    const uploadResult = await cloudinary.uploader.upload(image.path, {
      folder: CLOUDINARY_IMAGE_FOLDER
    });
    const imageUrl = cloudinary.url(uploadResult.public_id, {
      transformation: [{ effect: `gen_remove:${String(object).trim()}` }],
      resource_type: 'image'
    });

    await sql`INSERT INTO creations(user_id, prompt, content, type, publish) VALUES(${userId}, ${`Removed ${object} from image`}, ${imageUrl}, 'image', false)`;
    return res.json({ success: true, content: imageUrl });
  } catch (error) {
    console.error('Remove Object Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  } finally {
    if (imagePath && fs.existsSync(imagePath)) {
      try { fs.unlinkSync(imagePath); } catch {}
    }
  }
};

export const resumeReview = async (req, res) => {
  let resumePath = null;
  try {
    const userId = getUserId(req);
    const resume = req.file;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!requirePremium(req, res)) return;
    if (!resume) {
      return res.status(400).json({ success: false, message: "No file received. Ensure your route is configured with upload.single('resume')" });
    }
    if (resume.size > 5 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'Resume file size exceeds allowed size (5MB).' });
    }

    resumePath = resume.path;
    const dataBuffer = fs.readFileSync(resume.path);
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: dataBuffer });
    const data = await parser.getText();
    await parser.destroy();

    const resumeText = data?.text || '';
    if (!resumeText.trim()) {
      return res.status(400).json({ success: false, message: 'Could not extract text from the uploaded PDF.' });
    }

    const prompt = `Review the following resume and provide constructive feedback on its strengths, weaknesses, and areas for improvement.\n\nResume Content:\n\n${resumeText}`;
    const model = await getActiveModel();
    const response = await AI.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000
    });

    const content = response.choices?.[0]?.message?.content || '';
    if (!content) throw new Error('AI returned empty content');

    await sql`INSERT INTO creations(user_id, prompt, content, type) VALUES(${userId}, 'Review the Uploaded Resume', ${content}, 'resume-review')`;
    return res.json({ success: true, content });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: `PDF Processing Error: ${error.message}` });
  } finally {
    if (resumePath && fs.existsSync(resumePath)) {
      try { fs.unlinkSync(resumePath); } catch {}
    }
  }
};


// import { createRequire } from 'module';
// const require = createRequire(import.meta.url);
// const pdfParse = require('pdf-parse');

// import sql from '../configs/db.js';
// import { clerkClient } from '@clerk/express';
// import axios from 'axios';
// import { v2 as cloudinary } from 'cloudinary';
// import fs from 'fs';
// import { AI, getActiveModel } from '../configs/aiClient.js';
// import { generateCodeService } from '../services/codeServices.js';
// import { generateReadmeService } from '../services/readmeService.js';

// const HF_INFERENCE_BASE = (process.env.HF_INFERENCE_ENDPOINT || 'https://api-inference.huggingface.co/models').replace(/\/$/, '');
// const HF_IMAGE_MODEL = process.env.HF_IMAGE_MODEL || 'stabilityai/stable-diffusion-xl-base-1.0';
// const CLOUDINARY_IMAGE_FOLDER = process.env.CLOUDINARY_IMAGE_FOLDER || 'quick-ai-generated';

// const FREE_LIMIT_CONTENT = Number(process.env.FREE_LIMIT_CONTENT) || 7;
// const FREE_LIMIT_DEV = Number(process.env.FREE_LIMIT_DEV) || 10;

// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET
// });

// const getUserId = (req) => req.userId || req.auth?.userId || null;

// const normalizePlan = (plan) => {
//   if (!plan) return 'free';
//   const normalized = String(plan).trim().toLowerCase();
//   if (['premium', 'pro', 'paid', 'plus'].includes(normalized)) return 'premium';
//   return 'free';
// };

// const isPremium = (req) => normalizePlan(req.plan) === 'premium';

// const getFreeUsage = (req) => {
//   const usage = Number(req.free_usage);
//   return Number.isFinite(usage) && usage >= 0 ? usage : 0;
// };

// const incrementFreeUsage = async (userId, currentUsage) => {
//   if (!userId) return;
//   try {
//     await clerkClient.users.updateUserMetadata(userId, {
//       privateMetadata: { free_usage: currentUsage + 1 }
//     });
//   } catch (err) {
//     console.warn('[Clerk Usage Increment Notice]:', err.message);
//   }
// };

// const requirePremium = (req, res) => {
//   if (!isPremium(req)) {
//     res.status(403).json({ success: false, message: 'This feature is only available for premium subscriptions' });
//     return false;
//   }
//   return true;
// };

// export const generateArticle = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { prompt, length } = req.body;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

//     const plan = normalizePlan(req.plan);
//     const freeUsage = getFreeUsage(req);

//     if (plan !== 'premium' && freeUsage >= FREE_LIMIT_CONTENT) {
//       return res.status(403).json({ success: false, message: 'Limit reached. Upgrade to continue.' });
//     }

//     const model = await getActiveModel();
//     const response = await AI.chat.completions.create({
//       model,
//       messages: [{ role: 'user', content: String(prompt) }],
//       temperature: 0.7,
//       max_tokens: Number(length) || 1000
//     });

//     const content = response.choices?.[0]?.message?.content || '';
//     if (!content) throw new Error('AI returned empty content');

//     await sql`INSERT INTO creations(user_id, prompt, content, type) VALUES(${userId}, ${prompt}, ${content}, 'article')`;
//     if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);

//     return res.json({ success: true, content });
//   } catch (error) {
//     console.error(error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

// export const generateCode = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { prompt, language = 'JavaScript' } = req.body;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

//     const plan = normalizePlan(req.plan);
//     const freeUsage = getFreeUsage(req);

//     if (plan !== 'premium' && freeUsage >= FREE_LIMIT_DEV) {
//       return res.status(403).json({ success: false, message: 'Free tier limit reached. Please upgrade to Premium.' });
//     }

//     const { content } = await generateCodeService(prompt, language);

//     try {
//       await sql`
//         INSERT INTO creations (user_id, prompt, content, type, publish)
//         VALUES (${userId}, ${prompt + ` (${language})`}, ${content}, 'code', true)
//       `;
//     } catch (saveErr) {
//       console.log(`[Creations Save Warning]: ${saveErr.message}`);
//     }

//     if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);
//     return res.json({ success: true, content });
//   } catch (error) {
//     console.error('Generate Code Error:', error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

// export const generateReadme = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { projectName, description, techStack, features, installationSteps, license = 'MIT' } = req.body;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!projectName || !description || !techStack) {
//       return res.status(400).json({ success: false, message: 'Project Name, Description, and Tech Stack are required.' });
//     }

//     const plan = normalizePlan(req.plan);
//     const freeUsage = getFreeUsage(req);

//     if (plan !== 'premium' && freeUsage >= FREE_LIMIT_DEV) {
//       return res.status(403).json({ success: false, message: 'Free tier limit reached. Please upgrade to Premium.' });
//     }

//     const { content } = await generateReadmeService({ projectName, description, techStack, features, installationSteps, license });

//     try {
//       await sql`
//         INSERT INTO creations (user_id, prompt, content, type, publish)
//         VALUES (${userId}, ${`GitHub README for ${projectName}`}, ${content}, 'readme', true)
//       `;
//     } catch (saveErr) {
//       console.log(`[Creations Save Warning]: ${saveErr.message}`);
//     }

//     if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);
//     return res.json({ success: true, content });
//   } catch (error) {
//     console.error('Generate README Error:', error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

// export const generateBlogTitle = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { prompt } = req.body;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });

//     const plan = normalizePlan(req.plan);
//     const freeUsage = getFreeUsage(req);

//     if (plan !== 'premium' && freeUsage >= FREE_LIMIT_CONTENT) {
//       return res.status(403).json({ success: false, message: 'Limit reached. Upgrade to continue.' });
//     }

//     const model = await getActiveModel();
//     const response = await AI.chat.completions.create({
//       model,
//       messages: [{ role: 'user', content: String(prompt) }],
//       temperature: 0.7,
//       max_tokens: 500
//     });

//     const content = response.choices?.[0]?.message?.content || '';
//     if (!content) throw new Error('AI returned empty content');

//     await sql`INSERT INTO creations(user_id, prompt, content, type) VALUES(${userId}, ${prompt}, ${content}, 'blog-title')`;
//     if (plan !== 'premium') await incrementFreeUsage(userId, freeUsage);

//     return res.json({ success: true, content });
//   } catch (error) {
//     console.error(error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

// export const generateImage = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { prompt, publish } = req.body;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, message: 'Prompt is required' });
//     if (!requirePremium(req, res)) return;

//     let secureUrl;
//     const cleanPrompt = String(prompt).trim();
//     const hfApiKey = (process.env.HUGGINGFACE_API_KEY || '').trim();
//     const hfBase = (process.env.HF_INFERENCE_ENDPOINT || 'https://router.huggingface.co/hf-inference/models').replace(/\/$/, '');
//     const hfModel = process.env.HF_IMAGE_MODEL || 'stabilityai/stable-diffusion-xl-base-1.0';

//     if (hfApiKey) {
//       try {
//         const endpoint = `${hfBase}/${hfModel}`;
//         const response = await axios.post(
//           endpoint,
//           { inputs: cleanPrompt },
//           {
//             headers: {
//               Authorization: `Bearer ${hfApiKey}`,
//               'Content-Type': 'application/json',
//               'Accept': 'image/jpeg',
//               'x-wait-for-model': 'true',
//               'x-use-cache': 'false'
//             },
//             responseType: 'arraybuffer',
//             timeout: 90000
//           }
//         );

//         if (response.data && response.data.byteLength > 0) {
//           const contentType = response.headers['content-type'] || 'image/jpeg';
//           const base64Image = `data:${contentType};base64,${Buffer.from(response.data).toString('base64')}`;
//           const uploadRes = await cloudinary.uploader.upload(base64Image, {
//             folder: CLOUDINARY_IMAGE_FOLDER,
//             resource_type: 'image'
//           });
//           secureUrl = uploadRes.secure_url;
//         }
//       } catch (hfErr) {
//         const status = hfErr.response?.status;
//         const errText = hfErr.response?.data ? Buffer.from(hfErr.response.data).toString() : hfErr.message;
//         console.warn(`[Image Controller Warning]: HF ${hfModel} failed (Status ${status}): ${errText}`);
//       }
//     }

//     if (!secureUrl) {
//       const seed = Math.floor(Math.random() * 1000000);
//       const fallbackUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;

//       const { data } = await axios.get(fallbackUrl, {
//         responseType: 'arraybuffer',
//         timeout: 45000
//       });

//       const base64Image = `data:image/jpeg;base64,${Buffer.from(data).toString('base64')}`;
//       const uploadRes = await cloudinary.uploader.upload(base64Image, {
//         folder: CLOUDINARY_IMAGE_FOLDER,
//         resource_type: 'image'
//       });
//       secureUrl = uploadRes.secure_url;
//     }

//     await sql`
//       INSERT INTO creations(user_id, prompt, content, type, publish)
//       VALUES(${userId}, ${prompt}, ${secureUrl}, 'image', ${Boolean(publish)})
//     `;

//     return res.json({ success: true, content: secureUrl });
//   } catch (error) {
//     console.error('Image Generation Error:', error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   }
// };

// export const removeImageBackground = async (req, res) => {
//   let imagePath = null;
//   try {
//     const userId = getUserId(req);
//     const image = req.file;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!requirePremium(req, res)) return;
//     if (!image) return res.status(400).json({ success: false, message: 'No image file provided.' });

//     imagePath = image.path;
//     const uploadResult = await cloudinary.uploader.upload(image.path, {
//       folder: CLOUDINARY_IMAGE_FOLDER,
//       transformation: [{ effect: 'background_removal', background_removal: 'remove_the_background' }]
//     });
//     const secureUrl = uploadResult.secure_url;

//     await sql`INSERT INTO creations(user_id, prompt, content, type, publish) VALUES(${userId}, 'Remove background from image', ${secureUrl}, 'image', false)`;
//     return res.json({ success: true, content: secureUrl });
//   } catch (error) {
//     console.error(error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   } finally {
//     if (imagePath && fs.existsSync(imagePath)) {
//       try { fs.unlinkSync(imagePath); } catch {}
//     }
//   }
// };

// export const removeImageObject = async (req, res) => {
//   let imagePath = null;
//   try {
//     const userId = getUserId(req);
//     const { object } = req.body;
//     const image = req.file;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!requirePremium(req, res)) return;
//     if (!image) return res.status(400).json({ success: false, message: 'No image file provided.' });
//     if (!object || !String(object).trim()) return res.status(400).json({ success: false, message: 'Object to remove is required.' });

//     imagePath = image.path;
//     const uploadResult = await cloudinary.uploader.upload(image.path, {
//       folder: CLOUDINARY_IMAGE_FOLDER
//     });
//     const imageUrl = cloudinary.url(uploadResult.public_id, {
//       transformation: [{ effect: `gen_remove:${String(object).trim()}` }],
//       resource_type: 'image'
//     });

//     await sql`INSERT INTO creations(user_id, prompt, content, type, publish) VALUES(${userId}, ${`Removed ${object} from image`}, ${imageUrl}, 'image', false)`;
//     return res.json({ success: true, content: imageUrl });
//   } catch (error) {
//     console.error('Remove Object Error:', error.message);
//     return res.status(500).json({ success: false, message: error.message });
//   } finally {
//     if (imagePath && fs.existsSync(imagePath)) {
//       try { fs.unlinkSync(imagePath); } catch {}
//     }
//   }
// };

// export const resumeReview = async (req, res) => {
//   let resumePath = null;
//   try {
//     const userId = getUserId(req);
//     const resume = req.file;

//     if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
//     if (!requirePremium(req, res)) return;
//     if (!resume) {
//       return res.status(400).json({ success: false, message: "No file received. Ensure your route is configured with upload.single('resume')" });
//     }
//     if (resume.size > 5 * 1024 * 1024) {
//       return res.status(400).json({ success: false, message: 'Resume file size exceeds allowed size (5MB).' });
//     }

//     resumePath = resume.path;
//     const dataBuffer = fs.readFileSync(resume.path);
//     const data = await pdfParse(dataBuffer);

//     const resumeText = data?.text || '';
//     if (!resumeText.trim()) {
//       return res.status(400).json({ success: false, message: 'Could not extract text from the uploaded PDF.' });
//     }

//     const prompt = `Review the following resume and provide constructive feedback on its strengths, weaknesses, and areas for improvement.\n\nResume Content:\n\n${resumeText}`;
//     const model = await getActiveModel();
//     const response = await AI.chat.completions.create({
//       model,
//       messages: [{ role: 'user', content: prompt }],
//       temperature: 0.7,
//       max_tokens: 1000
//     });

//     const content = response.choices?.[0]?.message?.content || '';
//     if (!content) throw new Error('AI returned empty content');

//     await sql`INSERT INTO creations(user_id, prompt, content, type) VALUES(${userId}, 'Review the Uploaded Resume', ${content}, 'resume-review')`;
//     return res.json({ success: true, content });
//   } catch (error) {
//     console.error(error.message);
//     return res.status(500).json({ success: false, message: `PDF Processing Error: ${error.message}` });
//   } finally {
//     if (resumePath && fs.existsSync(resumePath)) {
//       try { fs.unlinkSync(resumePath); } catch {}
//     }
//   }
// };