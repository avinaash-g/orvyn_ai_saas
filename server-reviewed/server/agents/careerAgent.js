// import sql from '../configs/db.js';
// import fs from 'fs';
// import { AI, getActiveModel, extractJSON } from '../configs/aiClient.js';
// import { executeTool } from '../tools/index.js';
// import { validateToolCall } from '../guardrails/toolGuard.js';
// import { withRetry } from '../utils/retryHandler.js';

// export const runCareerCopilotAgent = async (runId, userId, filePath, targetRole) => {
//   const logStep = async (stepName, input = {}, output = {}, reasoning = '') => {
//     try {
//       await sql`
//         INSERT INTO agent_steps (run_id, step_name, input, output, reasoning)
//         VALUES (${runId}, ${stepName}, ${JSON.stringify(input)}, ${JSON.stringify(output)}, ${reasoning})
//       `;
//     } catch (dbErr) {
//       console.log(`[Step DB Log Warning]: ${dbErr.message}`);
//     }
//   };

//   try {
//     console.log(`[Career Agent Run #${runId}] Started for Role: "${targetRole}"`);

//     const resumeGuard = validateToolCall('resume_analyzer', { filePath });
//     if (!resumeGuard.isValid) throw new Error(`Guardrail Violation: ${resumeGuard.reason}`);

//     await logStep('resume_parser', { targetRole }, { status: 'parsing' }, 'Extracting and parsing resume PDF contents.');
//     const resumeData = await executeTool('resume_analyzer', { filePath });

//     if (!resumeData.success || !resumeData.text) {
//       throw new Error('Failed to parse text from resume.');
//     }

//     const jobGuard = validateToolCall('job_search', { targetRole });
//     if (!jobGuard.isValid) throw new Error(`Guardrail Violation: ${jobGuard.reason}`);

//     await logStep('job_matcher', { targetRole }, { status: 'searching' }, 'Searching live openings matching target role.');
//     const jobResults = await executeTool('job_search', { targetRole });

//     if (!jobResults.jobs || jobResults.jobs.length === 0) {
//       await logStep('job_matcher', { targetRole }, { status: 'no_results' }, jobResults.warning || 'No live jobs found.');
//       await sql`UPDATE agent_runs SET status = 'completed', updated_at = NOW() WHERE id = ${runId}`;
//       console.log(`[Career Agent Run #${runId}] Completed — no live job matches found for "${targetRole}".`);
//       return;
//     }

//     const activeModel = await getActiveModel();
//     const matchPrompt = `You are an expert technical recruiter and ATS specialist.

// Evaluate this resume text against the target role "${targetRole}".

// Resume Text:
// ${resumeData.text.slice(0, 2000)}

// Available Job Listings:
// ${JSON.stringify(jobResults.jobs)}

// Return a strict raw JSON array of evaluated objects (one for each job) matching this exact schema:
// [
//   {
//     "job_title": "string",
//     "company": "string",
//     "location": "string",
//     "salary": "string",
//     "job_url": "string",
//     "match_score": number (between 50 and 98),
//     "matching_skills": ["skill1", "skill2"],
//     "missing_skills": ["skill3"],
//     "tailored_resume_bullets": "3 tailored bullet points for resume"
//   }
// ]`;

//     console.log(`[Career Agent #${runId}] Calling Model "${activeModel}" for skill scoring...`);

//     let matchAnalysis = [];
//     try {
//       const completion = await withRetry(
//         () =>
//           AI.chat.completions.create({
//             model: activeModel,
//             messages: [
//               { role: 'system', content: 'You are an ATS and career optimization agent. Return only valid raw JSON.' },
//               { role: 'user', content: matchPrompt }
//             ],
//             temperature: 0.3
//           }),
//         { maxRetries: 2, operationName: 'Career Match Scoring' }
//       );

//       const rawOutput = completion.choices[0]?.message?.content || '[]';
//       matchAnalysis = extractJSON(rawOutput);
//     } catch {
//       matchAnalysis = jobResults.jobs.map((j) => ({
//         job_title: j.title,
//         company: j.company,
//         location: j.location,
//         salary: j.salary,
//         job_url: j.url,
//         match_score: 85,
//         matching_skills: (j.skillsRequired || []).slice(0, 3),
//         missing_skills: (j.skillsRequired || []).slice(3, 5),
//         tailored_resume_bullets: `Implemented full stack features using ${j.skillsRequired?.[0] || 'core technologies'}. Optimized systems with ${j.skillsRequired?.[1] || 'best practices'}.`
//       }));
//     }

//     await logStep('match_evaluator', { totalMatches: matchAnalysis.length }, { matches: matchAnalysis }, 'Evaluated candidate skill compatibility.');

