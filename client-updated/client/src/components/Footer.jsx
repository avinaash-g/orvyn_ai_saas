import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-white border-t border-[#E7DFD6] py-12 px-6 lg:px-8 text-[#25232A]">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="group flex items-center gap-2.5" aria-label="OrvynAI Home">
              <div className="w-8 h-8 rounded-lg bg-[#FFFCF9] border border-[#6B2FA0]/40 flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#6B2FA0]" aria-hidden="true">
                  <path d="M12 2.8l1.65 6.55L20.2 11l-6.55 1.65L12 19.2l-1.65-6.55L3.8 11l6.55-1.65L12 2.8Z" fill="currentColor" />
                  <path d="M18.2 3.8l.55 2.05 2.05.55-.55.55-.55 2.05-.55-2.05-2.05-.55 2.05-.55.55-2.05Z" fill="#16835D" opacity=".85" />
                </svg>
              </div>
              <span className="text-xl font-extrabold tracking-tight text-[#25232A]">
                Orvyn<span className="text-[#6B2FA0]">AI</span>
              </span>
            </Link>
            <p className="text-xs text-[#77727D] leading-relaxed max-w-xs">
              Enterprise autonomous multi-agent platform for content generation, OWASP security auditing, and code synthesis.
            </p>
          </div>

          {/* Autonomous Agents */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#6B2FA0]">Autonomous Agents</h4>
            <div className="flex flex-col space-y-2 text-xs text-[#77727D]">
              <Link to="/ai/agent-workspace" className="hover:text-[#25232A] transition">Agent Workspace</Link>
              <Link to="/ai/code-auditor" className="hover:text-[#25232A] transition">Code Auditor</Link>
              <Link to="/ai/career-copilot" className="hover:text-[#25232A] transition">Career Copilot</Link>
            </div>
          </div>

          {/* Dev & Creative Tools */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#16835D]">Engineering & Vision</h4>
            <div className="flex flex-col space-y-2 text-xs text-[#77727D]">
              <Link to="/ai/generate-code" className="hover:text-[#25232A] transition">AI Code Generator</Link>
              <Link to="/ai/generate-readme" className="hover:text-[#25232A] transition">README Architect</Link>
              <Link to="/ai/generate-images" className="hover:text-[#25232A] transition">Image Diffusion</Link>
              <Link to="/ai/write-article" className="hover:text-[#25232A] transition">Article Writer</Link>
            </div>
          </div>

          {/* Platform */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#25232A]">Platform</h4>
            <div className="flex flex-col space-y-2 text-xs text-[#77727D]">
              <Link to="/ai" className="hover:text-[#25232A] transition">Mission Control</Link>
              <Link to="/ai/community" className="hover:text-[#25232A] transition">Community Showcase</Link>
              <a href="#pricing" className="hover:text-[#25232A] transition">Enterprise Plans</a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-[#E7DFD6] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#77727D]">
          <p>© {new Date().getFullYear()} OrvynAI. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="text-[#16835D] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16835D] inline-block" />
              API Nominal
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;