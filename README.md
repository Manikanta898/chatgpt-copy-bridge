🔗 ChatGPT Copy Bridge

Automatically transfer completed assistant responses from one ChatGPT conversation to another using a Chrome Extension.

Built with JavaScript, Chrome Extension Manifest V3, Chrome Storage API, Chrome Tabs API, and DOM automation.

<p align="center">

Project Status: Working and Tested ✅

</p>

📌 Project Overview

ChatGPT Copy Bridge is a Chrome Extension that automates the transfer of completed assistant responses between two configured ChatGPT conversations.

The extension monitors a source conversation, detects when ChatGPT finishes generating a new response, extracts the response content, and automatically sends it to a configured destination conversation.

There is no need to manually copy the response, switch tabs, paste the content, or click Send.

🎯 Main Objectives
Automatically detect completed ChatGPT assistant responses.
Transfer responses between two configured conversations.
Eliminate repetitive manual copying and pasting.
Support new prompts and edited prompts.
Support identical responses generated multiple times.
Extract plain-text and code-block content.
Automatically insert responses into the destination composer.
Automatically click the Send button.
Allow users to change source and destination conversations through the popup.
✨ Key Features
Feature	Description
Automatic Response Detection	Detects completed assistant responses.
Source Conversation Monitoring	Monitors a configured ChatGPT conversation.
Destination Configuration	Allows users to specify the destination conversation.
Automatic Transfer	Transfers responses without manual intervention.
Automatic Sending	Inserts and sends received content automatically.
Edited Prompt Support	Detects responses generated after editing an existing prompt.
Identical Response Support	Transfers new generations even when their text matches a previous response.
Response Stability Check	Waits for response content to remain stable before extraction.
Code Block Extraction	Extracts code-block content without unnecessary language labels.
Plain Text Extraction	Supports ordinary assistant responses.
Background Communication	Uses a service worker to coordinate source and destination tabs.
Dynamic URL Matching	Identifies configured conversations using normalized URLs.
🛠️ Technology Stack
Technology / API	Purpose
JavaScript	Core automation and application logic
HTML5	Extension popup structure
CSS3	Popup styling
Chrome Extension Manifest V3	Extension architecture
Chrome Storage API	Saves source and destination URLs
Chrome Tabs API	Locates and communicates with browser tabs
Chrome Runtime Messaging	Communication between extension components
DOM API	Reads and interacts with ChatGPT elements
MutationObserver	Detects webpage changes
setInterval / setTimeout	Monitoring and response-stability checks
URL API	Normalizes and compares conversation URLs
InputEvent / Event	Updates the ChatGPT composer
document.execCommand	Supports text insertion into contenteditable elements
📁 Project Structure

The extension consists of six main files.

text
ChatGPT-Copy-Bridge/
│
├── manifest.json
├── background.js
├── content.js
│
├── popup.html
├── popup.css
└── popup.js

File Responsibilities
File	Responsibility
manifest.json	Defines extension metadata, permissions, host access, popup, background service worker, and content scripts.
background.js	Coordinates communication between source and destination tabs.
content.js	Detects, extracts, transfers, inserts, and sends assistant responses.
popup.html	Provides the configuration interface.
popup.css	Controls popup styling and layout.
popup.js	Handles configuration inputs and Chrome storage operations.
🏗️ System Architecture

The extension follows Chrome's Manifest V3 architecture.

It uses three main components:

Source content script.
Background service worker.
Destination content script.
Architecture Diagram
mermaid
flowchart TD
    A["Source ChatGPT Conversation"]
    B["Source Content Script"]
    C["Background Service Worker"]
    D["Destination Content Script"]
    E["Destination ChatGPT Composer"]
    F["Automatic Send"]

    A --> B
    B -->|"SOURCE_RESPONSE_READY"| C
    C -->|"INSERT_AND_SEND"| D
    D --> E
    E --> F

Component Responsibilities

Source ChatGPT Tab

Monitors the configured conversation.
Detects new assistant response generation.
Waits for generation to finish.
Extracts completed response content.
Sends the response to the background service worker.

Background Service Worker

Receives completed responses.
Identifies the configured destination URL.
Locates or opens the destination tab.
Waits for the destination page to load.
Sends the response to the destination content script.
Handles communication failures and retries.

