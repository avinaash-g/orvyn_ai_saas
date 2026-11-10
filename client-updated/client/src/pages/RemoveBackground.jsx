import { useState } from 'react';
import {
  Eraser,
  Sparkles,
  Upload,
  Download,
  Loader2,
  ExternalLink,
  Image as ImageIcon,
  X
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const RemoveBackground = () => {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [processedImage, setProcessedImage] = useState('');

  const { getToken } = useAuth();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        return toast.error('Image size must be under 5MB');
      }
      setImage(file);
      setPreviewUrl(URL.createObjectURL(file));
      setProcessedImage('');
    }
  };

  const handleClearImage = () => {
    setImage(null);
    setPreviewUrl('');
    setProcessedImage('');
  };

  const handleProcess = async (e) => {
    e.preventDefault();
    if (!image) return toast.error('Please upload an image');

    try {
      setLoading(true);
      setProcessedImage('');

      const token = await getToken({ skipCache: true });
      const formData = new FormData();
      formData.append('image', image);

      const { data } = await axios.post(
        '/api/ai/remove-image-background',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (data.success) {
        setProcessedImage(data.content);
        toast.success('Background extracted cleanly!');
      } else {
        toast.error(data.message || 'Failed to remove background');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!processedImage) return;
    const a = document.createElement('a');
    a.href = processedImage;
    a.download = `vortexai-cutout-${Date.now()}.png`;
    a.target = '_blank';
    a.click();
  };

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        <header className="page-header">
          <div className="page-icon is-amber"><Eraser size={18} /></div>
          <div>
            <h1 className="page-title">AI Background Eraser</h1>
            <p className="page-desc">
              Automated foreground segmentation to produce clean, transparent PNG cutouts for e-commerce and graphics.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Form */}
          <form onSubmit={handleProcess} className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title"><ImageIcon size={15} /> Source Image</h2>
                <p className="panel-sub">Select an image to isolate the subject.</p>
              </div>
            </div>

            <div className="panel-body form-stack">
              <div className="field">
                <label className="field-label">Upload image *</label>

                {!previewUrl ? (
                  <label className="dropzone">
                    <Upload size={18} className="text-primary" />
                    <span className="mt-1 text-xs font-semibold text-heading">Click to upload image</span>
                    <span className="text-[11px] text-muted">JPG, PNG or WEBP up to 5MB</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" required />
                  </label>
                ) : (
                  <div className="file-chip">
                    <div className="flex min-w-0 items-center gap-3">
                      <img src={previewUrl} alt="Source preview" className="h-10 w-10 rounded-lg border border-border object-cover" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-heading">{image?.name}</p>
                        <p className="font-mono text-[10px] text-muted">{(image?.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <button type="button" onClick={handleClearImage} className="icon-btn" title="Remove image">
                      <X size={14} />
                    </button>
                  </div>
                )}
              </div>

              <button disabled={loading || !image} className="saas-button w-full">
                {loading ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                {loading ? 'Segmenting foreground…' : 'Remove background'}
              </button>
            </div>
          </form>

          {/* Output */}
          <section className="panel flex min-h-[420px] flex-col">
            <div className="panel-head">
              <h2 className="panel-title"><ImageIcon size={15} /> Cutout Output</h2>
              {processedImage && (
                <div className="flex items-center gap-2">
                  <a href={processedImage} target="_blank" rel="noreferrer" className="saas-button-secondary saas-button-sm !no-underline">
                    <ExternalLink size={13} /> Fullscreen
                  </a>
                  <button onClick={handleDownload} className="saas-button saas-button-sm">
                    <Download size={13} /> Download cutout
                  </button>
                </div>
              )}
            </div>

            <div className="panel-body flex-1">
              {processedImage ? (
                <div className="flex items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-2 bg-[radial-gradient(#E7DFD6_1px,transparent_1px)] p-4 [background-size:12px_12px]">
                  <img src={processedImage} alt="Processed transparent deliverable" className="max-h-[400px] rounded-lg object-contain" />
                </div>
              ) : (
                <div className="empty-state h-full">
                  <div className="empty-icon"><Eraser size={18} /></div>
                  <h3 className="empty-title">Your cutout will appear here</h3>
                  <p className="empty-desc">Upload an image to preview and export a transparent PNG.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default RemoveBackground;