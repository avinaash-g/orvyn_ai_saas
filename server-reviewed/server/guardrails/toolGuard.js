export const validateToolCall = (toolName, params) => {
  if (!toolName || typeof toolName !== 'string') {
    return { isValid: false, reason: 'Invalid tool identifier.' };
  }

  if (!params || typeof params !== 'object') {
    return { isValid: false, reason: 'Tool parameters must be an object.' };
  }

  if (toolName === 'generate_campaign_image' && (!params.prompt || params.prompt.trim().length === 0)) {
    return { isValid: false, reason: 'Image prompt cannot be empty.' };
  }

  if (toolName === 'knowledge_base_rag' && (!params.query || params.query.trim().length === 0)) {
    return { isValid: false, reason: 'RAG search query cannot be empty.' };
  }

  if (toolName === 'job_search' && (!params.targetRole || params.targetRole.trim().length === 0)) {
    return { isValid: false, reason: 'Target role cannot be empty.' };
  }

  if (toolName === 'resume_analyzer' && !params.filePath) {
    return { isValid: false, reason: 'A resume file path is required.' };
  }

  return { isValid: true, reason: 'Tool call validated.' };
};
