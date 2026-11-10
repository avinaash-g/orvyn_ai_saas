/*global chrome*/

// 1. Establish isolated Shadow Root container
let hostElement = document.getElementById("orvynai-companion-host");
if (!hostElement) {
  hostElement = document.createElement("div");
  hostElement.id = "orvynai-companion-host";
  hostElement.style.cssText = "all: initial; position: absolute; z-index: 2147483647;";
  document.documentElement.appendChild(hostElement);
}

const shadowRoot = hostElement.shadowRoot || hostElement.attachShadow({ mode: "open" });

let activePanel = null;
let currentSelection = "";
let lastFocusedInput = null;

// Track active inputs on host webpage for direct insertion
document.addEventListener("focusin", (e) => {
  const target = e.target;
  if (
    target &&
    (target.tagName === "TEXTAREA" ||
      target.tagName === "INPUT" ||
      target.isContentEditable)
  ) {
    lastFocusedInput = target;
  }
});

const SHADOW_STYLES = `
  * {
    box-sizing: border-box;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }

  .trigger-bubble {
    position: absolute;
    background: #0f172a;
    color: #38bdf8;
    padding: 6px 14px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
    border: 1px solid rgba(56, 189, 248, 0.4);
    user-select: none;
    transition: transform 0.15s ease;
    z-index: 2147483647;
  }
  .trigger-bubble:hover {
    transform: scale(1.05);
  }

  .context-pill-trigger {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: linear-gradient(135deg, #090d16, #0f172a);
    color: #38bdf8;
    padding: 10px 18px;
    border-radius: 24px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(56, 189, 248, 0.4);
    display: flex;
    align-items: center;
    gap: 8px;
    z-index: 2147483646;
    transition: transform 0.2s ease, border-color 0.2s ease;
  }
  .context-pill-trigger:hover {
    transform: translateY(-2px);
    border-color: #38bdf8;
  }

  .agent-panel {
    position: fixed;
    width: 420px;
    max-height: 85vh;
    background: #0f172a;
    color: #f8fafc;
    border-radius: 16px;
    border: 1px solid rgba(56, 189, 248, 0.3);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
    z-index: 2147483647;
    display: flex;
    flex-direction: column;
    padding: 16px;
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    cursor: grab;
    user-select: none;
  }
  .panel-header:active {
    cursor: grabbing;
  }

  .tab-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 3px;
    margin-bottom: 12px;
  }

  .tab-btn {
    padding: 6px 2px;
    font-size: 10px;
    font-weight: 600;
    border-radius: 6px;
    border: none;
    cursor: pointer;
    background: #1e293b;
    color: #94a3b8;
    transition: all 0.15s ease;
  }
  .tab-btn.active {
    background: #0284c7;
    color: #ffffff;
  }

  .prompt-box {
    width: 100%;
    height: 85px;
    background: #020617;
    border: 1px solid #334155;
    border-radius: 8px;
    color: #f1f5f9;
    padding: 8px;
    font-size: 12px;
    resize: none;
    outline: none;
    margin-bottom: 10px;
  }
  .prompt-box:focus {
    border-color: #38bdf8;
  }

  .execute-btn {
    width: 100%;
    padding: 9px;
    background: linear-gradient(135deg, #0284c7, #6366f1);
    border: none;
    border-radius: 8px;
    color: #fff;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
    margin-bottom: 10px;
  }
  .execute-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .output-box {
    flex: 1;
    overflow-y: auto;
    background: #020617;
    border: 1px solid #1e293b;
    border-radius: 8px;
    padding: 10px;
    font-size: 12px;
    line-height: 1.6;
    color: #cbd5e1;
    min-height: 100px;
    max-height: 270px;
  }

  .action-btn {
    background: #1e293b;
    color: #38bdf8;
    border: 1px solid rgba(56, 189, 248, 0.2);
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 11px;
    cursor: pointer;
    font-weight: 600;
    transition: background 0.15s ease;
  }
  .action-btn:hover {
    background: #334155;
  }
`;

