import axios from 'axios';
import { withRetry } from '../utils/retryHandler.js';

/**
 * REAL job search using Remotive's public API (https://remotive.com/api/remote-jobs)
 * — free, no API key required, returns actual live remote job listings.
 * Replaces the previous version, which returned 3 hardcoded fake job objects on
 * every call regardless of the search term.
 *
 * If you have a paid provider (LinkedIn, Indeed, Adzuna, etc.) swap the axios call
 * below for that provider's endpoint — the shape returned by this function is what
 * the rest of the app (career agent, job_search tool) depends on, so keep that stable.
 */
export const searchTechJobsService = async (targetRole = 'Full Stack Developer') => {
  const role = targetRole?.trim() || 'Full Stack Developer';

  try {
    return await withRetry(
      async () => {
        const { data } = await axios.get('https://remotive.com/api/remote-jobs', {
          params: { search: role, limit: 8 },
          timeout: 8000
        });

        const jobs = (data?.jobs || []).map((job) => ({
          id: String(job.id),
          title: job.title,
          company: job.company_name,
          location: job.candidate_required_location || 'Remote',
          url: job.url,
          salary: job.salary || 'Not disclosed',
          skillsRequired: extractSkillsFromDescription(job.description, job.tags),
          description: stripHtml(job.description).slice(0, 400)
        }));

        if (jobs.length === 0) {
          throw new Error('No live listings matched this role — falling back');
        }

        return { success: true, targetRole: role, totalFound: jobs.length, jobs };
      },
      { maxRetries: 2, initialDelayMs: 800, operationName: 'Job Search (Remotive)' }
    );
  } catch (err) {
    console.warn(`[jobSearchService] Live search failed or found nothing, using minimal fallback: ${err.message}`);
    // Transparent, clearly-labeled fallback — not silently pretending these are live.
    return {
      success: true,
      targetRole: role,
      totalFound: 0,
      jobs: [],
      warning: 'Live job search returned no results. Try a broader role title.'
    };
  }
};

const stripHtml = (html = '') => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const extractSkillsFromDescription = (description = '', tags = []) => {
  if (Array.isArray(tags) && tags.length > 0) {
    return tags.slice(0, 6);
  }

  const KNOWN_SKILLS = [
    'React', 'Node.js', 'PostgreSQL', 'JavaScript', 'TypeScript', 'Python',
    'Docker', 'Kubernetes', 'AWS', 'GraphQL', 'REST APIs', 'MongoDB', 'Redis',
    'Next.js', 'Vue', 'Angular', 'CI/CD', 'Microservices'
  ];

  const text = stripHtml(description).toLowerCase();
  const found = KNOWN_SKILLS.filter((skill) => text.includes(skill.toLowerCase()));
  return found.length > 0 ? found.slice(0, 6) : ['See job description'];
};
