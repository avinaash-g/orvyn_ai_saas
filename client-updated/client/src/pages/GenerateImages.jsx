import { useState } from 'react';
import {
  Image as ImageIcon,
  Sparkles,
  Download,
  Loader2,
  ExternalLink,
  Share2
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const STYLES = [
  'Realistic',
  'Ghibli Style',
  'Anime Style',
  'Cyberpunk Studio',
  '3D Render',
  'Fantasy Art',
  'Minimalist Vector',
  'Portrait Cinematic'
];

const GenerateImages = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('Realistic');
  const [publish, setPublish] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState('');

  const { getToken } = useAuth();

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return toast.error('Please describe your image');

    try {
      setLoading(true);
      setGeneratedImage('');

      const fullPrompt = `Generate an image of ${prompt.trim()} in the style ${selectedStyle}`;
      const token = await getToken({ skipCache: true });

      const { data } = await axios.post(
        '/api/ai/generate-image',
        { prompt: fullPrompt, publish },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        setGeneratedImage(data.content);
        toast.success('Visual asset synthesized!');
      } else {
        toast.error(data.message || 'Failed to generate image');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const a = document.createElement('a');
    a.href = generatedImage;
    a.download = `vortexai-image-${Date.now()}.png`;
    a.target = '_blank';
    a.click();
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon is-mint"><Sparkles size={18} /></div>
          <div>
            <h1 className="page-title">Generative Image Studio</h1>
            <p className="page-desc">
              Synthesize high-fidelity visuals, marketing creative, and art with neural diffusion models.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Config */}
          <form onSubmit={handleGenerate} className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><Sparkles size={15} /> Prompt & Style</h2>
                <p className="panel-sub">Describe the visual and pick a rendering style.</p>
              </div>
            </div>

            <div className="panel-body form-stack">
              <div className="field">
                <label className="field-label">Image prompt *</label>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. An obsidian command deck with holographic displays overlooking an orbital colony, cinematic lighting…"
                  className="saas-input resize-none"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label">Style preset</label>
                <div className="flex flex-wrap gap-1.5">
                  {STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setSelectedStyle(style)}
                      className={`chip is-mint ${selectedStyle === style ? 'is-active' : ''}`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <label htmlFor="publishCommunity" className="flex cursor-pointer select-none items-center gap-2 text-xs text-body">
                <input
                  type="checkbox"
                  id="publishCommunity"
                  checked={publish}
                  onChange={(e) => setPublish(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded accent-mint"
                />
                Share this render to the Community Showcase
              </label>

              <button type="submit" disabled={loading} className="saas-button is-mint w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <ImageIcon size={15} />}
                {loading ? 'Synthesizing…' : 'Generate image'}
              </button>
            </div>
          </form>

          {/* Output */}
          <section className="panel flex min-h-[460px] flex-col">
            <div className="panel-head">
              <h2 className="panel-title"><ImageIcon size={15} /> Output Canvas</h2>
              {generatedImage && (
                <div className="flex items-center gap-2">
                  <a href={generatedImage} target="_blank" rel="noreferrer" className="saas-button-secondary saas-button-sm !no-underline">
                    <ExternalLink size={13} /> Fullscreen
                  </a>
                  <button onClick={handleDownload} className="saas-button is-mint saas-button-sm">
                    <Download size={13} /> Download PNG
                  </button>
                </div>
              )}
            </div>

            <div className="panel-body flex-1">
              {generatedImage ? (
                <div className="reader flex items-center justify-center !p-2">
                  <img
                    src={generatedImage}
                    alt="AI deliverable"
                    className="h-auto max-h-[500px] w-full rounded-lg object-contain"
                  />
                </div>
              ) : (
                <div className="empty-state h-full">
                  <div className="empty-icon"><ImageIcon size={18} /></div>
                  <h3 className="empty-title">Your image will appear here</h3>
                  <p className="empty-desc">Write a prompt and choose a style preset to render your visual.</p>
                </div>
              )}
            </div>

            {generatedImage && (
              <div className="panel-foot">
                <span>Preset: {selectedStyle}</span>
                <span className="flex items-center gap-1 text-mint">
                  <Share2 size={12} /> {publish ? 'Public in showcase' : 'Private workspace'}
                </span>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default GenerateImages;