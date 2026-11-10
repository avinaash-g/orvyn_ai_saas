import sql from '../configs/db.js';
import { AI, getActiveModel, extractJSON } from '../configs/aiClient.js';
import { executeTool } from '../tools/index.js';
import { getUserStyleContext } from '../services/embeddingService.js';
import { validateAndSanitizeInput } from '../guardrails/inputGuard.js';
import { validateToolCall } from '../guardrails/toolGuard.js';
import { createTelemetryTracker } from '../services/telemetryService.js';
import { withRetry } from '../utils/retryHandler.js';
import { getCriticPrompt } from '../ai/prompts/critic.prompt.js';
import { getPlannerPrompt } from '../ai/prompts/planner.prompt.js';
import { runSEOAgent } from './subagents/seoAgent.js';
import { runSocialAgent } from './subagents/socialAgent.js';

const MAX_REVISIONS = 1;

const DEFAULT_PLAN = {
  outline: '1) Hook & problem framing 2) Core value proposition 3) Feature highlights 4) Call to action',
  targetTitleTone: 'Professional',
  imageStyle: 'Realistic',
  keywords: []
};

export const runContentAgent = async (runId, userId, rawTopic) => {
  const logStep = async (stepName, input = {}, output = {}, reasoning = '') => {
    try {
      const safeInput = typeof input === 'string' ? input : JSON.stringify(input ?? {});
      const safeOutput = typeof output === 'string' ? output : JSON.stringify(output ?? {});
      const safeReasoning = String(reasoning || '');

      await sql`
        INSERT INTO agent_steps (run_id, step_name, input, output, reasoning)
        VALUES (
          ${runId}, 
          ${stepName}, 
          ${safeInput}::jsonb, 
          ${safeOutput}::jsonb, 
          ${safeReasoning}
        )
      `;
      console.log(`[Content Agent Step]: ${stepName}`);
    } catch (dbErr) {
      console.warn(`[Step DB Log Warning - ${stepName}]: ${dbErr.message}`);
    }
  };

  try {
    console.log(`[Content Agent Run #${runId}] Initializing autonomous campaign pipeline...`);

    const activeModel = await getActiveModel();
    const telemetry = createTelemetryTracker(activeModel);

    // 1. Guardrail Step
    const guardResult = validateAndSanitizeInput(rawTopic);
    if (!guardResult.isValid) {
      await logStep('input_guardrail', { rawTopic }, { blocked: true, reason: guardResult.reason }, guardResult.reason);
      throw new Error(`Guardrail Violation: ${guardResult.reason}`);
    }
    const topic = guardResult.sanitized;
    await logStep('input_guardrail', { rawTopic }, { passed: true, sanitized: topic }, 'Input validated and sanitized.');

    // 2. Planner Step
    let plan = DEFAULT_PLAN;
    try {
      const plannerCompletion = await withRetry(
        () =>
          AI.chat.completions.create({
            model: activeModel,
            messages: [
              { role: 'system', content: 'You are a precise JSON generator. Output ONLY valid JSON, no markdown formatting, no surrounding text.' },
              { role: 'user', content: getPlannerPrompt(topic) }
            ],
            temperature: 0.4
          }),
        { maxRetries: 2, operationName: 'Planner' }
      );
      telemetry.recordUsage(plannerCompletion.usage);
      const parsedPlan = extractJSON(plannerCompletion.choices[0]?.message?.content || '{}');
      plan = {
        outline: parsedPlan.outline || DEFAULT_PLAN.outline,
        targetTitleTone: parsedPlan.targetTitleTone || DEFAULT_PLAN.targetTitleTone,
        imageStyle: parsedPlan.imageStyle || DEFAULT_PLAN.imageStyle,
        keywords: Array.isArray(parsedPlan.keywords) ? parsedPlan.keywords : DEFAULT_PLAN.keywords
      };
    } catch (plannerErr) {
      console.warn(`[Content Agent #${runId}] Planner call failed, using default plan: ${plannerErr.message}`);
    }
    await logStep('planner', { topic }, plan, 'Generated structured campaign plan (outline, tone, image style, keywords).');

    // 3. Vector RAG Retrieval
    const ragGuard = validateToolCall('knowledge_base_rag', { query: topic });
    let groundingContext = '';
    if (ragGuard.isValid) {
      try {
        const ragResult = await executeTool('knowledge_base_rag', { query: topic });
        groundingContext = ragResult?.context || '';
      } catch (ragErr) {
        console.warn(`[RAG Retrieval Notice]: ${ragErr.message}`);
      }
    }
    await logStep(
      'rag_retrieval',
      { query: topic },
      { context: groundingContext, retrieved: Boolean(groundingContext) },
      groundingContext ? 'Retrieved grounded domain context via vector search.' : 'No sufficiently relevant knowledge_base entries found.'
    );

    // 4. Memory Style Retrieval
    const userMemory = await getUserStyleContext(sql, userId);
    await logStep('memory_retrieval', { userId }, { personalized: userMemory.hasMemory }, 'Loaded user profile style.');

    // 5. SEO Sub-Agent
    console.log(`[Content Agent #${runId}] Delegating to SEO Sub-Agent...`);
    let seoContent = '';
    try {
      const seoResult = await runSEOAgent(AI, activeModel, topic, plan.keywords.join(', '));
      telemetry.recordUsage(seoResult.usage);
      seoContent = seoResult.content || '';
      await logStep('seo_subagent', { topic }, { seoContent }, 'Generated high-intent SEO strategy.');
    } catch (seoErr) {
      console.warn(`[SEO Subagent Notice]: ${seoErr.message}`);
      seoContent = `### Keywords\n${plan.keywords.join(', ')}`;
      await logStep('seo_subagent', { topic }, { seoContent, fallback: true }, 'SEO subagent fallback applied.');
    }

    // 6. Principal Campaign Copywriter & Critic Loop
    console.log(`[Content Agent #${runId}] Delegating to Principal Campaign Copywriter...`);
    let articleContent = '';
    let isApproved = false;
    let revisionCount = 0;
    let criticFeedback = '';

    while (!isApproved && revisionCount <= MAX_REVISIONS) {
      const writerStepName = revisionCount > 0 ? `writer_revision_${revisionCount}` : 'writer';

      const userPrompt = `You are a Principal Product Marketing Strategist and Technology Campaign Director.

Write a comprehensive, compelling, and fully articulated launch campaign package for:
"${topic}"

SUGGESTED OUTLINE:
${plan.outline}

TARGET TITLE TONE: ${plan.targetTitleTone}
${plan.keywords.length ? `TARGET KEYWORDS: ${plan.keywords.join(', ')}` : ''}

CRITICAL EDITORIAL GUIDELINES:
- Focus 100% on the domain, consumer/business benefits, and value proposition of: "${topic}".
- DO NOT mention internal stack components (like Llama, Groq, PostgreSQL, Cloudinary).
- NEVER output raw ASCII diagrams, flowchart text, or Mermaid blocks. Use clean Markdown tables and bullet points.

REQUIRED DOCUMENT STRUCTURE:
# Launch Campaign: ${topic}
*(A 1-sentence value hook describing the solution)*

---

## 1. Executive Summary & Core Value Proposition
(A concise breakdown and a 3-column Markdown Table: Challenge | Market Impact | Our Solution)

## 2. Strategic Pillars & Feature Matrix
(Clear bullet points detailing key capabilities and user benefits)

## 3. Target Audience & Value Matrix
(A 3-column Markdown Table: Audience Persona | Core Pain Point | Delivered Value)

## 4. Phased Go-To-Market & Launch Roadmap
(Clear chronological milestones: Phase 1 Pre-Launch, Phase 2 Public Release, Phase 3 Scale)

${groundingContext ? `GROUNDING CONTEXT:\n${groundingContext}\n` : ''}${userMemory.memoryPrompt}
${revisionCount > 0 ? `CRITIC FEEDBACK TO ADDRESS:\n${criticFeedback}` : ''}`;

      const writerCompletion = await withRetry(
        () =>
          AI.chat.completions.create({
            model: activeModel,
            messages: [
              { role: 'system', content: 'You are an elite technology campaign writer. Output complete, polished Markdown with clear tables and bullet points.' },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.6,
            max_tokens: 2400
          }),
        { maxRetries: 2, operationName: writerStepName }
      );

      telemetry.recordUsage(writerCompletion.usage);
      articleContent = writerCompletion.choices[0]?.message?.content || `# Launch Campaign: ${topic}`;
      await logStep(writerStepName, { topic, revisionCount }, { articleText: articleContent }, 'Campaign core deliverable generated.');

      try {
        const criticCompletion = await withRetry(
          () =>
            AI.chat.completions.create({
              model: activeModel,
              messages: [
                { role: 'system', content: 'You are an editorial director. Output raw JSON: {"score": number, "pass": boolean, "feedback": string}.' },
                { role: 'user', content: getCriticPrompt(topic, articleContent) }
              ],
              temperature: 0.1
            }),
          { maxRetries: 2, operationName: 'Critic' }
        );
        telemetry.recordUsage(criticCompletion.usage);
        const evalRes = extractJSON(criticCompletion.choices[0]?.message?.content || '{}');
        await logStep(`critic_eval_${revisionCount + 1}`, { score: evalRes.score ?? 9 }, evalRes, 'Evaluated relevance and completion.');

        if (evalRes.pass || evalRes.score >= 8 || revisionCount >= MAX_REVISIONS) {
          isApproved = true;
        } else {
          criticFeedback = evalRes.feedback || '';
          revisionCount++;
        }
      } catch (criticErr) {
        console.warn(`[Content Agent #${runId}] Critic step skipped: ${criticErr.message}`);
        isApproved = true;
      }
    }

    // 7. Social Media Sub-Agent
    console.log(`[Content Agent #${runId}] Delegating to Social Media Sub-Agent...`);
    let socialContent = '';
    try {
      const socialResult = await runSocialAgent(AI, activeModel, topic, articleContent);
      telemetry.recordUsage(socialResult.usage);
      socialContent = socialResult.content || '';
      await logStep('social_subagent', { topic }, { socialDeliverables: socialContent }, 'Generated LinkedIn & Twitter sequence.');
    } catch (socialErr) {
      console.warn(`[Social Subagent Notice]: ${socialErr.message}`);
      socialContent = `### Social Launch\nAnnouncing the official release of ${topic}!`;
      await logStep('social_subagent', { topic }, { socialContent, fallback: true }, 'Social subagent fallback applied.');
    }

    // 8. Visual Asset Designer: 4 Distinct Themed Assets
    console.log(`[Content Agent #${runId}] Synthesizing 4-Theme Visual Suite for "${topic}"...`);

    const visualStyles = [
      {
        style: 'Realistic',
        prompt: `High-end commercial studio product photography representing "${topic}", clean modern tech hardware and futuristic glowing interface, soft professional lighting, 8k resolution, cinematic depth of field`
      },
      {
        style: '3D Render',
        prompt: `Vibrant 3D isometric digital render illustrating the digital workflow of "${topic}", glossy textures, soft ambient occlusion, glowing neon nodes, Blender 3D style, trending on ArtStation`
      },
      {
        style: 'Cinematic',
        prompt: `Cinematic cyberpunk atmosphere visualizing "${topic}", dramatic volumetric smoke, anamorphic blue and purple lens flares, midnight city reflections, high contrast, photorealistic render`
      },
      {
        style: 'Anime',
        prompt: `Makoto Shinkai style high-detail anime scenery depicting technology for "${topic}", gorgeous sky reflections, vibrant aesthetic color palette, crisp vector line art, masterpiece illustration`
      }
    ];

    const generatedVisuals = [];
    for (const item of visualStyles) {
      try {
        const imageGuard = validateToolCall('generate_campaign_image', { prompt: item.prompt });
        if (!imageGuard.isValid) continue;

        const toolRes = await executeTool('generate_campaign_image', {
          prompt: item.prompt,
          style: item.style
        });

        if (toolRes?.url) {
          generatedVisuals.push({
            url: toolRes.url,
            style: item.style
          });
        }
        await new Promise((res) => setTimeout(res, 800));
      } catch (imgErr) {
        console.warn(`[Visual Suite Notice - ${item.style}]: ${imgErr.message}`);
      }
    }

    await logStep('designer', { topic }, { visuals: generatedVisuals }, 'Synthesized 4 themed visual assets.');

    // 9. Document Synthesis
    const fullDeliverable = `${articleContent}

---

## SEO Strategy & Search Intent (SEO Sub-Agent)

${seoContent}

---

## Multi-Channel Social Distribution (Social Sub-Agent)

${socialContent}`;

    await logStep('human_checkpoint', { length: fullDeliverable.length }, { status: 'ready' }, 'Deliverables aggregated.');

    // 10. Observability & Telemetry Metrics
    const metrics = telemetry.getMetrics();
    await logStep(
      'observability_telemetry',
      { model: activeModel },
      metrics,
      `Tokens: ${metrics.totalTokens || 0} | Latency: ${metrics.durationSeconds || 0}s | Cost: $${metrics.estimatedCostUSD || 0}`
    );

    // Save final creation output for the user's creations list
    try {
      await sql`
        INSERT INTO creations (user_id, prompt, content, type, publish)
        VALUES (${userId}, ${topic}, ${fullDeliverable}, 'content_studio', true)
      `;
    } catch (saveErr) {
      console.log(`[Creation DB Notice]: ${saveErr.message}`);
    }

    // Mark agent run completed (safely handles TEXT, JSON, and JSONB schemas)
    try {
      await sql`
        UPDATE agent_runs
        SET status = 'completed', 
            topic = ${topic}, 
            result = ${fullDeliverable}, 
            updated_at = NOW()
        WHERE id = ${runId}
      `;
    } catch (updateErr) {
      console.warn(`[Agent Runs Update Notice]: ${updateErr.message}. Fallback updating as JSON...`);
      await sql`
        UPDATE agent_runs
        SET status = 'completed', 
            topic = ${topic}, 
            result = ${JSON.stringify({ content: fullDeliverable })}::jsonb, 
            updated_at = NOW()
        WHERE id = ${runId}
      `;
    }

    console.log(`[Content Agent Run #${runId}] Completed successfully.`);
  } catch (error) {
    console.error(`[Content Agent Run #${runId} Failed]:`, error.message);
    try {
      await sql`
        UPDATE agent_runs SET status = 'failed', error = ${error.message}, updated_at = NOW() WHERE id = ${runId}
      `;
    } catch {}
  }
};