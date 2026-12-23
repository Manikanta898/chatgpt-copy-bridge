CHATGPT COPY BRIDGE — INSTALLATION

WHAT IT DOES
1. Configure a source ChatGPT conversation URL and a destination conversation URL.
2. In the source conversation, send the exact message: copy
3. The extension waits for the assistant response to stop changing.
4. It opens or switches to the destination conversation, inserts the full response
   (including reconstructed Markdown code fences) and clicks Send.

INSTALL
1. Extract this ZIP file to a folder on your computer.
2. Open Google Chrome and visit: chrome://extensions
3. Turn ON Developer mode (top-right).
4. Click Load unpacked.
5. Select the extracted folder named chatgpt-copy-bridge
   (the folder that directly contains manifest.json).
6. Pin "ChatGPT Copy Bridge" to the Chrome toolbar if desired.
7. Click its toolbar icon and paste your Source and Destination conversation URLs.
8. Click Save settings.

USE
1. Keep Chrome signed in to ChatGPT.
2. Open the configured source conversation.
3. Send the exact message: copy
4. Wait for the source answer to finish.
5. The extension will switch to/open the destination conversation and send the
   complete response automatically.

IMPORTANT NOTES
- You can change either URL any time in the extension popup. Save settings afterward.
- The destination tab is opened automatically if it is not already open.
- The source conversation must be open when you send "copy".
- This extension only operates on chatgpt.com and stores the two URLs locally
  using chrome.storage.local. It does not send conversation data to any external server.
- ChatGPT's page structure can change. If OpenAI changes its composer or message
  markup, the extension may need an update.
- The extension detects the exact user message "copy" in the configured source chat.
  It ignores existing messages already present when the extension is first loaded.
- Keep the destination conversation available and signed in. Review the destination
  before relying on automated sending for important content.

TROUBLESHOOTING
- If nothing happens, reload the source ChatGPT tab after installing/reloading the extension.
- Confirm both URLs are saved correctly and point to different conversations.
- Use the extension's Test tabs button to see whether both tabs are open.
- If a prompt appears in the destination but is not sent, check whether ChatGPT has
  finished loading and whether the Send button is available.
- After changing extension files, return to chrome://extensions and click Reload.

PERMISSIONS
- storage: save the source and destination conversation URLs locally.
- tabs: find/open/activate the configured ChatGPT tabs.
- chatgpt.com host access: inspect the configured conversation and interact with
  its prompt area. No other website is accessed.
