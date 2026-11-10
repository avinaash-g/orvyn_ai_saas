import { useState, useEffect } from 'react';

export function useAgentStream(runId, token) {
  const [steps, setSteps] = useState([]);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    if (!runId || !token) return;

    // Use EventSourcePolyfill or query parameter token for SSE authentication
    const eventSource = new EventSource(`${import.meta.env.VITE_BASE_URL}/api/agents/content/stream/${runId}?token=${token}`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      setSteps((prevSteps) => {
        const existingIndex = prevSteps.findIndex(s => s.stepName === data.stepName);
        if (existingIndex >= 0) {
          const updated = [...prevSteps];
          updated[existingIndex] = data;
          return updated;
        }
        return [...prevSteps, data];
      });

      if (data.stepName === 'agent_complete') {
        setIsCompleted(true);
        eventSource.close();
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => eventSource.close();
  }, [runId, token]);

  return { steps, isCompleted };
}