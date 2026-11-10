import { useState, useEffect } from 'react';
import {
  Layers,
  Sparkles,
  Code2,
  FileText,
  FileCode2,
  Image as ImageIcon,
  Calendar,
  ArrowUpRight,
  Search,
  Activity,
  Briefcase,
  ShieldAlert
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL || 'http://localhost:3000';

const QUICK_LINKS = [
  { to: '/ai/agent-workspace', title: 'Agent Studio', sub: 'Orchestration', icon: Sparkles, tone: 'text-primary' },
  { to: '/ai/code-auditor', title: 'Code Auditor', sub: 'OWASP scan', icon: ShieldAlert, tone: 'text-rose' },
  { to: '/ai/generate-code', title: 'Code Generator', sub: 'Polyglot', icon: Code2, tone: 'text-mint' },
  { to: '/ai/career-copilot', title: 'Career Copilot', sub: 'ATS matcher', icon: Briefcase, tone: 'text-amber' }
];

const Dashboard = () => {
  const [creations, setCreations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [stats, setStats] = useState({
    totalCreations: 0,
    activeAgents: 3
  });

  const { getToken } = useAuth();

  useEffect(() => {
    let ignore = false;

    const loadData = async () => {
      try {
        const token = await getToken({ skipCache: true });
        const { data } = await axios.get('/api/user/get-user-creations', {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!ignore && data?.success) {
          const userCreations = Array.isArray(data.creations) ? data.creations : [];
          setCreations(userCreations);
          setStats({
            totalCreations: userCreations.length,
            activeAgents: 3
          });
        }
      } catch {
        if (!ignore) {
          toast.error('Failed to load dashboard data');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      ignore = true;
    };
  }, [getToken]);

  const getTypeBadge = (type) => {
    const map = {
      article: { icon: FileText, label: 'Article' },
      code: { icon: Code2, label: 'Code' },
      readme: { icon: FileCode2, label: 'README' },
      image: { icon: ImageIcon, label: 'Image' },
      'resume-review': { icon: Briefcase, label: 'Resume' },
      'content_studio': { icon: Sparkles, label: 'Campaign' }
    };

    const target = map[type] || { icon: FileText, label: type || 'Output' };
    const Icon = target.icon;

    return (
      <span className="saas-badge">
        <Icon size={12} />
        {target.label}
      </span>
    );
  };

  const getSourceBadge = (source) => {
    if (source === 'extension') {
      return (
        <span className="saas-badge !border-sky-500/30 !bg-sky-500/10 !text-sky-400 font-medium">
          <Sparkles size={11} className="text-sky-400" />
          Extension
        </span>
      );
    }
    return null;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recent';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return String(dateStr);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'Recent';
    }
  };

  const filteredCreations = creations.filter((item) => {
    const promptText = typeof item?.prompt === 'string' ? item.prompt.toLowerCase() : '';
    const matchesSearch = promptText.includes(searchQuery.toLowerCase());
    
    // Supports filtering by specific generation types or specifically for companion extensions
    const matchesFilter =
      activeFilter === 'all' ||
      (activeFilter === 'extension' ? item?.source === 'extension' : item?.type === activeFilter);

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="saas-page page-scroll">
      <div className="page-wrap">
        {/* Stats */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="saas-card flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted">Total generations</p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight text-heading">{stats.totalCreations}</h3>
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-mint">
                <Activity size={12} /> Systems operational
              </p>
            </div>
            <div className="page-icon"><Layers size={18} /></div>
          </div>

          <div className="saas-card flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted">Active workspaces</p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight text-heading">Multi-Agent Engine</h3>
              <p className="mt-1 text-[11px] text-muted">Sequential execution enabled</p>
            </div>
            <div className="page-icon"><Sparkles size={18} /></div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {QUICK_LINKS.map(({ to, title, sub, icon: Icon, tone }) => (
            <Link key={to} to={to} className="saas-card group flex items-center justify-between gap-2 p-3 !no-underline">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-surface-2 ${tone}`}>
                  <Icon size={15} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-heading">{title}</p>
                  <p className="truncate text-[11px] text-muted">{sub}</p>
                </div>
              </div>
              <ArrowUpRight size={15} className="shrink-0 text-muted transition group-hover:text-primary" />
            </Link>
          ))}
        </div>

        {/* History */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Generation history</h2>
              <p className="panel-sub">Audit log of all synthesized outputs and campaign assets.</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="input-icon sm:w-56">
                <Search size={14} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter logs…"
                  className="saas-input !min-h-[32px] !text-xs"
                />
              </div>

              <select
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
                className="saas-input !min-h-[32px] !w-auto !text-xs"
              >
                <option value="all">All</option>
                <option value="extension">✨ Extension Only</option>
                <option value="article">Articles</option>
                <option value="code">Code</option>
                <option value="readme">READMEs</option>
                <option value="image">Images</option>
                <option value="resume-review">Resumes</option>
              </select>
            </div>
          </div>

          <div className="panel-body flex flex-col gap-2">
            {loading ? (
              <div className="py-12 text-center text-xs text-muted">Loading history…</div>
            ) : filteredCreations.length > 0 ? (
              filteredCreations.map((item, index) => (
                <div key={item.id || index} className="list-row justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-heading">
                      {item.prompt || 'Untitled generation'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                      <Calendar size={11} />
                      {formatDate(item.created_at || item.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {getSourceBadge(item.source)}
                    {getTypeBadge(item.type)}
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state !py-12">
                <div className="empty-icon"><FileText size={18} /></div>
                <p className="empty-title">No generations recorded yet</p>
                <p className="empty-desc">Outputs from any studio or the browser extension will show up here.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;