function injectStyles() {
  if (!shadowRoot.querySelector("style")) {
    const styleEl = document.createElement("style");
    styleEl.textContent = SHADOW_STYLES;
    shadowRoot.appendChild(styleEl);
  }
}
injectStyles();

function parseMarkdown(md) {
  if (!md) return "";
  return md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/```([a-zA-Z]*)\n([\s\S]*?)```/g, (_, lang, code) => {
      return `<pre style="background:#090d16; border:1px solid #1e293b; padding:8px; border-radius:6px; overflow-x:auto; margin:6px 0; color:#38bdf8; font-family:monospace; font-size:11px;"><code>${code.trim()}</code></pre>`;
    })
    .replace(/`([^`]+)`/g, '<code style="background:#1e293b; color:#38bdf8; padding:2px 4px; border-radius:4px; font-family:monospace; font-size:11px;">$1</code>')
    .replace(/^### (.*$)/gim, '<h4 style="color:#f8fafc; font-size:12px; font-weight:700; margin:10px 0 4px; border-bottom:1px solid #1e293b; padding-bottom:3px;">$1</h4>')
    .replace(/^## (.*$)/gim, '<h3 style="color:#38bdf8; font-size:13px; font-weight:700; margin:10px 0 6px;">$1</h3>')
    .replace(/^# (.*$)/gim, '<h2 style="color:#38bdf8; font-size:14px; font-weight:800; margin:12px 0 8px;">$1</h2>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#fff;">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em style="color:#cbd5e1;">$1</em>')
    .replace(/^\s*[-*]\s+(.*)$/gim, '<li style="margin-left:14px; margin-bottom:3px; list-style-type:disc;">$1</li>')
    .replace(/\n\n/g, '<div style="margin-bottom:6px;"></div>')
    .replace(/\n/g, '<br/>');
}

function detectContentType(text) {
  if (!text) return "summarize";
  const trimmed = text.trim();
  const codeIndicators = [
    /function\s*\w*\s*\(/,
    /const\s+\w+\s*=/,
    /let\s+\w+\s*=/,
    /import\s+.*from/,
    /def\s+\w+\(/,
    /class\s+\w+/,
    /[{}[\];]/,
    /console\.(log|error)/
  ];
  return codeIndicators.filter((r) => r.test(trimmed)).length >= 2 ? "audit" : "summarize";
}

// GitHub Repo context helper
function getGitHubRepoContext() {
  if (window.location.hostname !== "github.com") return null;
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts.length < 2) return null;

  const repoName = pathParts[1];
  const aboutElem = document.querySelector('p.f4') || document.querySelector('.BorderGrid-cell p');
  const description = aboutElem ? aboutElem.innerText.trim() : `A GitHub project named ${repoName}`;

  const langElements = document.querySelectorAll('[data-ga-click*="Repository, language"] span, .Progress-item');
  const languages = Array.from(langElements)
    .map((el) => el.innerText.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(", ") || "JavaScript, TypeScript";

  return { repoName, description, languages };
}

// Job posting context helper (LinkedIn, Indeed, etc.)
function getJobPostingContext() {
  const host = window.location.hostname;
  let jobText = "";
  let roleTitle = "";

  if (host.includes("linkedin.com")) {
    const titleEl = document.querySelector(".job-details-jobs-unified-top-card__job-title, .jobs-unified-top-card__job-title");
    const descEl = document.querySelector(".jobs-description__content, #job-details");
    roleTitle = titleEl ? titleEl.innerText.trim() : "Target Role";
    jobText = descEl ? descEl.innerText.trim() : "";
  } else if (host.includes("indeed.com")) {
    const titleEl = document.querySelector(".jobsearch-JobInfoHeader-title");
    const descEl = document.querySelector("#jobDescriptionText");
    roleTitle = titleEl ? titleEl.innerText.trim() : "Target Role";
    jobText = descEl ? descEl.innerText.trim() : "";
  }

  if (jobText.length > 100) {
    return { roleTitle, jobText };
  }
  return null;
}

// Injects contextual page pills (GitHub README or ATS Optimizer)
function checkAndInjectContextPills() {
  const repoData = getGitHubRepoContext();
  if (repoData && !shadowRoot.getElementById("orvynai-context-pill")) {
    const pill = document.createElement("div");
    pill.id = "orvynai-context-pill";
    pill.className = "context-pill-trigger";
    pill.innerHTML = `<span>⚡</span> <span>Generate README for ${repoData.repoName}</span>`;
    pill.addEventListener("click", () => {
      openOrvynAIPanel(
        `Project: ${repoData.repoName}\nDescription: ${repoData.description}\nStack: ${repoData.languages}`,
        "readme"
      );
    });
    shadowRoot.appendChild(pill);
    return;
  }

  const jobData = getJobPostingContext();
  if (jobData && !shadowRoot.getElementById("orvynai-context-pill")) {
    const pill = document.createElement("div");
    pill.id = "orvynai-context-pill";
    pill.className = "context-pill-trigger";
    pill.innerHTML = `<span>💼</span> <span>Extract ATS Keywords for ${jobData.roleTitle.slice(0, 22)}</span>`;
    pill.addEventListener("click", () => {
      openOrvynAIPanel(jobData.jobText, "ats-keywords");
    });
    shadowRoot.appendChild(pill);
  }
}

checkAndInjectContextPills();

// Highlight selection listener
document.addEventListener("mouseup", (event) => {
  const selectedText = window.getSelection().toString().trim();
  const existingBubble = shadowRoot.getElementById("orvynai-floating-trigger");

  if (!selectedText) {
    if (existingBubble) existingBubble.remove();
    currentSelection = "";
    return;
  }

  currentSelection = selectedText;
  if (existingBubble) existingBubble.remove();

  const bubble = document.createElement("div");
  bubble.id = "orvynai-floating-trigger";
  bubble.className = "trigger-bubble";
  bubble.innerText = "✨ OrvynAI";
  bubble.style.left = `${event.pageX + 12}px`;
  bubble.style.top = `${Math.max(0, event.pageY - 40)}px`;

  bubble.addEventListener("mousedown", (e) => e.stopPropagation());
  bubble.addEventListener("click", (e) => {
    e.stopPropagation();
    const textToAnalyze = currentSelection || window.getSelection().toString().trim();
    bubble.remove();
    openOrvynAIPanel(textToAnalyze);
  });

  shadowRoot.appendChild(bubble);
});

// Runtime message listener for keyboard commands and image bg removal
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TRIGGER_PANEL_KEYBOARD") {
    const text = window.getSelection().toString().trim();
    openOrvynAIPanel(text);
  }

  if (msg.type === "TRIGGER_IMAGE_BG_REMOVAL" && msg.imageUrl) {
    openOrvynAIPanel("");

    const output = shadowRoot.querySelector("#output-area");
    const textarea = shadowRoot.querySelector("#prompt-input");
    const runBtn = shadowRoot.querySelector("#run-btn");
    const tabs = shadowRoot.querySelectorAll(".tab-btn");

    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tool === "image"));
    textarea.value = `Remove background: ${msg.imageUrl}`;
    runBtn.disabled = true;
    runBtn.innerText = "Processing...";
    output.innerHTML = '<span style="color:#94a3b8;">🪄 Removing background via Cloudinary...</span>';

    chrome.runtime.sendMessage(
      {
        type: "ORVYNAI_API",
        endpoint: "http://localhost:3000/api/ai/extension-run",
        tool: "remove-bg",
        imageUrl: msg.imageUrl
      },
      (res) => {
        runBtn.disabled = false;
        runBtn.innerText = "Execute Task";

        if (!res?.ok) {
          output.innerHTML = `<span style="color:#f87171;">Execution Error: ${res?.error || "Failed to process image"}</span>`;
          return;
        }

        const transparentUrl = res.data?.content;
        output.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
            <img src="${transparentUrl}" alt="Isolated Asset" style="max-width:100%; max-height:180px; object-fit:contain; border-radius:8px; border:1px solid #334155; background: repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%) 50% / 16px 16px;" />
            <a href="${transparentUrl}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8; font-size:11px; text-decoration:none;">Open Transparent PNG ↗</a>
          </div>
        `;
      }
    );
  }
});

