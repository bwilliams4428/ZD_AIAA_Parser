// ============================================
// ZD AIAA Parser — Main Application
// shadcn/ui + Tailwind + Framer Motion style
// ============================================

let parsedData = null;
let translationEnabled = false;
let translationCache = {};
let selectedRegion = 'us';

// ---- Region selector ----
function setRegion(region) {
    selectedRegion = region;
    document.getElementById('region-us').classList.toggle('region-active', region === 'us');
    document.getElementById('region-eu').classList.toggle('region-active', region === 'eu');
    document.getElementById('region-us').classList.toggle('text-muted-foreground', region !== 'us');
    document.getElementById('region-eu').classList.toggle('text-muted-foreground', region !== 'eu');
    if (parsedData) {
        renderLogsSection();
        updateRagaLogLinks();
    }
}

// ---- Datadog URL builders ----
function buildConvLogsUrl(region, conv) {
    const id = encodeURIComponent(conv._id || '');
    const convId = encodeURIComponent(conv.conversationId || '');
    const from = conv.startTime ? conv.startTime - 3600000 : Date.now() - 86400000;
    const to = (conv.endTime || conv.startTime) ? ((conv.endTime || conv.startTime) + 3600000) : Date.now();
    const query = `service%3Aai-agents-%2A%20env%3Aproduction%20%28%40conversationId%3A${id}%20OR%20%40conversation_id%3A${convId}%20OR%20%22${convId}%22%20OR%20%22${id}%22%29%20-%40application%3A%28ai-agents-dashboard-backend%20OR%20ai-agents-canary-service%20OR%20ai-agents-dashboard-frontend%20OR%20ai-agents-segments%20OR%20ai-agents-looker-middleware%29%20-%40http_request.request%3A%28%22POST%20%2Fapi%2Fbot%2Ffind-by-id-without-secrets%22%20OR%20%22POST%20%2Fdashboard%2Fconversation-log%2Fread-by-conversation-id%22%20OR%20%22POST%20%2Fapi%2Fconversation%2FgetConversations%22%20OR%20%22POST%20%2Fapi%2Fconversation%2Fget-labels%22%20OR%20%22POST%20%2Fapi%2Fbot%2Fread-basic-info-by-user-role%22%20OR%20%22POST%20%2Fdashboard%2Faction%2Fread-list%22%20OR%20%22POST%20%2Fapi%2Fget-personas%22%29`;
    if (region === 'eu') {
        return `https://app.datadoghq.eu/logs?query=${query}&agg_m=count&agg_m_source=base&agg_t=count&cols=service&messageDisplay=inline&refresh_mode=sliding&saved-view-id=202773&storage=hot&stream_sort=asc&viz=stream&from_ts=${from}&to_ts=${to}&live=true`;
    }
    return `https://zendesk.datadoghq.com/logs?query=${query}&additional_filters=%5B%5D&cols=service&fromUser=true&messageDisplay=inline&refresh_mode=sliding&saved-view-id=3917195&storage=hot&stream_sort=asc&viz=stream&from_ts=${from}&to_ts=${to}&live=true`;
}

function buildRagaLogsUrl(region, botId) {
    const conv = parsedData?.conversation;
    const from = conv?.startTime ? conv.startTime - 3600000 : Date.now() - 86400000;
    const to = (conv?.endTime || conv?.startTime) ? ((conv.endTime || conv.startTime) + 3600000) : Date.now();
    const bid = encodeURIComponent(botId || '');
    if (region === 'eu') {
        return `https://app.datadoghq.eu/logs?query=env%3Aproduction%20service%3Aai-agents-raga%20%22Retrieved%20sources%22%20%40bot_id%3A${bid}&agg_m=count&agg_m_source=base&agg_t=count&cols=host%2Cservice&fromUser=true&messageDisplay=inline&refresh_mode=sliding&saved-view-id=185899&storage=hot&stream_sort=desc&viz=stream&from_ts=${from}&to_ts=${to}&live=true`;
    }
    return `https://zendesk.datadoghq.com/logs?query=env%3Aproduction%20service%3Aai-agents-raga%20%22Retrieved%20sources%22%20%40bot_id%3A${bid}&agg_m=count&agg_m_source=base&agg_t=count&cols=service&fromUser=true&messageDisplay=inline&refresh_mode=sliding&saved-view-id=3917195&storage=hot&stream_sort=asc&viz=stream&from_ts=${from}&to_ts=${to}&live=true`;
}

// ---- Logs section (inside overview card) ----
function renderLogsSection() {
    const conv = parsedData.conversation;
    const logsEl = document.getElementById('logs-section');
    const url = buildConvLogsUrl(selectedRegion, conv);
    const regionLabel = selectedRegion === 'eu' ? 'EU' : 'US';
    logsEl.classList.remove('hidden');
    logsEl.innerHTML = `
        <div class="flex items-center gap-3 flex-wrap">
            <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                <span class="font-medium">Server Logs</span>
            </div>
            <a href="${url}" target="_blank" class="dd-log-btn dd-log-btn-purple">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                View Conversation Logs (${regionLabel})
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
            <span class="text-[11px] text-muted-foreground font-mono">Opens Datadog ${regionLabel === 'EU' ? 'EU' : 'US'} · Filtered to this conversation</span>
        </div>`;
}

