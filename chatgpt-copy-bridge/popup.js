const sourceInput = document.getElementById("sourceUrl");
const destinationInput = document.getElementById("destinationUrl");
const statusEl = document.getElementById("status");

function canonicalConversationUrl(value) {
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "https:" || u.hostname !== "chatgpt.com" || !u.pathname.includes("/c/")) return null;
    return `${u.origin}${u.pathname}`.replace(/\/$/, "");
  } catch {
    return null;
  }
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

async function loadSettings() {
  const saved = await chrome.storage.local.get(["sourceUrl", "destinationUrl"]);
  sourceInput.value = saved.sourceUrl || "";
  destinationInput.value = saved.destinationUrl || "";
}

document.getElementById("save").addEventListener("click", async () => {
  const source = canonicalConversationUrl(sourceInput.value);
  const destination = canonicalConversationUrl(destinationInput.value);

  if (!source || !destination) {
    showStatus("Enter two valid https://chatgpt.com conversation URLs containing /c/.", true);
    return;
  }
  if (source === destination) {
    showStatus("Source and destination must be different conversations.", true);
    return;
  }

  await chrome.storage.local.set({ sourceUrl: source, destinationUrl: destination });
  sourceInput.value = source;
  destinationInput.value = destination;
  showStatus("Settings saved.");
});

document.getElementById("test").addEventListener("click", async () => {
  const source = canonicalConversationUrl(sourceInput.value);
  const destination = canonicalConversationUrl(destinationInput.value);
  if (!source || !destination || source === destination) {
    showStatus("Enter two different, valid conversation URLs first.", true);
    return;
  }

  const tabs = await chrome.tabs.query({ url: "https://chatgpt.com/*" });
  const hasSource = tabs.some(t => canonicalConversationUrl(t.url || "") === source);
  const hasDestination = tabs.some(t => canonicalConversationUrl(t.url || "") === destination);
  showStatus(
    `Source tab: ${hasSource ? "open" : "not open"}. Destination tab: ${hasDestination ? "open" : "not open"}.`,
    !hasSource
  );
});

loadSettings().catch(() => showStatus("Could not load settings.", true));
