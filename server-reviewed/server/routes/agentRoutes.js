import express from 'express';
import sql from '../configs/db.js';
import { runCareerCopilotAgent } from '../agents/careerAgent.js';
import { auth } from '../middlewares/auth.js';
import { uploadResume } from '../configs/multer.js';
import { 
  runContentAgent, 
  runCodeAuditAgent, 
  approveRun, 
  getRunStatus 
} from '../controllers/agentController.js';
import { agentLimiter } from '../middlewares/rateLimit.js';

const agentRouter = express.Router();


agentRouter.post('/content/run-content', agentLimiter, auth, runContentAgent);


agentRouter.post('/audit/run', agentLimiter, auth, runCodeAuditAgent);


agentRouter.get('/content/status/:runId', auth, getRunStatus);


agentRouter.post('/content/approve-run', auth, approveRun);


agentRouter.post('/career/run', agentLimiter, auth, uploadResume.single('resume'), async (req, res) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: User ID not found.' });
    }

    const { targetRole } = req.body;
    const file = req.file;

    if (!file || !targetRole) {
      return res.json({ success: false, message: 'Resume PDF and target role are required.' });
    }

    const [run] = await sql`
      INSERT INTO agent_runs (user_id, type, status, topic)
      VALUES (${userId}, 'career_copilot', 'running', ${targetRole})
      RETURNING id
    `;

    runCareerCopilotAgent(run.id, userId, file.path, targetRole).catch(console.error);

    return res.json({ success: true, runId: run.id });
  } catch (error) {
    console.error('Career Agent Run Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});


agentRouter.get('/career/matches', auth, async (req, res) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }

    const matches = await sql`
      SELECT * FROM job_matches WHERE user_id = ${userId} ORDER BY match_score DESC
    `;

    return res.json({ success: true, matches });
  } catch (error) {
    console.error('Career Matches Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default agentRouter;