Destination ChatGPT Tab

Receives the transferred response.
Finds the ChatGPT composer.
Inserts the complete response.
Verifies content insertion.
Finds and clicks the Send button.
⚙️ How It Works

The complete automation process follows these steps.

End-to-End Workflow
mermaid
flowchart TD
    A["Configure Source and Destination URLs"]
    B["Save Configuration"]
    C["Open Source Conversation"]
    D["Monitor Assistant Responses"]
    E["Detect New Generation"]
    F["Wait for Generation to Finish"]
    G["Wait for Response Stability"]
    H["Extract Assistant Response"]
    I["Send to Background Service Worker"]
    J["Identify Destination Tab"]
    K["Send Response to Destination"]
    L["Insert into ChatGPT Composer"]
    M["Click Send Automatically"]

    A --> B --> C --> D --> E
    E --> F --> G --> H --> I
    I --> J --> K --> L --> M

Step-by-Step Process
Configuration: The user enters the source and destination ChatGPT conversation URLs.
Storage: Both URLs are saved using chrome.storage.local.
Source Detection: The content script checks whether the current conversation matches the configured source.
Baseline Recording: The existing latest assistant response is recorded when monitoring begins.
Generation Detection: The extension detects when ChatGPT starts generating a new response.
Completion Detection: It waits until generation finishes.
Stability Check: The response content must remain unchanged for approximately 2.5 seconds.
Response Extraction: The assistant response content is extracted.
Background Communication: The response is sent to background.js.
Destination Identification: The background service worker identifies the configured destination tab.
Message Transfer: The response is sent to the destination content script.
Composer Insertion: The destination content script inserts the response into the ChatGPT composer.
Automatic Sending: The Send button is clicked automatically.
🔍 Assistant Response Detection

Response detection is one of the most important components of this project.

During development, the original assistant-message detection logic stopped working because the ChatGPT interface structure had changed.

The implementation was updated to use the currently inspected DOM structure.

Assistant Message Identification

The current implementation identifies message wrappers using:

css
.BQZwFn7g


It distinguishes between:

ChatGPT said: — assistant response.
You said: — user prompt.

This prevents user prompts from being mistaken for assistant responses.

Note: This is an implementation-specific CSS selector and may require updating if ChatGPT changes its webpage structure.

Generation Detection

The extension checks for ChatGPT's Stop-generation controls.

The selectors include:

javascript
button[data-testid="stop-button"]


It also checks buttons with accessible labels containing Stop.

When generation is detected, the extension records that a new generation has started.

Response Stability

After generation finishes, the extension waits approximately 2.5 seconds for the response content to remain unchanged.

This helps prevent incomplete responses from being transferred.

🔄 Identical Response Handling

An important development improvement was made to support repeated identical responses.

Initial Problem

The earlier implementation compared the newly generated response text with the previous response.

This caused an issue when ChatGPT generated the same answer more than once.

For example:

First generation: Hello, how can I help you?
Second generation: Hello, how can I help you?

Because the content was identical, the second response could be rejected.

Implemented Solution

The response-text uniqueness comparison was removed.

The current implementation relies on generation detection rather than requiring the response text to be different.

As a result:

A new generation can be detected independently.
Identical responses can be transferred again.
Repeated content is not automatically rejected simply because its text matches an earlier response.

This makes the automation more reliable for repeated prompts and edited prompts.

📄 Response Extraction

The extension extracts the actual assistant response content rather than the entire message wrapper.

Code Block Extraction

For code-block responses, the implementation uses:

css
.chatgpt-code-scrollport


This extracts the code content without including the language label displayed outside the code block.

Example

Displayed ChatGPT response:

text
Plain text

Artistic Tile    246 employees    Shane Borde    Operations Manager/Design Associate


Extracted response:

text
Artistic Tile    246 employees    Shane Borde    Operations Manager/Design Associate


The Plain text label is excluded.

Ordinary Assistant Responses

For responses without code blocks, the implementation uses a fallback that extracts the assistant wrapper text after removing the ChatGPT said: heading.

This allows the extension to support both code-block and ordinary text responses.

📡 Background Communication

The extension uses Chrome Runtime Messaging to communicate between the source content script, background service worker, and destination content script.

Two main message types are implemented.

