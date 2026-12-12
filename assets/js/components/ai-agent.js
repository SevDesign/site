// Widget flutuante do Agente de IA da SevMarket (sev-ai-api no Cloud Run).
// Auto-injeta o markup no <body>; basta chamar initAiAgent() no módulo da página
// e incluir o partial components/_ai-agent.scss no CSS da página.
import { AI_PROXY_URL, AI_TENANT_ID } from '../config.js';
import { track } from '../analytics.js';
import { buildWaUrl } from './whatsapp.js';

const ENDPOINT = `${AI_PROXY_URL}/v1/chat/${encodeURIComponent(AI_TENANT_ID)}`;
const IS_CONFIGURED = /^https?:\/\/[^\s<>]+$/i.test(AI_PROXY_URL);

const MOBILE_QUERY = '(max-width: 768px)'; // = $bp-small em abstracts/_tokens.scss
const REQUEST_TIMEOUT_MS = 25000;          // API: teto de 22s somando os fallbacks de modelo
const SLOW_STATUS_MS = 4000;
const QUICK_REPLY_DELAY_MS = 550;
const TEASER_DELAY_MS = 2500;
const TEASER_DURATION_MS = 8000;
const HISTORY_TURNS = 6;                   // = ChatService::MAX_HISTORY_TURNS na API
const MAX_MESSAGE_CHARS = 500;             // = ChatService::MAX_MESSAGE_CHARS na API
const WA_SUMMARY_CHARS = 200;
const WA_HOSTS = new Set(['wa.me', 'api.whatsapp.com']);

// Resolvido a partir deste módulo: funciona em qualquer página sob /SiteOficial/.
const AVATAR_URL = new URL('../../img/branding/icon.svg', import.meta.url).href;

const GREETING = 'Oi! Sou o assistente da SevMarket. Posso tirar suas dúvidas sobre sites, atendimento com IA e sistemas web. Escolha um tema abaixo ou escreva sua pergunta.';

const QUICK_REPLIES = [
    {
        topic: 'servicos',
        label: 'Serviços e soluções',
        answer: 'Trabalhamos com três soluções: Landing Pages e sites rápidos focados em gerar contatos, Atendimento com IA que responde seus clientes 24h, e Sistemas Web sob medida, como painéis e áreas internas para organizar sua operação.'
    },
    {
        topic: 'ia',
        label: 'Como funciona a IA?',
        answer: 'O assistente fica no seu site, como este aqui, e responde dúvidas 24h com as informações da sua empresa. Quando o visitante demonstra interesse, ele encaminha o contato para o seu WhatsApp já com o contexto da conversa.'
    },
    {
        topic: 'prazo',
        label: 'Prazo de entrega',
        answer: 'Landing pages e atendimento com IA ficam prontos em 5 a 10 dias úteis. Sistemas web seguem um cronograma por etapas, definido junto com você.'
    },
    {
        topic: 'orcamento',
        label: 'Pedir orçamento',
        answer: 'Ótimo! Toque no botão abaixo e fale direto com a nossa equipe no WhatsApp para montar o seu orçamento.',
        waMessage: 'Olá! Vim pelo assistente do site da SevMarket e gostaria de um orçamento.'
    }
];

const FALLBACK_TEXT = {
    http_429: 'Recebi muitas mensagens em pouco tempo. Para não te deixar esperando, continue com a nossa equipe no WhatsApp.',
    timeout: 'Demorei mais do que o normal para responder. Nossa equipe te atende agora pelo WhatsApp.',
    default: 'Não consegui responder agora. Nossa equipe te atende direto pelo WhatsApp.'
};

const ICON_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
const ICON_CHAT = `<svg ${ICON_ATTRS}><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
const ICON_CLOSE = `<svg ${ICON_ATTRS}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
const ICON_SEND = `<svg ${ICON_ATTRS}><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`;

