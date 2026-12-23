
const LOG = "[Copy Bridge Background]";

function log(...args) {
  console.info(LOG, ...args);
}

function error(...args) {
  console.error(LOG, ...args);
}

function canonicalUrl(value) {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "chatgpt.com" ||
      !url.pathname.includes("/c/")
    ) {
      return "";
    }

    return (url.origin + url.pathname).replace(/\/$/, "");
  } catch {
    return "";
  }
}

async function getSettings() {
  const settings = await chrome.storage.local.get([
    "sourceUrl",
    "destinationUrl"
  ]);

  const source = canonicalUrl(settings.sourceUrl || "");
  const destination = canonicalUrl(settings.destinationUrl || "");

  if (!source || !destination || source === destination) {
    throw new Error(
      "Configure two different conversation URLs in the extension popup."
    );
  }

  return { source, destination };
}

// Find or create destination WITHOUT activating or focusing it.
async function findOrOpenDestination(url) {
  const tabs = await chrome.tabs.query({
    url: "https://chatgpt.com/*"
  });

  let tab = tabs.find(
    item => canonicalUrl(item.url || "") === url
  );

  if (tab) {
    log("Destination tab found in background:", tab.id);
  } else {
    log("Opening destination tab in background.");

    tab = await chrome.tabs.create({
      url,
      active: false
    });
  }

  return tab;
}

async function waitForDestination(tabId) {
  const tab = await chrome.tabs.get(tabId);

  if (tab.status === "complete") return;

  log("Waiting for destination page to load.");

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error("Destination page loading timed out."));
    }, 30000);

    function listener(updatedId, changeInfo) {
      if (
        updatedId === tabId &&
        changeInfo.status === "complete"
      ) {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }

    chrome.tabs.onUpdated.addListener(listener);

    // Recheck after registering the listener to avoid a load race.
    chrome.tabs.get(tabId).then(currentTab => {
      if (currentTab.status === "complete") {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }).catch(err => {
      clearTimeout(timeout);
      chrome.tabs.onUpdated.removeListener(listener);
      reject(err);
    });
  });
}

async function deliver(tabId, message) {
  let lastError;

  for (let attempt = 1; attempt <= 15; attempt++) {
    try {
      log("Contacting destination. Attempt:", attempt);

      const result = await chrome.tabs.sendMessage(
        tabId,
        message
      );

      if (!result?.ok) {
        throw new Error(
          result?.error || "Destination rejected the message."
        );
      }

      return result;

    } catch (e) {
      lastError = e;

      await new Promise(resolve =>
        setTimeout(resolve, 1000)
      );
    }
  }

  throw new Error(
    "Could not contact destination content script: " +
    (lastError?.message || "Unknown error")
  );
}

chrome.runtime.onInstalled.addListener(() => {
  log("Extension installed or updated.");
});

chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {

    if (message?.type !== "SOURCE_RESPONSE_READY") {
      return false;
    }

    (async () => {
      try {
        log("Source response received.");

        const settings = await getSettings();

        const senderUrl = canonicalUrl(
          sender.tab?.url || ""
        );

        if (senderUrl !== settings.source) {
          throw new Error(
            "Response came from the wrong source conversation."
          );
        }

        if (
          typeof message.markdown !== "string" ||
          !message.markdown.trim()
        ) {
          throw new Error("Source response is empty.");
        }

        log("Source validated.");
        log("Response length:", message.markdown.length);

        // Destination remains in the background.
        const destination = await findOrOpenDestination(
          settings.destination
        );

        await waitForDestination(destination.id);

        const result = await deliver(destination.id, {
          type: "INSERT_AND_SEND",
          requestId: message.requestId,
          markdown: message.markdown
        });

        log("SUCCESS: Destination accepted the response.");

        sendResponse({
          ok: true,
          result
        });

      } catch (e) {
        error("TRANSFER FAILED:", e);

        sendResponse({
          ok: false,
          error: e.message || String(e)
        });
      }
    })();

    return true;
  }
);

log("Background service worker initialized.");