function openOrvynAIPanel(initialText, forcedTool = null) {
  injectStyles();
  if (activePanel) activePanel.remove();

  const panel = document.createElement("div");
  panel.id = "orvynai-agent-panel";
  panel.className = "agent-panel";
  panel.style.top = "60px";
  panel.style.right = "24px";

  let currentTool = forcedTool || detectContentType(initialText);

  panel.innerHTML = `
    <div class="panel-header" id="panel-drag-handle">
      <div style="display:flex; align-items:center; gap:6px;">
        <span style="font-weight:700; font-size:13px; color:#38bdf8;">✨ OrvynAI Companion</span>
        <span style="font-size:10px; background:#1e293b; color:#34d399; padding:2px 6px; border-radius:10px;">Active</span>
      </div>
      <button id="close-btn" style="background:transparent; border:none; color:#94a3b8; font-size:16px; cursor:pointer;">✕</button>
    </div>

    <!-- 6 Tabs: Summary, Explain, Audit, Article, README, and ATS -->
    <div class="tab-grid">
      <button class="tab-btn" data-tool="summarize">Summary</button>
      <button class="tab-btn" data-tool="explain">Explain</button>
      <button class="tab-btn" data-tool="audit">Audit</button>
      <button class="tab-btn" data-tool="article">Article</button>
      <button class="tab-btn" data-tool="readme">README</button>
      <button class="tab-btn" data-tool="ats-keywords">ATS</button>
    </div>

    <textarea class="prompt-box" id="prompt-input" placeholder="Paste job description or highlight text..."></textarea>
    <button class="execute-btn" id="run-btn">Execute Task</button>

    <div style="display:flex; flex-direction:column; flex:1;">
      <div class="output-box" id="output-area">Output will appear here...</div>
      <div id="action-bar-slot"></div>
    </div>
  `;

  shadowRoot.appendChild(panel);
  activePanel = panel;

  panel.addEventListener("mousedown", (e) => e.stopPropagation());

  // Draggable physics
  const dragHandle = panel.querySelector("#panel-drag-handle");
  let isDragging = false;
  let offsetX = 0;
  let offsetY = 0;

  dragHandle.addEventListener("mousedown", (e) => {
    if (e.target.id === "close-btn") return;
    isDragging = true;
    const rect = panel.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    e.preventDefault();
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDragging || !activePanel) return;
    panel.style.left = `${Math.max(10, e.clientX - offsetX)}px`;
    panel.style.top = `${Math.max(10, e.clientY - offsetY)}px`;
    panel.style.right = "auto";
  });

  window.addEventListener("mouseup", () => {
    isDragging = false;
  });

  const textarea = panel.querySelector("#prompt-input");
  const output = panel.querySelector("#output-area");
  const actionBarSlot = panel.querySelector("#action-bar-slot");
  const runBtn = panel.querySelector("#run-btn");
  const tabs = panel.querySelectorAll(".tab-btn");

  textarea.value = initialText || "";

  const syncTabs = (tool) => {
    tabs.forEach((t) => {
      t.classList.toggle("active", t.dataset.tool === tool);
    });
    currentTool = tool;
  };
  syncTabs(currentTool);

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => syncTabs(tab.dataset.tool));
  });

  panel.querySelector("#close-btn").addEventListener("click", () => {
    panel.remove();
    activePanel = null;
  });

  // Action Bar with Copy, Download .md, and Input Injection
  const renderActionBar = (rawText) => {
    actionBarSlot.innerHTML = "";
    if (!rawText) return;

    const bar = document.createElement("div");
    bar.style.cssText = "display:flex; justify-content:flex-end; gap:8px; margin-top:8px; padding-top:6px; border-top:1px solid #1e293b;";

    if (currentTool === "readme") {
      const downloadBtn = document.createElement("button");
      downloadBtn.className = "action-btn";
      downloadBtn.innerText = "⬇️ Save .md";
      downloadBtn.onclick = () => {
        const blob = new Blob([rawText], { type: "text/markdown" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "README.md";
        a.click();
        URL.revokeObjectURL(url);
      };
      bar.appendChild(downloadBtn);
    }

    const copyBtn = document.createElement("button");
    copyBtn.className = "action-btn";
    copyBtn.innerText = "📋 Copy Output";
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(rawText);
      copyBtn.innerText = "✓ Copied!";
      setTimeout(() => { copyBtn.innerText = "📋 Copy Output"; }, 2000);
    };

    const insertBtn = document.createElement("button");
    insertBtn.className = "action-btn";
    insertBtn.innerText = "↳ Insert";
    insertBtn.onclick = () => {
      if (lastFocusedInput) {
        if (lastFocusedInput.isContentEditable) {
          lastFocusedInput.focus();
          document.execCommand("insertText", false, rawText);
        } else {
          const start = lastFocusedInput.selectionStart || 0;
          const end = lastFocusedInput.selectionEnd || 0;
          const val = lastFocusedInput.value || "";
          lastFocusedInput.value = val.substring(0, start) + rawText + val.substring(end);
          lastFocusedInput.focus();
        }
        insertBtn.innerText = "✓ Inserted!";
        setTimeout(() => { insertBtn.innerText = "↳ Insert"; }, 2000);
      } else {
        insertBtn.innerText = "Click an input first";
        setTimeout(() => { insertBtn.innerText = "↳ Insert"; }, 2000);
      }
    };

    bar.appendChild(insertBtn);
    bar.appendChild(copyBtn);
    actionBarSlot.appendChild(bar);
  };

  runBtn.addEventListener("click", async () => {
    const promptText = textarea.value.trim();
    if (!promptText) return;

    runBtn.innerText = "Processing...";
    runBtn.disabled = true;
    output.innerHTML = '<span style="color:#94a3b8;">Scanning ATS requirements & structuring keywords...</span>';
    actionBarSlot.innerHTML = "";

    try {
      const endpoint = "http://localhost:3000/api/ai/extension-run";
      let payload = { prompt: promptText, tool: currentTool };

      if (currentTool === "readme") {
        const repoContext = getGitHubRepoContext();
        payload = {
          tool: "readme",
          projectName: repoContext?.repoName || "Project",
          description: repoContext?.description || promptText,
          techStack: repoContext?.languages || "JavaScript, React, Node.js"
        };
      } else if (currentTool === "summarize") {
        payload.prompt = `Provide a structured summary with key takeaways:\n\n${promptText}`;
      } else if (currentTool === "explain") {
        payload.prompt = `Explain this concept simply with a clear analogy:\n\n${promptText}`;
      }

      const res = await chrome.runtime.sendMessage({
        type: "ORVYNAI_API",
        endpoint,
        ...payload
      });

      if (!res?.ok) throw new Error(res?.error || `HTTP error`);

      const data = res.data;
      const rawContent = typeof data === "string" ? data : (data.content || data.result || JSON.stringify(data, null, 2));

      output.innerHTML = parseMarkdown(rawContent);
      renderActionBar(rawContent);
    } catch (err) {
      output.innerHTML = `<span style="color:#f87171;">Execution Error: ${err.message}</span>`;
    } finally {
      runBtn.innerText = "Execute Task";
      runBtn.disabled = false;
    }
  });
}