const TEMPLATE = `
    <div class="ai-agent__teaser" data-ai-teaser>
        <button type="button" class="ai-agent__teaser-text" data-ai-teaser-open>Dúvidas sobre o seu projeto? Fale com o nosso assistente.</button>
        <button type="button" class="ai-agent__icon-btn ai-agent__teaser-close" data-ai-teaser-close aria-label="Dispensar aviso">${ICON_CLOSE}</button>
    </div>

    <section class="ai-agent__window" id="ai-agent-window" role="dialog" aria-labelledby="ai-agent-title" tabindex="-1" data-lenis-prevent data-ai-window>
        <header class="ai-agent__header">
            <span class="ai-agent__avatar"><img src="${AVATAR_URL}" alt="" width="28" height="28"></span>
            <div class="ai-agent__heading">
                <h2 class="ai-agent__title" id="ai-agent-title">Assistente SevMarket</h2>
                <p class="ai-agent__status" data-state="online" data-ai-status>
                    <span class="ai-agent__status-dot" aria-hidden="true"></span>
                    <span data-ai-status-text>Online</span>
                </p>
            </div>
            <button type="button" class="ai-agent__icon-btn ai-agent__close" data-ai-close aria-label="Fechar assistente">${ICON_CLOSE}</button>
        </header>

        <div class="ai-agent__messages" role="log" aria-live="polite" aria-label="Conversa com o assistente" data-lenis-prevent data-ai-messages></div>

        <form class="ai-agent__composer" novalidate data-ai-form>
            <label class="ai-agent__sr-only" for="ai-agent-input">Escreva sua mensagem</label>
            <input class="ai-agent__input" id="ai-agent-input" type="text" maxlength="${MAX_MESSAGE_CHARS}" autocomplete="off" enterkeyhint="send" placeholder="Escreva sua dúvida..." data-ai-input>
            <button type="submit" class="ai-agent__send" aria-label="Enviar mensagem" aria-disabled="false" data-ai-send>${ICON_SEND}</button>
        </form>
    </section>

    <button type="button" class="ai-agent__launcher" aria-label="Abrir assistente da SevMarket" aria-expanded="false" aria-controls="ai-agent-window" data-ai-launcher>
        <span class="ai-agent__launcher-icon ai-agent__launcher-icon--chat">${ICON_CHAT}</span>
        <span class="ai-agent__launcher-icon ai-agent__launcher-icon--close">${ICON_CLOSE}</span>
    </button>
`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const createEl = (tag, className) => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
};

// Só aceita links https do WhatsApp vindos da API; qualquer outra coisa é descartada.
const safeWhatsAppUrl = (value) => {
    if (typeof value !== 'string') return null;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && WA_HOSTS.has(url.hostname) ? url.href : null;
    } catch {
        return null;
    }
};

// Mesmo formato do handoff da API, para o fallback local também levar o contexto.
const contextWaUrl = (question) => {
    let summary = question.slice(0, WA_SUMMARY_CHARS);
    if (question.length > WA_SUMMARY_CHARS) summary = `${summary.trimEnd()}...`;
    return buildWaUrl(`Olá! Vim pelo site da SevMarket e gostaria de falar sobre: ${summary}`);
};

