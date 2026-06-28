# ZD AIAA Parser

**Zendesk AI Agent Advanced Analyzer** — a client-side tool for parsing and visualizing conversation logs exported from Zendesk AI Agents (Advanced/Ultimate).

## What It Does

ZD AIAA Parser takes raw JSON conversation data from Zendesk AI Agent Advanced (AIAA) and renders it into a readable, interactive analysis dashboard. Paste the JSON response body from your browser's Network tab and immediately see:

- **Conversation Overview** — bot ID, conversation IDs, channel, timestamps, duration, message counts, escalation status, language
- **Conversation Data** — user tags, ticket number, ticket status, integration ID, confidence scores
- **Labels & Flags** — auto-detected labels, KB answers, RAG answers, procedures, failed actions, technical difficulty, escalation, visitor drop-off, auto-resolution
- **Conversation Flow** — chronological timeline of every event: messages, actions, API integrations, TIA (task identification), procedure triggers/responses, and more
- **Datadog Log Links** — one-click deep links to filtered Datadog logs for the conversation, with US/EU region toggle
- **Auto-Translation** — detects non-English messages and translates them inline using MyMemory API, with a toggle to show/hide translations

## How to Use

1. Open the Zendesk AI Agents dashboard in your browser
2. Find the conversation log API call in your browser's **Network tab**
3. Copy the response body (JSON)
4. Paste it into the parser's text area
5. Click **Parse** — or use **Load Sample** to try it with embedded demo data

## Conversation Flow Entry Types

The parser recognizes and renders these log entry types with distinct visual treatments:

| Type | Description |
|------|-------------|
| **Message** | Bot or visitor messages with source badges (automation, human, event), annotations, intent detection, and confidence scores |
| **Action** | Bot-initiated actions (label changes, API calls, escalations) with task name and target |
| **API Integration** | External API calls with scenario name, response code, request parameters, and variable mappings |
| **TIA** (Task Identification) | Intent detection events with reasoning, confidence, detected tasks, and predicted intents |
| **Procedure Trigger** | Procedure execution start with inputs and variables |
| **Procedure Finished** | Procedure completion with output data |
| **Procedure Response** | Mid-procedure response data |
| **Generic** | Fallback renderer for unrecognized entry types |

## Features

### Region Toggle (US / EU)
Switch between US and EU Datadog endpoints. All log links update instantly — no re-parse needed.

### Translation
- Auto-detects non-English messages and creates translation boxes
- Uses MyMemory translation API with language auto-detection
- Hides translation boxes for messages already in English
- Toggle translations on/off; translation progress indicator shows count

### Collapsible Reasoning Panels
TIA (Task Identification) entries include the model's reasoning for intent detection. These are collapsible panels — click to expand/collapse.

### Source Badges
Each message shows a source badge:
- **Auto** — AI-generated response
- **Human** — Handoff from a live agent
- **Event** — System event (chat started, etc.)
- **Node** — Dialog node response

## Architecture

```
ZD_AIAA_Parser/
├── index.html          # Main page (ShadCN/Tailwind UI, semantic HTML)
├── css/styles.css      # Custom styles, animations, card theming
├── js/app.js           # Parser logic, rendering, translation, Datadog URL builders
└── js/sample-data.js   # Base64-encoded sample conversation JSON (embedded for offline/demo use)
```

**Pure client-side** — no server, no build step, no dependencies to install. Open `index.html` in any browser.

- **Tailwind CSS** (via CDN) for utility-first styling
- **ShadCN/ui-inspired** design tokens (CSS custom properties for theming)
- **MyMemory API** for auto-translation
- **Datadog** deep-link generation for US and EU regions

## Supported JSON Format

The parser expects the AIAA conversation log format from the Zendesk AI Agents API, with:

- `conversation` — top-level object with metadata (IDs, status, labels, languages, duration, escalation, automation stats)
- `log` — array of entries, each with a `type` field (`message`, `action`, `apiIntegration`, `taskIdentificationTriggered`, `procedureTrigger`, `procedureFinished`, `procedureResponse`, etc.)

## License

Private project. All rights reserved.