//     for (const match of matchAnalysis) {
//       try {
//         await sql`
//           INSERT INTO job_matches (user_id, target_role, job_title, company, location, job_url, match_score, matching_skills, missing_skills, tailored_resume_bullets, status)
//           VALUES (
//             ${userId}, ${targetRole}, ${match.job_title}, ${match.company}, ${match.location},
//             ${match.job_url || 'https://linkedin.com/jobs'}, ${match.match_score},
//             ${JSON.stringify(match.matching_skills || [])}, ${JSON.stringify(match.missing_skills || [])},
//             ${match.tailored_resume_bullets || ''}, 'Suggested'
//           )
//         `;
//       } catch (insertErr) {
//         console.log(`[Job Match DB Notice]: ${insertErr.message}`);
//       }
//     }

//     await sql`UPDATE agent_runs SET status = 'completed', updated_at = NOW() WHERE id = ${runId}`;
//     console.log(`[Career Agent Run #${runId}] Completed successfully.`);
//   } catch (error) {
//     console.error(`[Career Agent Run #${runId} Failed]:`, error.message);
//     try {
//       await sql`UPDATE agent_runs SET status = 'failed', error = ${error.message}, updated_at = NOW() WHERE id = ${runId}`;
//     } catch {}
//   } finally {
//     if (fs.existsSync(filePath)) {
//       try { fs.unlinkSync(filePath); } catch {}
//     }
//   }
// };

import sql from '../configs/db.js';
import fs from 'fs';
import { AI, getActiveModel, extractJSON } from '../configs/aiClient.js';
import { generateComparisonEmbedding } from '../services/embeddingService.js';
import { cosineSimilarity, similarityToMatchScore } from '../utils/similarity.js';
import { executeTool } from '../tools/index.js';
import { validateToolCall } from '../guardrails/toolGuard.js';
import { withRetry } from '../utils/retryHandler.js';

