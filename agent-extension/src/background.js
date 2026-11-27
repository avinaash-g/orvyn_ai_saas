/*global chrome*/

const DEFAULT_API_ENDPOINT = "https://orvyn-ai-saas.onrender.com/api/ai/extension-run";
const FRONTEND_URL = "https://orvynai.vercel.app";

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("[SidePanel Init Error]:", error));

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "orvynai-analyze",
      title: "✨ Send to OrvynAI",
      contexts: ["selection"]
    });

    chrome.contextMenus.create({
      id: "orvynai-remove-bg",
      title: "🪄 Remove Image Background",
      contexts: ["image"]
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "orvynai-analyze" && info.selectionText) {
    chrome.storage.local.set({ activeContextPrompt: info.selectionText }, () => {
      if (tab?.windowId) {
        chrome.sidePanel.open({ windowId: tab.windowId }).catch((err) => {
          console.warn("[SidePanel Open Notice]:", err.message);
        });
      }
    });
  }

  if (info.menuItemId === "orvynai-remove-bg" && info.srcUrl) {
    if (tab?.id) {
      chrome.tabs
        .sendMessage(tab.id, {
          type: "TRIGGER_IMAGE_BG_REMOVAL",
          imageUrl: info.srcUrl
        })
        .catch(() => {});
    }
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "trigger_agent") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs
          .sendMessage(tabs[0].id, { type: "TRIGGER_PANEL_KEYBOARD" })
          .catch(() => {});
      }
    });
  }
});

async function getClerkToken() {
  return new Promise((resolve) => {
    chrome.cookies.get(
      { url: FRONTEND_URL, name: "__session" },
      (cookie) => {
        if (cookie?.value) {
          resolve(cookie.value);
          return;
        }
        chrome.cookies.getAll({ url: FRONTEND_URL }, (cookies) => {
          const sessionCookie = (cookies || []).find((c) =>
            c.name.startsWith("__session")
          );
          resolve(sessionCookie ? sessionCookie.value : null);
        });
      }
    );
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "OPEN_AGENT_TOOL") {
    chrome.storage.local.set({ activeContextPrompt: request.text }, () => {
      if (sender.tab?.windowId) {
        chrome.sidePanel.open({ windowId: sender.tab.windowId }).catch((err) => {
          console.warn("[SidePanel Notice]:", err.message);
        });
      }
    });
    return false;
  }

  if (request.type === "ORVYNAI_API") {
    (async () => {
      try {
        const token = await getClerkToken();
        const {  endpoint, options, ...restPayload } = request;

        const headers = {
          "Content-Type": "application/json"
        };

        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(endpoint || DEFAULT_API_ENDPOINT, {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...restPayload,
            options: options || {}
          })
        });

        const rawText = await response.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: rawText };
        }

        if (!response.ok) {
          sendResponse({
            ok: false,
            status: response.status,
            error: data?.message || data?.error || `HTTP ${response.status}`
          });
        } else {
          sendResponse({ ok: true, data });
        }
      } catch (err) {
        console.error("[Background API Relay Error]:", err);
        sendResponse({ ok: false, error: err.message });
      }
    })();

    return true;
  }
});