// Update all RAGA log links already in the DOM when region changes
function updateRagaLogLinks() {
    document.querySelectorAll('.raga-log-link').forEach(el => {
        const botId = el.dataset.botId;
        if (botId) el.href = buildRagaLogsUrl(selectedRegion, botId);
    });
}

// ---- Language code mapping ----
const LANG_NAMES = {
    eng: 'English', nor: 'Norwegian', fra: 'French', spa: 'Spanish',
    por: 'Portuguese', deu: 'German', ita: 'Italian', nld: 'Dutch',
    swe: 'Swedish', dan: 'Danish', fin: 'Finnish', pol: 'Polish',
    rus: 'Russian', jpn: 'Japanese', zho: 'Chinese', kor: 'Korean',
    ara: 'Arabic', tur: 'Turkish', hin: 'Hindi', tha: 'Thai',
    vie: 'Vietnamese', ind: 'Indonesian', msa: 'Malay', eus: 'Basque',
    slv: 'Slovenian', lit: 'Lithuanian', ces: 'Czech', hun: 'Hungarian',
    ron: 'Romanian', bul: 'Bulgarian', hrv: 'Croatian', slk: 'Slovak',
    kat: 'Georgian', ukr: 'Ukrainian', ell: 'Greek', heb: 'Hebrew',
};

const LANG_TO_ISO1 = {
    nor: 'no', eng: 'en', fra: 'fr', spa: 'es', por: 'pt', deu: 'de',
    ita: 'it', nld: 'nl', swe: 'sv', dan: 'da', fin: 'fi', pol: 'pl',
    rus: 'ru', jpn: 'ja', zho: 'zh', kor: 'ko', ara: 'ar', tur: 'tr',
    hin: 'hi', tha: 'th', vie: 'vi', ind: 'id', msa: 'ms', eus: 'eu',
    slv: 'sl', lit: 'lt', ces: 'cs', hun: 'hu', ron: 'ro', bul: 'bg',
    hrv: 'hr', slk: 'sk', kat: 'ka', ukr: 'uk', ell: 'el', heb: 'he',
};

function getLangName(code) { return LANG_NAMES[code] || code; }

// ---- Translation ----
// Primary: Google Translate public endpoint (no key, no daily cap)
// Fallback: MyMemory (5 000 char/day free tier)
// Returns translated string, or null if text is already English, or error string.
async function translateText(text, fromLang) {
    if (!text || text.trim().length === 0) return '';
    const cacheKey = `${fromLang}:${text}`;
    if (translationCache.hasOwnProperty(cacheKey)) return translationCache[cacheKey];
    const fromCode = LANG_TO_ISO1[fromLang] || fromLang;

    // Primary: Google Translate with auto-detect — lets us confirm the text is actually
    // non-English before showing a translation box (metadata lang tags can be wrong).
    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
        const resp = await fetch(url);
        if (resp.ok) {
            const data = await resp.json();
            // data[2] is the detected source language code (e.g. "en", "no", "it")
            const detectedLang = Array.isArray(data) ? data[2] : null;
            if (detectedLang === 'en') {
                translationCache[cacheKey] = null; // already English — no box needed
                return null;
            }
            if (Array.isArray(data) && Array.isArray(data[0])) {
                const translated = data[0].map(chunk => chunk[0] || '').join('');
                if (translated) {
                    translationCache[cacheKey] = translated;
                    return translated;
                }
            }
        }
    } catch (_) { /* fall through to MyMemory */ }

    // Fallback: MyMemory (truncate to 450 chars to stay within their per-request limit)
    try {
        const truncated = text.length > 450 ? text.substring(0, 450) : text;
        const resp = await fetch(
            `https://api.mymemory.translated.net/get?q=${encodeURIComponent(truncated)}&langpair=${fromCode}|en`
        );
        const data = await resp.json();
        if (data.responseStatus === 200 && data.responseData?.translatedText) {
            const t = data.responseData.translatedText + (text.length > 450 ? '…' : '');
            translationCache[cacheKey] = t;
            return t;
        }
        if (data.responseStatus === 429) return '[Quota reached — retry later]';
    } catch (_) { /* ignore */ }

    return '[Translation unavailable]';
}

// ---- Source type badge config (Dialog and Procedure only) ----
function getSourceBadge(msg) {
    const src = msg.botMessageSource;
    if (src === 'dialog')             return { label: 'Dialog',    cls: 'badge-dialog' };
    if (src === 'procedureExecution') return { label: 'Procedure', cls: 'badge-procedure' };
    return null;
}