export const runCareerCopilotAgent = async (runId, userId, filePath, targetRole) => {
  const logStep = async (stepName, input = {}, output = {}, reasoning = '') => {
    try {
      await sql`
        INSERT INTO agent_steps (run_id, step_name, input, output, reasoning)
        VALUES (${runId}, ${stepName}, ${JSON.stringify(input)}, ${JSON.stringify(output)}, ${reasoning})
      `;
    } catch (dbErr) {
      console.log(`[Step DB Log Warning]: ${dbErr.message}`);
    }
  };

  try {
    console.log(`[Career Agent Run #${runId}] Started for Role: "${targetRole}"`);

    const resumeGuard = validateToolCall('resume_analyzer', { filePath });
    if (!resumeGuard.isValid) throw new Error(`Guardrail Violation: ${resumeGuard.reason}`);

    await logStep('resume_parser', { targetRole }, { status: 'parsing' }, 'Extracting and parsing resume PDF contents.');
    const resumeData = await executeTool('resume_analyzer', { filePath });

    if (!resumeData.success || !resumeData.text) {
      throw new Error('Failed to parse text from resume.');
    }

    const jobGuard = validateToolCall('job_search', { targetRole });
    if (!jobGuard.isValid) throw new Error(`Guardrail Violation: ${jobGuard.reason}`);

    await logStep('job_matcher', { targetRole }, { status: 'searching' }, 'Searching live openings matching target role.');
    const jobResults = await executeTool('job_search', { targetRole });

    if (!jobResults.jobs || jobResults.jobs.length === 0) {
      await logStep('job_matcher', { targetRole }, { status: 'no_results' }, jobResults.warning || 'No live jobs found.');
      await sql`UPDATE agent_runs SET status = 'completed', updated_at = NOW() WHERE id = ${runId}`;
      console.log(`[Career Agent Run #${runId}] Completed — no live job matches found for "${targetRole}".`);
      return;
    }

    // --- REAL SIMILARITY SCORING ---
    // The LLM used to be asked to "invent" a match_score between 50-98 with no
    // grounding — it was pure guesswork dressed up as a number. Instead: embed
    // the resume once, embed each job description, and compute actual cosine
    // similarity. This is deterministic, reproducible, and re-rankable without
    // another model call.
    await logStep('embedding_resume', { targetRole }, { status: 'embedding' }, 'Generating resume embedding for similarity scoring.');
    const resumeEmbedding = await generateComparisonEmbedding(resumeData.text.slice(0, 8000));

    const scoredJobs = await Promise.all(
      jobResults.jobs.map(async (job) => {
        const jobText = `${job.title}\n${job.description || ''}\nSkills: ${(job.skillsRequired || []).join(', ')}`;
        try {
          const jobEmbedding = await generateComparisonEmbedding(jobText);
          const similarity = cosineSimilarity(resumeEmbedding, jobEmbedding);
          return { ...job, similarity, match_score: similarityToMatchScore(similarity) };
        } catch (embedErr) {
          console.warn(`[Career Agent #${runId}] Embedding failed for job "${job.title}": ${embedErr.message}`);
          // Neutral fallback score, not a guessed high number — clearly a midpoint
          // default rather than something dressed up as a real measurement.
          return { ...job, similarity: null, match_score: 65 };
        }
      })
    );

    await logStep(
      'similarity_scoring',
      { targetRole },
      { scores: scoredJobs.map((j) => ({ title: j.title, match_score: j.match_score, similarity: j.similarity })) },
      'Computed resume-to-job similarity via cosine distance over Gemini embeddings.'
    );

    // --- LLM used only for what it's actually suited for: qualitative skill
    // extraction and tailored bullet writing, NOT for producing a numeric score. ---
    const activeModel = await getActiveModel();
    const extractionPrompt = `You are an expert technical recruiter and ATS specialist.

For the target role "${targetRole}", compare this resume against each job listing below.
Do NOT invent a numeric score — scores are computed separately. Only extract skills and write bullets.

Resume Text:
${resumeData.text.slice(0, 2000)}

Job Listings (with precomputed match_score, do not change it):
${JSON.stringify(scoredJobs.map((j) => ({ job_title: j.title, company: j.company, location: j.location, salary: j.salary, job_url: j.url, match_score: j.match_score, description: j.description, skillsRequired: j.skillsRequired })))}

Return a strict raw JSON array, one object per job, matching this exact schema:
[
  {
    "job_title": "string",
    "company": "string",
    "location": "string",
    "salary": "string",
    "job_url": "string",
    "match_score": number,
    "matching_skills": ["skill the resume already demonstrates that the job wants"],
    "missing_skills": ["skill the job wants that the resume does not show"],
    "tailored_resume_bullets": "3 tailored bullet points for this specific job"
  }
]`;

    console.log(`[Career Agent #${runId}] Calling Model "${activeModel}" for skill extraction...`);

    let matchAnalysis = [];
    try {
      const completion = await withRetry(
        () =>
          AI.chat.completions.create({
            model: activeModel,
            messages: [
              { role: 'system', content: 'You are an ATS and career optimization agent. Return only valid raw JSON. Never alter the provided match_score values.' },
              { role: 'user', content: extractionPrompt }
            ],
            temperature: 0.3
          }),
        { maxRetries: 2, operationName: 'Career Skill Extraction' }
      );

      const rawOutput = completion.choices[0]?.message?.content || '[]';
      matchAnalysis = extractJSON(rawOutput);

      // Enforce the computed score even if the model ignored the instruction
      // not to alter it — the embedding score is the source of truth.
      const scoreByTitle = new Map(scoredJobs.map((j) => [j.title, j.match_score]));
      matchAnalysis = matchAnalysis.map((m) => ({
        ...m,
        match_score: scoreByTitle.get(m.job_title) ?? m.match_score
      }));
    } catch (llmErr) {
      console.warn(`[Career Agent #${runId}] Skill extraction LLM call failed, using score-only fallback: ${llmErr.message}`);
      matchAnalysis = scoredJobs.map((j) => ({
        job_title: j.title,
        company: j.company,
        location: j.location,
        salary: j.salary,
        job_url: j.url,
        match_score: j.match_score,
        matching_skills: (j.skillsRequired || []).slice(0, 3),
        missing_skills: (j.skillsRequired || []).slice(3, 5),
        tailored_resume_bullets: `Highlighted relevant experience with ${j.skillsRequired?.[0] || 'core technologies'} aligned to this role's requirements.`
      }));
    }

    await logStep('match_evaluator', { totalMatches: matchAnalysis.length }, { matches: matchAnalysis }, 'Evaluated candidate skill compatibility with embedding-grounded scores.');

    for (const match of matchAnalysis) {
      try {
        await sql`
          INSERT INTO job_matches (user_id, target_role, job_title, company, location, job_url, match_score, matching_skills, missing_skills, tailored_resume_bullets, status)
          VALUES (
            ${userId}, ${targetRole}, ${match.job_title}, ${match.company}, ${match.location},
            ${match.job_url || 'https://linkedin.com/jobs'}, ${match.match_score},
            ${JSON.stringify(match.matching_skills || [])}, ${JSON.stringify(match.missing_skills || [])},
            ${match.tailored_resume_bullets || ''}, 'Suggested'
          )
        `;
      } catch (insertErr) {
        console.log(`[Job Match DB Notice]: ${insertErr.message}`);
      }
    }

    await sql`UPDATE agent_runs SET status = 'completed', updated_at = NOW() WHERE id = ${runId}`;
    console.log(`[Career Agent Run #${runId}] Completed successfully.`);
  } catch (error) {
    console.error(`[Career Agent Run #${runId} Failed]:`, error.message);
    try {
      await sql`UPDATE agent_runs SET status = 'failed', error = ${error.message}, updated_at = NOW() WHERE id = ${runId}`;
    } catch {}
  } finally {
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch {}
    }
  }
};