1. Source to Background

Message type:

javascript
SOURCE_RESPONSE_READY


Example payload:

javascript
{
  type: "SOURCE_RESPONSE_READY",
  requestId: "unique-request-id",
  markdown: "Completed assistant response"
}


The payload contains:

Property	Purpose
type	Identifies the message type.
requestId	Identifies an individual transfer request.
markdown	Contains the extracted assistant response.
2. Background to Destination

Message type:

javascript
INSERT_AND_SEND


Example payload:

javascript
{
  type: "INSERT_AND_SEND",
  requestId: "unique-request-id",
  markdown: "Completed assistant response"
}


The background service worker sends this message to the destination content script.

The requestId helps the destination listener identify individual transfer requests and prevent the same request from being processed twice.

💾 Configuration Management

The extension stores its configuration locally using:

javascript
chrome.storage.local

Configuration Properties
Property	Description
sourceUrl	Configured source ChatGPT conversation URL.
destinationUrl	Configured destination ChatGPT conversation URL.
Configuration Workflow
User opens the extension popup.
User enters the source conversation URL.
User enters the destination conversation URL.
popup.js reads and validates the inputs.
Configuration is saved using Chrome Storage.
Other extension components retrieve the saved configuration when needed.

The source and destination can be changed without modifying the extension's source code.

🔧 Installation and Setup
Prerequisites

Before installing the extension, ensure you have:

Google Chrome.
Access to ChatGPT.
The extension source files.
A source ChatGPT conversation.
A destination ChatGPT conversation.
Step 1: Clone the Repository
bash
git clone https://github.com/YOUR-USERNAME/ChatGPT-Copy-Bridge.git


Replace YOUR-USERNAME with your GitHub username.

Step 2: Open Chrome Extensions

Navigate to:

text
chrome://extensions/

Step 3: Enable Developer Mode

Enable Developer mode in the Chrome Extensions page.

Step 4: Load the Extension
Click Load unpacked.
Select the ChatGPT-Copy-Bridge project folder.
Chrome will load the extension.
Step 5: Configure the Extension
Open the ChatGPT Copy Bridge popup.
Enter the source ChatGPT conversation URL.
Enter the destination ChatGPT conversation URL.
Save the configuration.
▶️ How to Use
Initial Setup
Install the extension in Chrome.
Open the source ChatGPT conversation.
Open the destination ChatGPT conversation.
Open the extension popup.
Configure the source URL.
Configure the destination URL.
Save the configuration.
Normal Operation
Submit a prompt in the source conversation.
Alternatively, edit an existing prompt and submit it again.
Wait for ChatGPT to finish generating its response.
Copy Bridge detects the completed assistant response.
The response is extracted automatically.
The background service worker transfers the response.
The destination content script inserts the response.
The destination conversation automatically sends it.

No manual copying, pasting, or clicking Send is required after configuration.

🧠 Important Implementation Details
1. Source and Destination URL Matching

The extension compares normalized ChatGPT conversation URLs.

It removes:

Query parameters.
URL fragments.
Irrelevant trailing URL differences.

The conversation identifier remains important for matching the intended conversation.

2. Existing Response Protection

When the source page loads, the extension records the latest existing assistant response as its initial baseline.

This prevents the previously displayed response from being transferred immediately when monitoring starts.

A new generation must be detected before a response becomes eligible for transfer.

3. Identical Response Support

The extension does not depend on the new response text being different from the previous response.

A newly generated response containing identical text is still eligible for transfer.

4. Automatic Destination Sending

The destination content script:

Finds the ChatGPT composer.
Inserts the received response.
Verifies insertion.
Finds the Send button.
Clicks Send automatically.
5. Error Handling

The implementation logs errors related to:

Missing destination configuration.
Background messaging failures.
Missing composer.
Missing Send button.
Failed content insertion.
Destination communication problems.
🖥️ Console Logs

The extension uses the following log prefix:

text
[Copy Bridge]

