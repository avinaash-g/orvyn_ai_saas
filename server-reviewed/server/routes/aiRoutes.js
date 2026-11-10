import express from 'express';
import { getAuth } from '@clerk/express';
import sql from '../configs/db.js';
import { v2 as cloudinary } from 'cloudinary';
import { AI, getActiveModel } from '../configs/aiClient.js';
import {
  generateArticle,
  generateCode,
  generateImage,
  generateReadme
} from '../controllers/aiController.js';

const aiRouter = express.Router();

aiRouter.post('/extension-run', async (req, res) => {
  try {
    const { prompt, tool, imageUrl } = req.body;

    // 1. Resolve logged-in Clerk user ID (or fallback to active DB user)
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

    // 2. Attach context for controllers
    req.userId = userId;
    req.plan = 'premium';
    req.free_usage = 0;
    req.creationSource = 'extension';

    // 3. Right-Click Image Background Removal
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

    // 4. Text & Code Generations require a prompt
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ success: false, message: 'Prompt is required.' });
    }

    // 5. ATS Keyword Optimization Engine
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

    // 6. GitHub README Architect
    if (tool === 'readme') {
      const { projectName, description, techStack } = req.body;
      req.body.projectName = projectName || 'Active Repository';
      req.body.description = description || req.body.prompt || 'Modern web application';
      req.body.techStack = techStack || 'JavaScript, Node.js, React';
      req.creationSource = 'extension';
      return generateReadme(req, res);
    }

    // 7. Developer & Content Studio Tools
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