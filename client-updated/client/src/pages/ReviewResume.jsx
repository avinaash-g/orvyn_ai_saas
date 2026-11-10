import { useState } from 'react';
import {
  FileText,
  Sparkles,
  Upload,
  Copy,
  Download,
  Loader2,
  Check,
  FileCheck2,
  X,
  Award
} from 'lucide-react';
import MarkdownRenderer from '../components/MarkdownRenderer';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { copyToClipboard, downloadTextFile } from '../utils/exportUtils';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ReviewResume = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState('');
  const [copied, setCopied] = useState(false);

  const { getToken } = useAuth();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        return toast.error('Only PDF documents are supported');
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        return toast.error('PDF file size must be under 5MB');
      }
      setFile(selectedFile);
      setReview('');
    }
  };

  const handleClearFile = () => {
    setFile(null);
    setReview('');
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a PDF resume');

    try {
      setLoading(true);
      setReview('');
      setCopied(false);

      const token = await getToken({ skipCache: true });
      const formData = new FormData();
      formData.append('resume', file);

      const { data } = await axios.post(
        '/api/ai/resume-review',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (data.success) {
        setReview(data.content);
        toast.success('Resume review complete!');
      } else {
        toast.error(data.message || 'Failed to review resume');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (review && (await copyToClipboard(review))) {
      setCopied(true);
      toast.success('Review feedback copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon is-mint"><Award size={18} /></div>
          <div>
            <h1 className="page-title">ATS Resume Reviewer & Optimizer</h1>
            <p className="page-desc">
              Deep semantic inspection of work history, ATS parser pass rates, keyword density, and actionable critique.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Form */}
          <form onSubmit={handleReview} className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><FileText size={15} /> Document Upload</h2>
                <p className="panel-sub">Upload your resume PDF for a full evaluation.</p>
              </div>
            </div>

            <div className="panel-body form-stack">
              <div className="field">
                <label className="field-label">Resume file (PDF) *</label>

                {!file ? (
                  <label className="dropzone">
                    <Upload size={18} className="text-primary" />
                    <span className="mt-1 text-xs font-semibold text-heading">Click to upload resume</span>
                    <span className="text-[11px] text-muted">PDF documents only, up to 5MB</span>
                    <input type="file" accept="application/pdf" onChange={handleFileChange} className="hidden" required />
                  </label>
                ) : (
                  <div className="file-chip">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-mint-light text-mint">
                        <FileCheck2 size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-heading">{file.name}</p>
                        <p className="font-mono text-[10px] text-muted">{(file.size / 1024).toFixed(1)} KB · PDF</p>
                      </div>
                    </div>
                    <button type="button" onClick={handleClearFile} className="icon-btn" title="Remove file">
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              <button disabled={loading || !file} className="saas-button is-mint w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {loading ? 'Evaluating resume…' : 'Run ATS review'}
              </button>
            </div>
          </form>

          {/* Output */}
          <section className="panel flex min-h-[440px] flex-col">
            <div className="panel-head">
              <h2 className="panel-title"><FileCheck2 size={15} /> Analysis & ATS Feedback</h2>
              {review && (
                <div className="flex items-center gap-2">
                  <button onClick={handleCopy} className="saas-button-secondary saas-button-sm">
                    {copied ? <Check size={13} className="text-mint" /> : <Copy size={13} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={() => downloadTextFile('vortexai-resume-critique', review, 'md')}
                    className="saas-button saas-button-sm"
                  >
                    <Download size={13} /> Export report
                  </button>
                </div>
              )}
            </div>

            <div className="panel-body flex-1">
              {review ? (
                <div className="reader max-h-[600px]">
                  <MarkdownRenderer>{review}</MarkdownRenderer>
                </div>
              ) : (
                <div className="empty-state h-full">
                  <div className="empty-icon"><FileText size={18} /></div>
                  <h3 className="empty-title">Your review will appear here</h3>
                  <p className="empty-desc">Upload a resume PDF to get actionable critique, ATS scoring, and structural recommendations.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ReviewResume;