Source Console Logs
Console Message	Meaning
Extension loaded.	Content script initialized.
Source conversation detected.	Current tab matches the configured source.
Existing latest response recorded.	Existing response stored as baseline.
Assistant response monitoring started.	Monitoring is active.
Latest assistant response detected.	New response is being observed.
Latest assistant response completed.	Response has finished and remained stable.
Sending latest assistant response to destination.	Transfer request sent to background.
SUCCESS: Latest response transferred.	Background reports successful transfer.
Destination Console Logs
Console Message	Meaning
Received response for destination.	Destination received the transfer.
Response inserted into destination composer.	Response was inserted.
Destination response sent.	Send button was clicked.
Destination transfer failed.	An error occurred during transfer.
🐛 Troubleshooting
Issue 1: Existing Response Transfers Immediately After Loading

Possible cause: The initial response baseline was not correctly recorded.

Solution:

Check that the latest content.js version is installed.
Reload the extension.
Refresh the source ChatGPT tab.
Check source Console logs.

The existing response should be recorded as the baseline rather than transferred immediately.

Issue 2: New Response Is Not Detected

Check:

Source URL configuration.
Whether the extension is enabled.
Whether the source tab was refreshed after extension reload.
Source Console logs.
Whether ChatGPT's DOM structure has changed.
Issue 3: Identical Response Is Not Transferred

The implementation should not reject a new response merely because its text matches the previous response.

Generation detection should determine whether the response is new.

Issue 4: Response Reaches Destination but Is Not Sent

Check:

Destination composer selectors.
Send button selectors.
Destination Console logs.
Whether the destination page has finished loading.
Issue 5: Background Communication Fails

Check:

Background service worker status.
Whether both ChatGPT pages are accessible.
Whether the destination URL is correct.
Whether the extension has been reloaded.
🧪 Testing and Verification

The following features were tested during development.

Feature	Status
Source URL configuration	✅ Working
Destination URL configuration	✅ Working
Automatic assistant monitoring	✅ Working
New prompt response detection	✅ Working
Edited prompt response detection	✅ Working
Existing response baseline	✅ Working
Identical response support	✅ Working
Response stability check	✅ Working
Plain-text code-block extraction	✅ Working
Exclusion of Plain text label	✅ Working
Background communication	✅ Working
Destination composer insertion	✅ Working
Automatic destination sending	✅ Working
⚠️ Limitations and Maintenance
The extension depends on ChatGPT's current DOM structure. Changes to CSS classes, message wrappers, or page layout may require selector updates.
Both ChatGPT conversations should remain open for the intended workflow.
The user must have access to both conversations.
A response must finish generating before it is transferred.
The extension transfers rendered response text, not the complete visual formatting of the original message.
Images, interactive widgets, and other rich content are not guaranteed to transfer as their original visual elements.
The current code-block extraction targets the latest code block in the assistant wrapper. Multiple separate code blocks may require additional extraction logic.
Generation detection should be retested if ChatGPT changes its Stop-generation controls.
The extension relies on the destination composer and Send button remaining compatible with its selectors.
🚀 Future Improvements

The following enhancements could be considered for future versions:

Transfer history and activity logs.
Success and failure notifications.
Improved retry handling.
Support for multiple source conversations.
Support for multiple destination conversations.
Improved rich-text and Markdown preservation.
Support for multiple code blocks in a single response.
Configurable transfer delays.
Better recovery after page refreshes.
Improved compatibility with future ChatGPT interface changes.

These are potential improvements and are not claimed as implemented features.

📌 Final Project Summary

ChatGPT Copy Bridge is a Chrome Extension designed to automate communication between two ChatGPT conversations.

The extension combines:

Chrome Extension Manifest V3.
Automatic assistant-response detection.
ChatGPT DOM monitoring.
Response extraction.
Response stability checking.
Background service worker communication.
Chrome Storage API.
Chrome Tabs API.
Automatic destination composer insertion.
Automatic response sending.
Complete Workflow

Submit or edit prompt → ChatGPT generates response → Copy Bridge detects completion → Extract response → Background transfer → Destination insertion → Automatic sending.

The extension supports repeated identical responses, plain-text responses, and code-block content.

<blockquote>

Current Status: Working and Tested ✅

The main source-to-destination response automation workflow is operational.

</blockquote>

👨‍💻 Author

Developed as a ChatGPT conversation automation project.

📜 License

No license has been specified yet.

If you plan to distribute this repository publicly, consider adding an appropriate open-source license.

<p align="center">

ChatGPT Copy Bridge — Connecting conversations through automation. 🔗

</p>
