/*global chrome*/

// Configure side panel behavior to open on action icon click
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error("[SidePanel Init Error]:", error));

// Register context menus for text selection AND images
chrome.runtime.onInstalled.addListener(() => {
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

// Handle Context Menu Clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  // Text selection -> open side panel
  if (info.menuItemId === "orvynai-analyze" && info.selectionText) {
    chrome.storage.local.set({ activeContextPrompt: info.selectionText }, () => {
      if (tab?.windowId) {
        chrome.sidePanel.open({ windowId: tab.windowId }).catch((err) => {
          console.warn("[SidePanel Open Notice]:", err.message);
        });
      }
    });
  }

  // Right-click Image -> trigger background removal in content script
  if (info.menuItemId === "orvynai-remove-bg" && info.srcUrl) {
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: "TRIGGER_IMAGE_BG_REMOVAL",
        imageUrl: info.srcUrl
      });
    }
  }
});

// Listen for keyboard command shortcuts (Alt + O)
chrome.commands.onCommand.addListener((command) => {
  if (command === "trigger_agent") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: "TRIGGER_PANEL_KEYBOARD" });
      }
    });
  }
});

// Helper: Retrieve Clerk session token from local development frontend
async function getClerkToken() {
  return new Promise((resolve) => {
    chrome.cookies.get(
      { url: "http://localhost:5173", name: "__session" },
      (cookie) => {
        resolve(cookie ? cookie.value : null);
      }
    );
  });
}

// Single, unified runtime message router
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

        const headers = {
          "Content-Type": "application/json"
        };

        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(request.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({
            prompt: request.prompt,
            tool: request.tool,
            imageUrl: request.imageUrl,
            options: request.options || {}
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

    return true; // Keep message channel open for async sendResponse
  }
});