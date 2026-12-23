
(() => {
  "use strict";

  if (window.__COPY_BRIDGE_INITIALIZED__) return;
  window.__COPY_BRIDGE_INITIALIZED__ = true;

  const PREFIX = "[Copy Bridge]";
  const STABLE_TIME = 2500;
  const POLL_INTERVAL = 300;
  const BASELINE_DELAY = 4000;

  const log = (...args) => console.log(PREFIX, ...args);
  const error = (...args) => console.error(PREFIX, ...args);

  function canonicalUrl(url) {
    try {
      const parsed = new URL(url);
      parsed.search = "";
      parsed.hash = "";
      return parsed.href.replace(/\/+$/, "");
    } catch {
      return "";
    }
  }

  function makeId() {
    return Date.now().toString(36) + "-" +
      Math.random().toString(36).slice(2);
  }

  function getLatestAssistantTurn() {
    const root = document.querySelector("#root");
    if (!root) return null;

    const candidates = [...root.querySelectorAll(".BQZwFn7g")];

    const messages = candidates.filter(el =>
      /^ChatGPT said\s*:/i.test((el.innerText || "").trim())
    );

    return messages.length
      ? messages[messages.length - 1]
      : null;
  }

  // Extract ONLY the contents of the plain-text code block.
  // Never include the language label or surrounding assistant text.
  function extractResponse(wrapper) {
    if (!wrapper) return "";

    const codeBlocks = [
      ...wrapper.querySelectorAll(".chatgpt-code-scrollport")
    ].filter(el => el.getClientRects().length > 0);

    if (!codeBlocks.length) return "";

    let text = codeBlocks[codeBlocks.length - 1].innerText || "";

    // Defensive removal if ChatGPT includes the language label
    // inside the code scrollport in a future UI update.
    text = text.replace(/^Plain text\s*\n/i, "");

    return text.trim();
  }

  function isGenerating() {
    const selectors = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop generating"]',
      'button[aria-label*="Stop streaming"]',
      'button[aria-label*="Stop"]'
    ];

    return selectors.some(selector => {
      const button = document.querySelector(selector);
      return button && button.getClientRects().length > 0;
    });
  }

  function sendSourceResponse(markdown) {
    const requestId = makeId();

    log("Sending latest assistant response to destination.");

    chrome.runtime.sendMessage({
      type: "SOURCE_RESPONSE_READY",
      requestId,
      markdown
    }, response => {
      if (chrome.runtime.lastError) {
        error(
          "Background communication failed:",
          chrome.runtime.lastError.message
        );
        return;
      }

      if (response && response.ok === false) {
        error(
          "Transfer failed:",
          response.error || "Unknown error"
        );
        return;
      }

      log("SUCCESS: Latest response transferred.");
    });
  }

  // --------------------------------------------------
  // SOURCE MONITORING
  // --------------------------------------------------

  async function startSourceMonitoring() {
    const settings = await chrome.storage.local.get([
      "sourceUrl",
      "destinationUrl"
    ]);

    if (
      canonicalUrl(location.href) !==
      canonicalUrl(settings.sourceUrl || "")
    ) {
      return;
    }

    if (!settings.destinationUrl) {
      error("Destination URL is not configured.");
      return;
    }

    log("Source conversation detected.");

    await new Promise(resolve =>
      setTimeout(resolve, BASELINE_DELAY)
    );

    let baselineWrapper = getLatestAssistantTurn();
    let baselineText = extractResponse(baselineWrapper);

    let activeWrapper = null;
    let activeText = "";
    let pendingSince = 0;
    let generationSeen = false;
    let lastSentText = "";

    log("Existing latest response recorded.");
    log("Assistant response monitoring started.");

    function checkResponse() {
      const wrapper = getLatestAssistantTurn();
      const generating = isGenerating();

      if (!wrapper) return;

      const isNewTurn = wrapper !== baselineWrapper;

      if (generating) {
        generationSeen = true;
        activeWrapper = wrapper;
        activeText = "";
        pendingSince = 0;
        return;
      }

      if (!isNewTurn && !generationSeen) return;

      if (activeWrapper !== wrapper) {
        activeWrapper = wrapper;
        activeText = "";
        pendingSince = 0;
      }

      const text = extractResponse(wrapper);

      // Only plain-text code blocks are eligible.
      if (!text) return;

      if (text !== activeText) {
        activeText = text;
        pendingSince = Date.now();

        if (
          text !== baselineText &&
          text !== lastSentText
        ) {
          log("Latest assistant response detected.");
        }

        return;
      }

      if (!pendingSince) {
        pendingSince = Date.now();
        return;
      }

      if (Date.now() - pendingSince < STABLE_TIME) return;

      const finalWrapper = getLatestAssistantTurn();
      const finalText = extractResponse(finalWrapper);

      if (
        finalWrapper !== wrapper ||
        finalText !== activeText ||
        isGenerating()
      ) {
        return;
      }

      if (
        text === baselineText ||
        text === lastSentText
      ) {
        return;
      }

      lastSentText = text;

      log("Latest assistant response completed.");

      baselineWrapper = wrapper;
      baselineText = text;

      generationSeen = false;
      activeWrapper = null;
      activeText = "";
      pendingSince = 0;

      sendSourceResponse(text);
    }

    const root = document.querySelector("#root");

    if (root) {
      const observer = new MutationObserver(checkResponse);

      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }

    setInterval(checkResponse, POLL_INTERVAL);
  }

  // --------------------------------------------------
  // DESTINATION INSERTION
  // --------------------------------------------------

  function findComposer() {
    const selectors = [
      "#prompt-textarea",
      '[data-testid="prompt-textarea"]',
      'div[contenteditable="true"][data-placeholder]',
      'div[contenteditable="true"]',
      "textarea"
    ];

    for (const selector of selectors) {
      const element = [...document.querySelectorAll(selector)].find(el =>
        el.getClientRects().length > 0 &&
        !el.disabled &&
        el.getAttribute("aria-hidden") !== "true"
      );

      if (element) return element;
    }

    return null;
  }

  function insertTextIntoComposer(composer, text) {
    composer.focus();

    if (
      composer.tagName === "TEXTAREA" ||
      composer.tagName === "INPUT"
    ) {
      const prototype = composer.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;

      const setter = Object.getOwnPropertyDescriptor(
        prototype,
        "value"
      )?.set;

      if (setter) setter.call(composer, text);
      else composer.value = text;

      composer.dispatchEvent(new Event("input", {
        bubbles: true
      }));

      composer.dispatchEvent(new Event("change", {
        bubbles: true
      }));

      return composer.value === text;
    }

    composer.replaceChildren(document.createTextNode(text));

    composer.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: text
    }));

    const finalText = composer.innerText || composer.textContent || "";

    return finalText.trim() === text.trim();
  }

  function findSendButton() {
    const selectors = [
      'button[data-testid="send-button"]',
      'button[aria-label="Send prompt"]',
      'button[aria-label^="Send"]'
    ];

    for (const selector of selectors) {
      const button = [...document.querySelectorAll(selector)].find(el =>
        el.getClientRects().length > 0 &&
        !el.disabled &&
        el.getAttribute("aria-disabled") !== "true"
      );

      if (button) return button;
    }

    return null;
  }

  function waitForElement(getter, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const started = Date.now();

      const timer = setInterval(() => {
        const element = getter();

        if (element) {
          clearInterval(timer);
          resolve(element);
          return;
        }

        if (Date.now() - started >= timeout) {
          clearInterval(timer);
          reject(new Error(
            "Timed out waiting for ChatGPT composer or send button."
          ));
        }
      }, 250);
    });
  }

  const receivedRequests = new Set();

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "INSERT_AND_SEND") {
      return false;
    }

    const requestId = message.requestId || makeId();

    if (receivedRequests.has(requestId)) {
      sendResponse({ ok: true, duplicate: true });
      return false;
    }

    receivedRequests.add(requestId);

    (async () => {
      try {
        const markdown = String(message.markdown || "");

        if (!markdown.trim()) {
          throw new Error("Received response is empty.");
        }

        log("Received response for destination.");

        const composer = await waitForElement(findComposer);

        if (!insertTextIntoComposer(composer, markdown)) {
          throw new Error("Could not verify response insertion.");
        }

        log("Response inserted into destination composer.");

        const sendButton = await waitForElement(findSendButton);

        sendButton.click();

        log("Destination response sent.");

        sendResponse({ ok: true });

      } catch (err) {
        receivedRequests.delete(requestId);

        error("Destination transfer failed:", err.message);

        sendResponse({
          ok: false,
          error: err.message
        });
      }
    })();

    return true;
  });

  startSourceMonitoring().catch(err => {
    error("Could not start source monitoring:", err);
  });

  log("Extension loaded.");
  log("Current page:", location.href);

})();
