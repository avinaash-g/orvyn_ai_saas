import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import {
  Briefcase, Upload, Building2, MapPin,
  ExternalLink, Award, FileText, Loader2, CheckCircle2, Play, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import ExecutionPipeline from '../components/ExecutionPipeline';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export default function CareerCopilot() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [targetRole, setTargetRole] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [activeRunId, setActiveRunId] = useState(null);
  const [runStatus, setRunStatus] = useState(null);
  const [steps, setSteps] = useState([]);
  const [jobMatches, setJobMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const copilotExecutionSteps = [
    { title: '1. Resume Ingestion & AST Extraction', desc: 'Parses PDF document, structured career timeline, and credentials.' },
    { title: '2. Semantic Skill Vectorization', desc: 'Maps technical competencies against enterprise capability ontology.' },
    { title: '3. Real-Time Job Market Matching', desc: 'Queries active market opportunities and scores cosine similarity.' },
    { title: '4. ATS Gap Analysis', desc: 'Identifies missing keywords, qualification alignments, and scoring.' },
    { title: '5. Tailored Bullet Synthesis', desc: 'Synthesizes quantified, high-impact resume bullets for target roles.' }
  ];

  // Fetch existing matches on mount
  useEffect(() => {
    let isMounted = true;

    const fetchMatches = async () => {
      if (!isLoaded || !isSignedIn) return;

      try {
        const token = await getToken({ skipCache: true });
        if (!token || !isMounted) return;

        const { data } = await axios.get('/api/agent/career/matches', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (isMounted && data.success) {
          setJobMatches(data.matches || []);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load career matches:', err.message);
        }
      }
    };

    fetchMatches();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, isSignedIn, getToken]);

  // Trigger Career Copilot execution
  const handleStartCareerAgent = async (e) => {
    e.preventDefault();
    if (!isLoaded || !isSignedIn) return toast.error('Please sign in to run the agent.');
    if (!targetRole.trim()) return toast.error('Please specify a target job role.');
    if (!resumeFile) return toast.error('Please select a PDF resume.');

    try {
      setLoading(true);
      setHasStarted(true);
      setSteps([]);
      setRunStatus('running');

      const token = await getToken({ skipCache: true });
      if (!token) {
        setLoading(false);
        return toast.error('Authentication token not ready.');
      }

      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('targetRole', targetRole);

      const { data } = await axios.post('/api/agent/career/run', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (data.success) {
        setActiveRunId(data.runId);
        toast.success('Career Copilot activated! Evaluating resume against market...');
      } else {
        toast.error(data.message || 'Failed to start Career Copilot');
        setLoading(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
      setLoading(false);
    }
  };

  // Poll execution status & refetch matches on completion
  useEffect(() => {
    if (!activeRunId || runStatus === 'completed' || runStatus === 'failed') return;

    const interval = setInterval(async () => {
      try {
        const token = await getToken({ skipCache: true });
        if (!token) return;

        const { data } = await axios.get(`/api/agent/content/status/${activeRunId}`, {
          headers: { Authorization: `Bearer ${token}` },
          validateStatus: (status) => status < 500
        });

        if (data.success) {
          setSteps(data.steps || []);
          if (data.run) {
            setRunStatus(data.run.status);
            if (data.run.status === 'completed' || data.run.status === 'failed') {
              setLoading(false);
              clearInterval(interval);
              if (data.run.status === 'completed') {
                toast.success('Career Analysis & Job Matching Complete!');

                const matchesRes = await axios.get('/api/agent/career/matches', {
                  headers: { Authorization: `Bearer ${token}` }
                });
                if (matchesRes.data?.success) {
                  setJobMatches(matchesRes.data.matches || []);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Polling error:', err.message);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [activeRunId, runStatus, getToken]);

  const parsingStep = steps.find(s => s.step_name === 'resume_parsing');

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon is-mint"><Briefcase size={18} /></div>
          <div>
            <h1 className="page-title">AI Career Copilot Agent</h1>
            <p className="page-desc">
              Autonomous resume parsing, semantic ATS scoring, live vacancy matching, and tailored bullet point synthesis.
            </p>
          </div>
        </header>

        {/* Input form */}
        <form onSubmit={handleStartCareerAgent} className="panel panel-body">
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
            <div className="field">
              <label className="field-label">Target role / job title *</label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Lead Full-Stack Engineer / AI Systems Architect"
                className="saas-input"
                disabled={loading}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Resume (PDF) *</label>
              {resumeFile ? (
                <div className="file-chip !py-[5px]">
                  <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-heading">
                    <FileText size={14} className="shrink-0 text-mint" />
                    <span className="truncate">{resumeFile.name}</span>
                  </span>
                  <button type="button" onClick={() => setResumeFile(null)} disabled={loading} className="icon-btn !h-6 !w-6" title="Remove file">
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <label className="saas-input flex cursor-pointer items-center gap-2 border-dashed text-xs text-muted hover:border-primary">
                  <Upload size={14} className="text-primary" />
                  <span className="truncate">Select PDF (max 5MB)…</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    className="hidden"
                    disabled={loading}
                    required
                  />
                </label>
              )}
            </div>

            <button type="submit" disabled={loading} className="saas-button is-mint">
              {loading ? <Loader2 size={15} className="spin" /> : <Play size={15} />}
              {loading ? 'Running…' : 'Launch Copilot'}
            </button>
          </div>
        </form>

        {hasStarted && (
          <ExecutionPipeline
            steps={copilotExecutionSteps}
            backendSteps={steps}
            runStatus={runStatus}
            title="Career Copilot Execution Trace"
            subtitle="Sequential stages: Resume is deconstructed, matched with live vacancy vectors, then tailored."
          />
        )}

        {/* Extracted profile */}
        {parsingStep?.output && (
          <section className="panel panel-body !border-l-[3px] !border-l-mint">
            <h3 className="panel-title mb-2"><Award size={15} className="!text-mint" /> Extracted candidate profile</h3>
            <p className="text-[13px] leading-relaxed text-body">{parsingStep.output.experienceSummary}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {parsingStep.output.topSkills?.map((skill, idx) => (
                <span key={idx} className="saas-badge is-success font-mono">{skill}</span>
              ))}
            </div>
          </section>
        )}

        {/* Matches */}
        {jobMatches.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="panel-title"><CheckCircle2 size={15} className="!text-mint" /> Matched openings & tailored resumes</h2>
              <span className="font-mono text-[11px] text-muted">{jobMatches.length} evaluated</span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {jobMatches.map((job) => (
                <div key={job.id} className="saas-card panel-body flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-heading">{job.job_title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="flex items-center gap-1.5"><Building2 size={13} className="text-primary" /> {job.company}</span>
                        <span className="flex items-center gap-1.5"><MapPin size={13} className="text-mint" /> {job.location}</span>
                      </div>
                    </div>

                    <span className={`saas-badge shrink-0 font-mono ${job.match_score >= 80 ? 'is-success' : 'is-warning'}`}>
                      {job.match_score}% ATS match
                    </span>
                  </div>

                  {job.tailored_resume_bullets && (
                    <div className="reader !p-3.5">
                      <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-heading">
                        <FileText size={13} className="text-primary" /> Tailored resume bullets
                      </h4>
                      <p className="whitespace-pre-line font-mono text-xs leading-relaxed text-body">
                        {job.tailored_resume_bullets}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-border-subtle pt-2.5">
                    <span className="font-mono text-[11px] uppercase text-muted">Status: {job.status}</span>
                    {job.job_url && (
                      <a
                        href={job.job_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold"
                      >
                        Apply for opening <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}