export function initAiAgent() {
    if (document.querySelector('[data-ai-agent]')) return;

    const root = createEl('div', 'ai-agent');
    root.setAttribute('data-ai-agent', '');
    root.innerHTML = TEMPLATE; // markup estático: nenhum dado dinâmico entra aqui
    document.body.append(root);

    const teaserEl = root.querySelector('[data-ai-teaser]');
    const windowEl = root.querySelector('[data-ai-window]');
    const messagesEl = root.querySelector('[data-ai-messages]');
    const formEl = root.querySelector('[data-ai-form]');
    const inputEl = root.querySelector('[data-ai-input]');
    const sendEl = root.querySelector('[data-ai-send]');
    const statusEl = root.querySelector('[data-ai-status]');
    const statusTextEl = root.querySelector('[data-ai-status-text]');
    const launcherEl = root.querySelector('[data-ai-launcher]');

    const mobileQuery = window.matchMedia(MOBILE_QUERY);
    const viewport = window.visualViewport;
    const history = []; // [{ role: 'user' | 'model', text }], sempre em pares

    let isOpen = false;
    let started = false;
    let busy = false;
    let prewarmed = false;
    let mobileActive = false;
    let lockedScrollY = 0;
    let quickRepliesEl = null;
    let teaserShowTimer = null;
    let teaserHideTimer = null;

    // ---------- Pre-warming do Cloud Run ----------
    const prewarm = () => {
        if (prewarmed || !IS_CONFIGURED) return;
        prewarmed = true;
        fetch(ENDPOINT, { method: 'HEAD' })
            .then((res) => {
                if (!res.ok) prewarmed = false;
            })
            .catch(() => {
                prewarmed = false;
            });
    };

    // ---------- Mensagens ----------
    const scrollToBottom = () => {
        messagesEl.scrollTop = messagesEl.scrollHeight;
    };

    // textContent: texto do usuário/API nunca é interpretado como HTML (anti-XSS).
    const appendMessage = (role, text) => {
        const row = createEl('div', `ai-agent__msg ai-agent__msg--${role}`);
        const bubble = createEl('p', 'ai-agent__bubble');
        bubble.textContent = text;
        row.append(bubble);
        messagesEl.append(row);
        scrollToBottom();
        return row;
    };

    const appendAction = (row, href, label, source) => {
        const link = createEl('a', 'ai-agent__action');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = label;
        link.addEventListener('click', () => track('chat_handoff_click', { source }));
        row.append(link);
        scrollToBottom();
    };

    const showTyping = () => {
        const row = createEl('div', 'ai-agent__msg ai-agent__msg--bot ai-agent__msg--typing');
        row.innerHTML = '<span class="ai-agent__bubble"><span class="ai-agent__dot"></span><span class="ai-agent__dot"></span><span class="ai-agent__dot"></span><span class="ai-agent__sr-only">Assistente digitando…</span></span>';
        messagesEl.append(row);
        scrollToBottom();
        return row;
    };

    const remember = (userText, modelText) => {
        history.push({ role: 'user', text: userText }, { role: 'model', text: modelText });
        if (history.length > HISTORY_TURNS) history.splice(0, history.length - HISTORY_TURNS);
    };

    const setStatus = (state) => {
        statusEl.dataset.state = state;
        statusTextEl.textContent = state === 'busy' ? 'Consultando...' : 'Online';
    };

    // aria-disabled (e não disabled) para o foco não se perder do botão/input.
    const setBusy = (value) => {
        busy = value;
        sendEl.setAttribute('aria-disabled', String(value));
    };

    // ---------- Quick replies (locais, sem API) ----------
    const removeQuickReplies = () => {
        if (!quickRepliesEl) return;
        const hadFocus = quickRepliesEl.contains(document.activeElement);
        quickRepliesEl.remove();
        quickRepliesEl = null;
        // Mobile: foca o diálogo para não abrir o teclado sozinho
        if (hadFocus) (mobileActive ? windowEl : inputEl).focus({ preventScroll: true });
    };

    const handleQuickReply = async (item) => {
        if (busy) return;
        removeQuickReplies();
        track('chat_quick_reply', { topic: item.topic });
        appendMessage('user', item.label);

        setBusy(true);
        const typing = showTyping();
        await wait(QUICK_REPLY_DELAY_MS);
        typing.remove();
        setBusy(false);

        const row = appendMessage('bot', item.answer);
        if (item.waMessage) {
            appendAction(row, buildWaUrl(item.waMessage), 'Continuar no WhatsApp →', 'quick_reply');
        }
        remember(item.label, item.answer);
    };

    const renderQuickReplies = () => {
        quickRepliesEl = createEl('div', 'ai-agent__quick');
        quickRepliesEl.setAttribute('role', 'group');
        quickRepliesEl.setAttribute('aria-label', 'Sugestões de perguntas');
        QUICK_REPLIES.forEach((item) => {
            const chip = createEl('button', 'ai-agent__chip');
            chip.type = 'button';
            chip.textContent = item.label;
            chip.addEventListener('click', () => handleQuickReply(item));
            quickRepliesEl.append(chip);
        });
        messagesEl.append(quickRepliesEl);
        scrollToBottom();
    };

    // ---------- Envio à API ----------
    const requestReply = async (message) => {
        if (!IS_CONFIGURED) {
            await wait(QUICK_REPLY_DELAY_MS);
            return { ok: false, reason: 'not_configured', data: null };
        }

        const controller = new AbortController();
        const timeoutTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        const slowTimer = setTimeout(() => setStatus('busy'), SLOW_STATUS_MS);

        try {
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, history: history.slice(-HISTORY_TURNS) }),
                signal: controller.signal
            });
            const data = await res.json().catch(() => null);

            if (controller.signal.aborted) return { ok: false, reason: 'timeout', data: null };
            if (!res.ok) return { ok: false, reason: `http_${res.status}`, data };
            if (typeof data?.reply !== 'string' || data.reply.trim() === '') {
                return { ok: false, reason: 'invalid_response', data };
            }
            return { ok: true, data };
        } catch (error) {
            return { ok: false, reason: error?.name === 'AbortError' ? 'timeout' : 'network', data: null };
        } finally {
            clearTimeout(timeoutTimer);
            clearTimeout(slowTimer);
            setStatus('online');
        }
    };

    const renderFallback = (reason, data, question) => {
        track('chat_fallback_triggered', { reason });
        const row = appendMessage('bot', FALLBACK_TEXT[reason] ?? FALLBACK_TEXT.default);
        const href = safeWhatsAppUrl(data?.handoff?.whatsappUrl) ?? contextWaUrl(question);
        appendAction(row, href, 'Falar no WhatsApp →', 'fallback');
    };

    const sendMessage = async (rawText) => {
        const text = rawText.trim().slice(0, MAX_MESSAGE_CHARS);
        if (!text || busy) return;

        inputEl.value = '';
        removeQuickReplies();
        appendMessage('user', text);
        track('chat_message_sent');

        setBusy(true);
        const typing = showTyping();
        const result = await requestReply(text);
        typing.remove();
        setBusy(false);

        if (!result.ok) {
            renderFallback(result.reason, result.data, text);
            return;
        }

        const reply = result.data.reply.trim();
        remember(text, reply);
        const row = appendMessage('bot', reply);

        const handoff = result.data.handoff;
        if (handoff?.suggested === true && handoff?.whatsappUrl) {
            const href = safeWhatsAppUrl(handoff.whatsappUrl) ?? contextWaUrl(text);
            appendAction(row, href, 'Continuar no WhatsApp →', 'api');
        }
    };

    // ---------- Mobile: altura visível real, scroll travado e foco preso ----------
    const syncViewport = () => {
        if (!viewport) return;
        root.style.setProperty('--ai-agent-vvh', `${Math.round(viewport.height)}px`);
        root.style.setProperty('--ai-agent-vvt', `${Math.round(viewport.offsetTop)}px`);
    };

    const onViewportResize = () => {
        syncViewport();
        scrollToBottom(); // teclado abriu/fechou: mantém a última mensagem visível
    };

    const lockScroll = () => {
        const html = document.documentElement;
        lockedScrollY = window.scrollY;
        html.style.setProperty('--ai-agent-lock-top', `${-lockedScrollY}px`);
        html.classList.add('ai-agent-locked');
    };

    const unlockScroll = () => {
        const html = document.documentElement;
        html.classList.remove('ai-agent-locked');
        html.style.removeProperty('--ai-agent-lock-top');
        window.scrollTo(0, lockedScrollY);
    };

    const setupMobile = () => {
        mobileActive = true;
        windowEl.setAttribute('aria-modal', 'true');
        lockScroll();
        viewport?.addEventListener('resize', onViewportResize);
        viewport?.addEventListener('scroll', syncViewport);
        syncViewport();
    };

    const teardownMobile = () => {
        if (!mobileActive) return;
        mobileActive = false;
        windowEl.removeAttribute('aria-modal');
        viewport?.removeEventListener('resize', onViewportResize);
        viewport?.removeEventListener('scroll', syncViewport);
        root.style.removeProperty('--ai-agent-vvh');
        root.style.removeProperty('--ai-agent-vvt');
        unlockScroll();
    };

    const applyMode = () => {
        if (!isOpen) return;
        if (mobileQuery.matches && !mobileActive) setupMobile();
        else if (!mobileQuery.matches && mobileActive) teardownMobile();
    };

    const trapFocus = (event) => {
        const focusables = [...windowEl.querySelectorAll('a[href], button, input')]
            .filter((node) => node.getClientRects().length > 0);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!windowEl.contains(active)) {
            event.preventDefault();
            first.focus();
        } else if (event.shiftKey && (active === first || active === windowEl)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        }
    };

    const onKeydown = (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
        } else if (event.key === 'Tab' && mobileActive) {
            trapFocus(event);
        }
    };

    // ---------- Teaser ----------
    const hideTeaser = () => {
        clearTimeout(teaserShowTimer);
        clearTimeout(teaserHideTimer);
        root.classList.remove('has-teaser');
    };

    const showTeaser = () => {
        if (isOpen || started) return;
        root.classList.add('has-teaser');
        teaserHideTimer = setTimeout(() => {
            // Não some enquanto o visitante estiver com o foco nele (teclado)
            if (!teaserEl.contains(document.activeElement)) hideTeaser();
        }, TEASER_DURATION_MS);
    };

    // ---------- Abrir / fechar ----------
    function open(trigger) {
        if (isOpen) return;
        isOpen = true;
        hideTeaser();

        if (!started) {
            started = true;
            appendMessage('bot', GREETING);
            renderQuickReplies();
        }

        root.classList.add('is-open');
        launcherEl.setAttribute('aria-expanded', 'true');
        launcherEl.setAttribute('aria-label', 'Fechar assistente da SevMarket');
        applyMode();
        document.addEventListener('keydown', onKeydown);

        prewarm();
        track('chat_open', { trigger });

        // Mobile: foca o diálogo (sem abrir o teclado por cima das sugestões)
        if (mobileActive) windowEl.focus({ preventScroll: true });
        else inputEl.focus({ preventScroll: true });
        scrollToBottom();
    }

    function close() {
        if (!isOpen) return;
        isOpen = false;
        root.classList.remove('is-open');
        launcherEl.setAttribute('aria-expanded', 'false');
        launcherEl.setAttribute('aria-label', 'Abrir assistente da SevMarket');
        document.removeEventListener('keydown', onKeydown);
        teardownMobile();
        launcherEl.focus({ preventScroll: true });
    }

    // ---------- Eventos ----------
    launcherEl.addEventListener('click', () => (isOpen ? close() : open('launcher')));
    root.querySelector('[data-ai-close]').addEventListener('click', close);
    root.querySelector('[data-ai-teaser-open]').addEventListener('click', () => open('teaser'));
    root.querySelector('[data-ai-teaser-close]').addEventListener('click', () => {
        const hadFocus = teaserEl.contains(document.activeElement);
        hideTeaser();
        if (hadFocus) launcherEl.focus({ preventScroll: true });
    });

    inputEl.addEventListener('focus', prewarm);
    formEl.addEventListener('submit', (event) => {
        event.preventDefault();
        sendMessage(inputEl.value);
    });

    mobileQuery.addEventListener('change', applyMode);

    teaserShowTimer = setTimeout(showTeaser, TEASER_DELAY_MS);
}