// ---- Intent hyperlink for AI Agent responses ----
function getIntentLink(entry, msg, botId) {
    if (!botId) return null;
    const src = msg.botMessageSource;

    if (src === 'dialog') {
        const intentId = entry.replyId || entry.source?.replyId;
        if (!intentId) return null;
        const nodeId = entry.source?.nodeId;
        const base = `https://dashboard.us.ultimate.ai/bot/${botId}/dialogue-builder/${intentId}`;
        return { url: nodeId ? `${base}?node=${nodeId}` : base, label: 'View in Dialogue Builder', icon: 'dialog' };
    }

    if (src === 'procedureExecution') {
        const intentId = msg.intentId;
        if (!intentId) return null;
        return { url: `https://dashboard.us.ultimate.ai/bot/${botId}/intent/${intentId}/procedure`, label: 'View Procedure', icon: 'procedure' };
    }

    return null;
}

// ---- Format helpers ----
function formatTime(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}
function formatDateTime(ts) {
    if (!ts) return 'N/A';
    return new Date(ts).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}
function formatDuration(s) {
    if (!s) return 'N/A';
    return `${Math.floor(s/60)}m ${s%60}s`;
}
function esc(str) {
    if (str == null) return '';
    const d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
}
// esc() doesn't encode " — use escAttr() for values inside double-quoted HTML attributes
function escAttr(str) {
    return esc(str).replace(/"/g, '&quot;');
}
let _idCounter = 0;
function uid() { return `id-${++_idCounter}-${Math.random().toString(36).substr(2,6)}`; }

// ---- Parse ----
function parseJSON() {
    const input = document.getElementById('json-input').value.trim();
    const errorEl = document.getElementById('error-msg');
    errorEl.classList.add('hidden');

    if (!input) { showError('Please paste JSON data first.'); return; }

    try { parsedData = JSON.parse(input); }
    catch (e) { showError(`Invalid JSON: ${e.message}`); return; }

    if (!parsedData.conversation && !parsedData.log) {
        showError('JSON does not appear to be Zendesk AIAA data. Expected "conversation" and "log" fields.');
        return;
    }

    renderAll();

    // Show header status dot
    const hs = document.getElementById('header-status');
    hs.classList.remove('hidden');
    hs.classList.add('flex');
}

function showError(msg) {
    const el = document.getElementById('error-msg');
    el.classList.remove('hidden');
    el.classList.add('flex');
    document.getElementById('error-text').textContent = msg;
}

function clearAll() {
    document.getElementById('json-input').value = '';
    document.getElementById('results').classList.add('hidden');
    document.getElementById('error-msg').classList.add('hidden');
    document.getElementById('error-msg').classList.remove('flex');
    document.getElementById('header-status').classList.add('hidden');
    document.getElementById('header-status').classList.remove('flex');
    document.getElementById('logs-section').classList.add('hidden');
    document.getElementById('logs-section').innerHTML = '';
    parsedData = null;
    translationEnabled = false;
    translationCache = {};
    document.getElementById('translate-toggle').checked = false;
    document.getElementById('translation-status').classList.add('hidden');
    document.getElementById('translation-status').classList.remove('flex');
}

// ---- Render All ----
function renderAll() {
    const results = document.getElementById('results');
    results.classList.remove('hidden');
    renderOverview();
    renderLogsSection();
    renderConvoData();
    renderLabels();
    renderConversationFlow();

    // Auto-enable translation immediately after parse
    const toggle = document.getElementById('translate-toggle');
    toggle.checked = true;
    translationEnabled = true;
    autoTranslate();
}

// ---- Overview ----
function renderOverview() {
    const conv = parsedData.conversation;

    // Status badges
    document.getElementById('status-badges').innerHTML = [
        conv.status && `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">${esc(conv.status)}</span>`,
        conv.conversationStatus && `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200">${esc(conv.conversationStatus)}</span>`,
    ].filter(Boolean).join('');

    const cards = [
        { label: 'Bot ID',            value: conv.bot,                             accent: 'border-l-slate-500' },
        { label: 'Conversation ID',   value: conv.conversationId,                 accent: 'border-l-sky-400' },
        { label: 'Platform Convo ID', value: conv.platformConversationId,          accent: 'border-l-violet-400' },
        { label: 'Channel',           value: conv.channel,                         accent: 'border-l-pink-400' },
        { label: 'Start Time',        value: formatDateTime(conv.startTime),       accent: 'border-l-amber-400' },
        { label: 'End Time',          value: formatDateTime(conv.endTime),         accent: 'border-l-amber-400' },
        { label: 'Duration',          value: formatDuration(conv.duration),        accent: 'border-l-emerald-400' },
        { label: 'Bot Messages',      value: conv.automation?.botMessages,         accent: 'border-l-sky-400' },
        { label: 'Visitor Messages',  value: conv.automation?.visitorMessages,     accent: 'border-l-pink-400' },
        { label: 'Escalation',        value: conv.escalation?.tried ? 'Tried' : 'Not tried', accent: 'border-l-rose-400' },
        { label: 'Resolution',        value: conv.automatedResolution ? 'Automated' : 'None', accent: 'border-l-emerald-400' },
        { label: 'Active Language',   value: getLangName(conv.lastActiveLanguage?.language), accent: 'border-l-violet-400' },
    ];

    document.getElementById('overview-grid').innerHTML = cards.map((c, i) => `
        <div class="stat-card rounded-lg border border-border bg-background p-3.5 border-l-2 ${c.accent}" style="animation-delay:${i * 30}ms">
            <p class="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-1 font-mono">${esc(c.label)}</p>
            <p class="text-sm font-semibold text-foreground leading-snug break-all">${esc(c.value)}</p>
        </div>
    `).join('');
}

// ---- Convo Data ----
function renderConvoData() {
    const cd = parsedData.conversation.conversationData;
    const grid = document.getElementById('convo-data-grid');
    if (!cd) { grid.innerHTML = '<p class="text-sm text-muted-foreground">No session data available.</p>'; return; }

    grid.innerHTML = Object.entries(cd).map(([k, v]) => {
        let display = v;
        if (Array.isArray(v)) display = v.join(', ');
        if (v === null) display = '—';
        return `
            <div class="data-row">
                <span class="data-row-key">${esc(k)}</span>
                <span class="data-row-val">${esc(display)}</span>
            </div>
        `;
    }).join('');
}

// ---- Labels & Flags ----
function renderLabels() {
    const conv = parsedData.conversation;
    let html = '';

    (conv.labels || []).forEach(l => {
        html += `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-slate-900 text-white">${esc(l)}</span>`;
    });

    const flags = [
        ['KB Answers',    conv.hasKbAnswers,                 'emerald'],
        ['Procedures',    conv.hasProcedureExecutions,       'amber'],
        ['RAG Answers',   conv.hasRagAnswers,                'emerald'],
        ['Dialogs',       conv.hasDialogs,                   'sky'],
        ['Actions',       conv.hasActions,                   'sky'],
        ['Failed Actions',conv.hasFailedActions,             'rose'],
        ['Tech Difficulty',conv.hasTechnicalDifficultyReplies,'rose'],
        ['Last Msg Understood', conv.wasLastMessageUnderstood,'emerald'],
        ['Escalated',     conv.escalation?.tried,            'rose'],
        ['Visitor Dropped',conv.visitorDropped,              'rose'],
        ['Auto Resolved', conv.automatedResolution,          'emerald'],
    ];

    flags.forEach(([name, val, color]) => {
        if (val) {
            html += `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-${color}-50 text-${color}-700 border border-${color}-200">
                <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor"><path d="M10 3L5 8.5 2 5.5" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
                ${esc(name)}</span>`;
        } else {
            html += `<span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-muted text-muted-foreground">
                <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><line x1="3" y1="3" x2="9" y2="9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="9" y1="3" x2="3" y2="9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                ${esc(name)}</span>`;
        }
    });

    document.getElementById('labels-container').innerHTML = html;
}

// ---- Conversation Flow ----
function renderConversationFlow() {
    const log = parsedData.log;
    if (!log || log.length === 0) return;
    const convLang = parsedData.conversation.lastActiveLanguage?.language || 'eng';
    const flow = document.getElementById('conversation-flow');

    flow.innerHTML = log.map((entry, idx) => {
        const el = renderEntry(entry, idx, convLang);
        return el;
    }).join('');

    // CSS .flow-item-enter animations handle staggered entrances
}

function renderEntry(entry, idx, convLang) {
    const baseClass = 'flow-item-enter flow-row';
    switch (entry.type) {
        case 'message':               return renderMessage(entry, idx, convLang, baseClass);
        case 'action':                return renderAction(entry, baseClass);
        case 'apiIntegration':        return renderAPI(entry, baseClass);
        case 'taskIdentificationTriggered': return renderTIA(entry, baseClass);
        case 'procedureTriggered':    return renderProcedureTrigger(entry, baseClass);
        case 'procedureFinished':     return renderProcedureFinished(entry, baseClass);
        case 'procedureResponseGenerated': return renderProcedureResponse(entry, baseClass);
        default:                      return renderGeneric(entry, baseClass);
    }
}

// ---- Detect if a message needs translation ----
function needsTranslation(msg, isBot, convLang) {
    const text = msg.text || '';
    if (!text.trim()) return null; // skip empty messages

    if (!isBot) {
        // User message: use detected language signals
        const dl = msg.mostConfidentDetectedLanguage;
        if (dl && dl.language && dl.language !== 'eng') return dl.language;
        if (msg.activeLanguage?.language && msg.activeLanguage.language !== 'eng') return msg.activeLanguage.language;
        return null;
    }

    // Bot message: skip only if explicitly tagged as English
    const msgLang = msg.activeLanguage?.language;
    if (msgLang === 'eng') return null;
    if (msgLang && msgLang !== 'eng') return msgLang;

    // No language tag — translate all bot messages in a non-English conversation.
    // Pure-ASCII Norwegian (e.g. "Vennligst skriv inn billettnummeret ditt") can't
    // be distinguished from English without a language-detection call, so we send
    // everything and let MyMemory handle it.
    if (convLang && convLang !== 'eng') return convLang;

    return null;
}

// ---- Message Entry ----
function renderMessage(entry, idx, convLang, baseClass) {
    const msg = entry.message;
    const isBot = msg.isResponse;
    const botId = parsedData.conversation.bot;

    const textLang = needsTranslation(msg, isBot, convLang);
    const transId = uid();
    const reasonId = uid();
    const rawId = uid();

    // Source badge (Dialog / Procedure only)
    let sourceBadgeHtml = '';
    if (isBot && msg.botMessageSource) {
        const sb = getSourceBadge(msg);
        if (sb) sourceBadgeHtml = `<span class="type-badge ${sb.cls}">${sb.label}</span>`;
    }

    // Intent hyperlink + full URL display
    let intentLinkHtml = '';
    let intentUrlHtml = '';
    if (isBot) {
        const link = getIntentLink(entry, msg, botId);
        if (link) {
            const iconSvg = link.icon === 'procedure'
                ? `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`
                : `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
            intentLinkHtml = `<a href="${esc(link.url)}" target="_blank"
                class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-sky-600 hover:text-sky-800 hover:bg-sky-50 transition-colors border border-sky-200">
                ${iconSvg}${esc(link.label)}
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>`;
            intentUrlHtml = `<div class="mt-2 flex items-start gap-1.5 text-[11px]">
                <svg class="flex-shrink-0 mt-0.5" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                <a href="${esc(link.url)}" target="_blank" class="font-mono text-sky-600 hover:text-sky-800 hover:underline break-all leading-relaxed">${esc(link.url)}</a>
            </div>`;
        }
    }

    // Flags
    let flagsHtml = '';
    if (msg.notUnderstood) flagsHtml += `<span class="flag-not-understood">Not Understood</span>`;
    if (msg.isButtonClick)  flagsHtml += `<span class="flag-btn-click">Button Click</span>`;

    // Detected language pill (user messages)
    let langHtml = '';
    if (!isBot && msg.mostConfidentDetectedLanguage) {
        const dl = msg.mostConfidentDetectedLanguage;
        langHtml = `<span class="lang-pill">${getLangName(dl.language)} ${(dl.confidence*100).toFixed(0)}%</span>`;
    }

    // Buttons
    let buttonsHtml = '';
    if (msg.buttons && msg.buttons.length > 0) {
        buttonsHtml = `<div class="flex flex-wrap gap-1.5 mt-3">
            ${msg.buttons.map(b => `<span class="inline-flex items-center rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium shadow-sm">${esc(b.text)}</span>`).join('')}
        </div>`;
    }

    // Procedure step info
    let procHtml = '';
    if (msg.procedureId) {
        procHtml = `<div class="proc-step-block mt-2.5">Step ${esc(msg.procedureStepId)} &mdash; ${esc(msg.procedureSubFlowName)}</div>`;
    }

    // KB metadata + RAGA logs link
    let kbHtml = '';
    if (msg.kbMetaData && msg.kbMetaData.length > 0) {
        const ragaUrl = buildRagaLogsUrl(selectedRegion, botId);
        const regionLabel = selectedRegion === 'eu' ? 'EU' : 'US';
        kbHtml = `<div class="mt-3 rounded-md border border-emerald-200 bg-emerald-50/60 p-3">
            <div class="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                <p class="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">Knowledge Sources</p>
                <a href="${ragaUrl}" target="_blank"
                   class="raga-log-link dd-log-btn dd-log-btn-green"
                   data-bot-id="${escAttr(botId)}">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    View RAGA Logs (${regionLabel})
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </a>
            </div>
            ${msg.kbMetaData.map(kb => `
                <div class="kb-source-card rounded px-2 py-1 text-xs">
                    <span class="font-medium text-emerald-800">${esc(kb.kbName)}</span>
                    <span class="text-emerald-600 mx-1">&middot;</span>
                    <a href="${esc(kb.url)}" target="_blank" class="text-emerald-700 hover:underline">${esc(kb.title)}</a>
                </div>`).join('')}
        </div>`;
    }

    // Translation box — visible immediately, populated by autoTranslate()
    const transHtml = textLang ? `
        <div class="translation-box visible mt-2.5 rounded-md bg-violet-50 border border-violet-200 px-3 py-2.5"
             id="${transId}" data-text="${escAttr(msg.text)}" data-lang="${textLang}">
            <p class="text-[10px] font-semibold uppercase tracking-wider text-violet-600 mb-1">
                <span class="inline-flex items-center gap-1">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
                    English Translation
                </span>
            </p>
            <p class="translation-text text-xs text-violet-800 italic">Translating…</p>
        </div>` : '';

    // Reasoning (collapsible)
    const reasoning = msg.reasoning || msg.inferenceReasoning;
    let reasonHtml = '';
    if (reasoning) {
        reasonHtml = `
            <button class="reasoning-toggle-btn mt-2" id="btn-${reasonId}" onclick="togglePanel('${reasonId}', this)">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                Reasoning
            </button>
            <div class="reasoning-panel mt-1 rounded-md bg-muted/50 border border-border/60 px-3 py-2.5 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap" id="${reasonId}">${esc(reasoning)}</div>`;
    }

    let rawHtml = '';
    if (msg.rawResponse) {
        rawHtml = `
            <button class="reasoning-toggle-btn mt-1" id="btn-${rawId}" onclick="togglePanel('${rawId}', this)">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                Raw Response
            </button>
            <div class="reasoning-panel mt-1 rounded-md bg-muted/50 border border-border/60 px-3 py-2.5 text-xs font-mono text-muted-foreground leading-relaxed whitespace-pre-wrap" id="${rawId}">${esc(msg.rawResponse)}</div>`;
    }

    const avatarBot = `<div class="w-7 h-7 rounded-full bg-sky-100 border border-sky-200 flex-shrink-0 flex items-center justify-center">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7H3a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/><path d="M9 14v3M15 14v3M12 17v3"/></svg>
    </div>`;
    const avatarUser = `<div class="w-7 h-7 rounded-full bg-pink-100 border border-pink-200 flex-shrink-0 flex items-center justify-center">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ec4899" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
    </div>`;

    return `
    <div class="${baseClass} px-5 py-4">
        <div class="flex items-start gap-3 ${isBot ? '' : 'flex-row-reverse'}">
            ${isBot ? avatarBot : avatarUser}
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1.5 flex-wrap ${isBot ? '' : 'flex-row-reverse'}">
                    <span class="text-xs font-semibold ${isBot ? 'text-sky-600' : 'text-pink-600'}">${isBot ? 'AI Agent' : 'End User'}</span>
                    ${sourceBadgeHtml}
                    ${intentLinkHtml}
                    ${flagsHtml}
                    ${langHtml}
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                <div class="${isBot ? 'msg-bot-bubble' : 'msg-user-bubble'} px-3.5 py-2.5 text-sm leading-relaxed">
                    <p class="whitespace-pre-wrap break-words">${esc(msg.text)}</p>
                    ${intentUrlHtml}
                    ${transHtml}
                    ${buttonsHtml}
                    ${procHtml}
                    ${kbHtml}
                    ${reasonHtml}
                    ${rawHtml}
                </div>
            </div>
        </div>
    </div>`;
}

// ---- Action Entry ----
function renderAction(entry, baseClass) {
    const a = entry.action;
    const srcLabel = entry.source?.eventName ? `${entry.source.type} / ${entry.source.eventName}` : entry.source?.type || '';
    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-center gap-3">
            <div class="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 flex-shrink-0 flex items-center justify-center">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </div>
            <div class="flex-1 flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-amber-700">Action</span>
                <span class="type-badge badge-action">${esc(a.task)}</span>
                <span class="text-xs text-foreground font-medium">${esc(a.name)}</span>
                <span class="text-[11px] text-muted-foreground">→ ${esc(a.target)}</span>
                ${srcLabel ? `<span class="text-[10px] text-muted-foreground/70 font-mono">${esc(srcLabel)}</span>` : ''}
                <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
            </div>
        </div>
    </div>`;
}

// ---- API Integration Entry ----
function renderAPI(entry, baseClass) {
    const api = entry.apiIntegration;
    const code = api.responseCode;
    const codeClass = code && code.startsWith('2') ? 'code-2xx' : 'code-err';
    const botId = parsedData.conversation.bot;

    // Dashboard link — source replyId is the integration ID
    let dashLinkHtml = '';
    const integrationId = entry.source?.replyId || api.integrationId || api.scenarioId;
    if (integrationId) {
        const dashUrl = `https://dashboard.us.ultimate.ai/admin/api-integrations/${integrationId}/details`;
        dashLinkHtml = `<div class="mt-1.5 flex items-start gap-1.5 text-[11px]">
            <svg class="flex-shrink-0 mt-0.5" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <a href="${esc(dashUrl)}" target="_blank" class="font-mono text-sky-600 hover:text-sky-800 hover:underline break-all">${esc(dashUrl)}</a>
        </div>`;
    }

    let paramsHtml = '';
    if (api.requestParameters?.length > 0) {
        paramsHtml = `<div class="mt-2.5">
            <p class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Request Parameters</p>
            <div class="rounded-md border border-border/60 bg-muted/30 overflow-hidden">
                ${api.requestParameters.map(p => `
                <div class="flex items-baseline gap-2 px-3 py-1.5 border-b border-border/40 last:border-b-0 text-xs">
                    <span class="font-mono text-muted-foreground min-w-[100px] flex-shrink-0">${esc(p.name)}</span>
                    <span class="font-medium text-foreground break-all">${esc(p.value)}</span>
                </div>`).join('')}
            </div>
        </div>`;
    }

    let payloadHtml = '';
    if (api.variableMappings?.length > 0) {
        payloadHtml = `<div class="mt-2.5">
            <p class="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 mb-1.5">Response Payload</p>
            <div class="rounded-md border border-emerald-200 bg-emerald-50/60 overflow-hidden">
                ${api.variableMappings.map(v => `
                <div class="flex items-baseline gap-2 px-3 py-1.5 border-b border-emerald-200/60 last:border-b-0 text-xs">
                    <span class="font-mono text-emerald-700 min-w-[100px] flex-shrink-0">${esc(v.name)}</span>
                    <span class="font-medium text-emerald-900 break-all">${esc(Array.isArray(v.value) ? v.value.join(', ') : v.value)}</span>
                </div>`).join('')}
            </div>
        </div>`;
    }

    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-start gap-3">
            <div class="w-7 h-7 rounded-full bg-sky-50 border border-sky-200 flex-shrink-0 flex items-center justify-center mt-0.5">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-sky-700">API Integration</span>
                    <span class="type-badge ${codeClass}">${esc(code)}</span>
                    <span class="text-xs text-foreground font-medium">${esc(api.scenarioName)}</span>
                    <span class="text-[11px] text-muted-foreground">(${esc(api.scenarioType)})</span>
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                ${dashLinkHtml}
                ${paramsHtml}
                ${payloadHtml}
            </div>
        </div>
    </div>`;
}

// ---- TIA Entry ----
function renderTIA(entry, baseClass) {
    const ti = entry.taskIdentification;
    const reasonId = uid();

    let tasksHtml = '';
    if (ti.confidentTask) {
        tasksHtml += `<div class="flex items-start gap-1.5 text-xs mt-1">
            <span class="mt-0.5 w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0"></span>
            <div><span class="font-semibold text-violet-800">${esc(ti.confidentTask.name)}</span><span class="text-muted-foreground ml-1">&mdash; ${esc(ti.confidentTask.description)}</span></div>
        </div>`;
    }

    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-start gap-3">
            <div class="w-7 h-7 rounded-full bg-violet-50 border border-violet-200 flex-shrink-0 flex items-center justify-center mt-0.5">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-violet-700">Task Detection</span>
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                ${tasksHtml}
                ${ti.unverbalizedResponse ? `<p class="text-xs text-muted-foreground italic mt-1">"${esc(ti.unverbalizedResponse)}"</p>` : ''}
                ${ti.reasoning ? `
                    <button class="reasoning-toggle-btn mt-1.5" id="btn-${reasonId}" onclick="togglePanel('${reasonId}', this)">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        Reasoning
                    </button>
                    <div class="reasoning-panel rounded-md bg-muted/40 border border-border/50 px-3 py-2.5 mt-1 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap" id="${reasonId}">${esc(ti.reasoning)}</div>
                ` : ''}
            </div>
        </div>
    </div>`;
}

// ---- Procedure Triggered ----
function renderProcedureTrigger(entry, baseClass) {
    const pt = entry.procedureTriggered;
    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-center gap-3">
            <div class="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 flex-shrink-0 flex items-center justify-center">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
            </div>
            <div class="flex items-center gap-2 flex-wrap flex-1">
                <span class="text-xs font-semibold text-amber-700">Procedure Triggered</span>
                <span class="type-badge badge-procedure">${esc(pt.procedureType)}</span>
                <span class="text-[10px] text-muted-foreground font-mono">${esc(pt.procedureId?.substring(0,12))}…</span>
                <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
            </div>
        </div>
    </div>`;
}

// ---- Procedure Finished ----
function renderProcedureFinished(entry, baseClass) {
    const pf = entry.procedureFinished;
    const reasonId = uid();
    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-start gap-3">
            <div class="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 flex-shrink-0 flex items-center justify-center mt-0.5">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-emerald-700">Procedure Finished</span>
                    <span class="type-badge badge-procedure">${esc(pf.procedureType)}</span>
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                ${pf.reasoning ? `
                    <button class="reasoning-toggle-btn mt-1.5" id="btn-${reasonId}" onclick="togglePanel('${reasonId}', this)">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        Reasoning
                    </button>
                    <div class="reasoning-panel rounded-md bg-muted/40 border border-border/50 px-3 py-2.5 mt-1 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap" id="${reasonId}">${esc(pf.reasoning)}</div>
                ` : ''}
            </div>
        </div>
    </div>`;
}

// ---- Procedure Response Generated ----
function renderProcedureResponse(entry, baseClass) {
    const pr = entry.procedureResponseGenerated;
    const reasonId = uid();
    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-start gap-3">
            <div class="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 flex-shrink-0 flex items-center justify-center mt-0.5">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-semibold text-amber-700">Procedure Response Generated</span>
                    <span class="type-badge badge-procedure">${esc(pr.procedureType)}</span>
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                ${pr.reasoning ? `
                    <button class="reasoning-toggle-btn mt-1.5" id="btn-${reasonId}" onclick="togglePanel('${reasonId}', this)">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        Reasoning
                    </button>
                    <div class="reasoning-panel rounded-md bg-muted/40 border border-border/50 px-3 py-2.5 mt-1 text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap" id="${reasonId}">${esc(pr.reasoning)}</div>
                ` : ''}
            </div>
        </div>
    </div>`;
}

// ---- Generic ----
function renderGeneric(entry, baseClass) {
    const contentKey = entry.type;
    const content = entry[contentKey] || entry;
    const collapseId = uid();
    return `
    <div class="${baseClass} px-5 py-3">
        <div class="flex items-center gap-3">
            <div class="w-7 h-7 rounded-full bg-muted border border-border flex-shrink-0 flex items-center justify-center">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
            </div>
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                    <span class="text-xs font-mono text-muted-foreground">${esc(entry.type)}</span>
                    <span class="text-[10px] text-muted-foreground ml-auto font-mono">${formatTime(entry.timestamp)}</span>
                </div>
                <button class="reasoning-toggle-btn mt-1" id="btn-${collapseId}" onclick="togglePanel('${collapseId}', this)">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                    Payload
                </button>
                <div class="reasoning-panel rounded-md bg-muted/40 border border-border/50 px-3 py-2.5 mt-1 text-xs font-mono text-muted-foreground leading-relaxed overflow-x-auto" id="${collapseId}">${esc(JSON.stringify(content, null, 2))}</div>
            </div>
        </div>
    </div>`;
}

// ---- Toggle collapsible panel ----
function togglePanel(id, btn) {
    const el = document.getElementById(id);
    if (!el) return;
    const isOpen = el.classList.toggle('open');
    if (btn) btn.classList.toggle('open', isOpen);

    // CSS transition on .reasoning-panel handles open/close animation
}

// ---- Toggle Translation ----
// ---- Auto-translate all visible translation boxes ----
async function autoTranslate() {
    const statusEl = document.getElementById('translation-status');
    const statusText = document.getElementById('translation-status-text');
    const boxes = document.querySelectorAll('.translation-box');
    if (boxes.length === 0) return;

    statusEl.classList.remove('hidden');
    statusEl.classList.add('flex');
    statusText.textContent = `Translating 0 / ${boxes.length}…`;

    let count = 0;
    for (const box of boxes) {
        const text = box.dataset.text;
        const lang = box.dataset.lang;
        const textEl = box.querySelector('.translation-text');
        if (text && lang && textEl) {
            const translated = await translateText(text, lang);
            if (translated === null) {
                // Text detected as English — hide the translation box entirely
                box.style.display = 'none';
            } else {
                textEl.textContent = translated;
                textEl.classList.remove('italic');
                count++;
                statusText.textContent = `Translating ${count} / ${boxes.length}…`;
            }
            if (count < boxes.length) await new Promise(r => setTimeout(r, 120));
        }
    }

    // Swap spinner icon to checkmark
    const spinnerSvg = statusEl.querySelector('svg');
    if (spinnerSvg) {
        spinnerSvg.outerHTML = `<svg class="w-3 h-3 text-emerald-500 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    statusText.textContent = `${count} message${count !== 1 ? 's' : ''} translated`;
}

// ---- Manual toggle (show/hide translation boxes) ----
async function toggleTranslation() {
    translationEnabled = document.getElementById('translate-toggle').checked;
    const statusEl = document.getElementById('translation-status');

    if (translationEnabled) {
        // Only show boxes not hidden by English-detection (display:none = confirmed English)
        document.querySelectorAll('.translation-box').forEach(b => {
            if (b.style.display !== 'none') b.classList.add('visible');
        });
        await autoTranslate();
    } else {
        document.querySelectorAll('.translation-box').forEach(b => b.classList.remove('visible'));
        statusEl.classList.add('hidden');
        statusEl.classList.remove('flex');
    }
}

// ---- Load Sample ----
async function loadSample() {
    const btn = document.getElementById('sample-btn');
    const origContent = btn.innerHTML;
    btn.innerHTML = `<svg class="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Loading…`;
    btn.disabled = true;

    try {
        // Use the embedded sample (works for both file:// and http://)
        let text;
        if (typeof SAMPLE_JSON_B64 !== 'undefined') {
            // atob() returns a binary string; decode as UTF-8 so non-ASCII chars
            // (Norwegian å/ø/æ etc.) are preserved correctly instead of becoming Ã¥ etc.
            const bytes = Uint8Array.from(atob(SAMPLE_JSON_B64), c => c.charCodeAt(0));
            text = new TextDecoder('utf-8').decode(bytes);
        } else {
            const resp = await fetch('sample.json');
            if (!resp.ok) throw new Error('not found');
            text = await resp.text();
        }
        const ta = document.getElementById('json-input');
        ta.value = text;
        ta.focus();
        ta.setSelectionRange(0, 0);
        ta.scrollTop = 0;
    } catch (e) {
        document.getElementById('json-input').placeholder = 'Paste your Zendesk AI Agent Advanced JSON here…';
        document.getElementById('json-input').focus();
    } finally {
        btn.innerHTML = origContent;
        btn.disabled = false;
    }
}
