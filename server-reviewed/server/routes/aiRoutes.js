import express from 'express';
import multer from 'multer';
import { getAuth, clerkClient } from '@clerk/express';
import sql from '../configs/db.js';
import { v2 as cloudinary } from 'cloudinary';
import { AI, getActiveModel } from '../configs/aiClient.js';
import {
  generateArticle,
  generateBlogTitle,
  generateCode,
  generateImage,
  generateReadme,
  removeImageBackground,
  removeImageObject,
  resumeReview
} from '../controllers/aiController.js';

const aiRouter = express.Router();
const upload = multer({ dest: 'uploads/' });

const attachUserContext = async (req, res, next) => {
  try {
    const authData = getAuth(req);
    const userId = authData?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please sign in.' });
    }

    req.userId = userId;

    const hasPremiumClaim =
      typeof authData.has === 'function' &&
      (authData.has({ plan: 'premium' }) || authData.has({ plan: 'pro' }));

    if (hasPremiumClaim) {
      req.plan = 'premium';
      req.free_usage = 0;
      return next();
    }

    const user = await clerkClient.users.getUser(userId);
    const metaPlan =
      user?.privateMetadata?.plan ||
      user?.publicMetadata?.plan ||
      'free';

    req.plan = metaPlan;
    req.free_usage = Number(user?.privateMetadata?.free_usage) || 0;
    return next();
  } catch (error) {
    console.error('Auth Middleware Error:', error.message);
    return res.status(401).json({ success: false, message: 'Authentication failed.' });
  }
};

// Web Studio Routes
aiRouter.post('/generate-article', attachUserContext, generateArticle);
aiRouter.post('/generate-blog-title', attachUserContext, generateBlogTitle);
aiRouter.post('/generate-code', attachUserContext, generateCode);
aiRouter.post('/generate-readme', attachUserContext, generateReadme);
aiRouter.post('/generate-image', attachUserContext, generateImage);
aiRouter.post('/remove-image-background', attachUserContext, upload.single('image'), removeImageBackground);
aiRouter.post('/remove-image-object', attachUserContext, upload.single('image'), removeImageObject);
aiRouter.post('/resume-review', attachUserContext, upload.single('resume'), resumeReview);

// Browser Extension Gateway Route
aiRouter.post('/extension-run', async (req, res) => {
  try {
    const { prompt, tool, imageUrl } = req.body;

    const authData = getAuth(req);
    let userId = authData?.userId;

    if (!userId) {
      const existingUser = await sql`
        SELECT user_id FROM creations 
        GROUP BY user_id 
        ORDER BY COUNT(*) DESC 
        LIMIT 1
      `;
      userId = existingUser?.[0]?.user_id || 'user_companion_guest';
    }

    req.userId = userId;
    req.plan = 'premium';
    req.free_usage = 0;
    req.creationSource = 'extension';

    if (tool === 'remove-bg') {
      if (!imageUrl) {
        return res.status(400).json({ success: false, message: 'Image URL is required.' });
      }

      const uploadResult = await cloudinary.uploader.upload(imageUrl, {
        folder: process.env.CLOUDINARY_IMAGE_FOLDER || 'quick-ai-generated',
        transformation: [
          { effect: 'background_removal', background_removal: 'remove_the_background' }
        ]
      });

      const secureUrl = uploadResult.secure_url;

      await sql`
        INSERT INTO creations (user_id, prompt, content, type, publish, source)
        VALUES (${userId}, 'Removed background from web image', ${secureUrl}, 'image', false, 'extension')
      `;

      return res.json({ success: true, content: secureUrl });
    }

    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ success: false, message: 'Prompt is required.' });
    }

    if (tool === 'ats-keywords') {
      const jobDescription = String(prompt).trim();
      const systemPrompt = `You are an elite Applicant Tracking System (ATS) optimization specialist.
Analyze the provided job description and extract the most critical ATS-friendly keywords and phrasing needed to pass screening filters.

Format your response strictly in clean Markdown with the following sections:
### 🎯 Essential Hard Skills & Technologies
(List exact tech stack, tools, frameworks, and domain credentials in bullet points with priority tags like [High Priority])

### 💼 Key Competencies & Methodologies
(List industry-standard processes like Agile, CI/CD, System Design, Cross-functional Leadership)

### ⚡ Recommended Action Verbs
(List strong, measurable verbs found in or best suited for this role)

### 📝 Ready-to-Use Resume Bullets
(Provide 3 ATS-optimized, high-impact bullet points demonstrating measurable outcomes formatted like: Action Verb + Task + Metric/Result)`;

      const model = await getActiveModel();
      const response = await AI.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Job Description:\n\n${jobDescription}` }
        ],
        temperature: 0.4,
        max_tokens: 1200
      });

      const content = response.choices?.[0]?.message?.content || '';
      if (!content) throw new Error('AI returned empty ATS analysis');

      await sql`
        INSERT INTO creations (user_id, prompt, content, type, publish, source)
        VALUES (${userId}, ${'ATS Keywords: ' + jobDescription.slice(0, 75) + '...'}, ${content}, 'resume-review', false, 'extension')
      `;

      return res.json({ success: true, content });
    }

    if (tool === 'readme') {
      const { projectName, description, techStack } = req.body;
      req.body.projectName = projectName || 'Active Repository';
      req.body.description = description || req.body.prompt || 'Modern web application';
      req.body.techStack = techStack || 'JavaScript, Node.js, React';
      req.creationSource = 'extension';
      return generateReadme(req, res);
    }

    if (tool === 'audit') {
      return generateCode(req, res);
    } else if (tool === 'image') {
      return generateImage(req, res);
    } else {
      return generateArticle(req, res);
    }
  } catch (error) {
    console.error('Extension Gateway Route Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default aiRouter;