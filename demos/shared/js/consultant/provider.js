// Respostas do texto livre do chat: sev-ai-api primeiro, base local do storeConfig se a API falhar.
//
// A página manda só o id do agente (consultant.api.tenant), a mensagem, o histórico e o id do modelo em foco
// (context_id). Prompt, catálogo e regras ficam no servidor (sev-ai-api/tenants/<tenant>.json).
// Contrato: reply({ message, history, contextId }) => Promise<{ reply, topic?, modelIds?, unanswered?, handoff?, source }>
// Os botões de 1 toque e a qualificação continuam locais (consultant/index.js).
import { AI_PROXY_URL } from '../../../../assets/js/config.js';

const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const THINKING_MS = 650;
const TIMEOUT_MS = 25000;   // teto do sev-ai-api: 22 s somando os modelos de reserva
const HISTORY_MESSAGES = 6; // = ChatService::MAX_HISTORY_TURNS (mensagens, sempre em pares)
const MAX_CARDS = 2;

/** Modelos citados no texto, na ordem em que aparecem. */
const mentionedModels = (models, text) => {
    const plain = normalize(text);
    return models
        .map((model) => ({ id: model.id, at: plain.indexOf(normalize(model.name)) }))
        .filter(({ at }) => at >= 0)
        .sort((a, b) => a.at - b.at)
        .slice(0, MAX_CARDS)
        .map(({ id }) => id);
};

/** Base local por palavra-chave: responde sem rede e cobre a API fora do ar. */
export const createMockProvider = ({ consultant, models }) => ({
    async reply({ message }) {
        await new Promise((resolve) => { setTimeout(resolve, THINKING_MS); });
        const text = normalize(message);
        const modelIds = mentionedModels(models, message);
        const best = consultant.knowledge
            .map((entry) => ({ entry, score: entry.keywords.filter((keyword) => text.includes(keyword)).length }))
            .sort((a, b) => b.score - a.score)[0];

        if (best.score > 0) return { reply: best.entry.answer, topic: best.entry.topic, modelIds, source: 'local' };
        if (modelIds.length) return { reply: 'Aqui está a ficha:', modelIds, source: 'local' };
        return { reply: consultant.fallback, unanswered: true, source: 'local' };
    }
});

export const createProvider = (config) => {
    const local = createMockProvider(config);
    const tenant = config.consultant.api?.tenant;
    const endpoint = tenant && /^https?:\/\//.test(AI_PROXY_URL)
        ? `${AI_PROXY_URL}/v1/chat/${encodeURIComponent(tenant)}`
        : null;
    let warmed = false;

    return {
        /** Acorda o Cloud Run uma vez (ao abrir o chat ou focar o campo). Só tenta de novo se falhar. */
        warm() {
            if (!endpoint || warmed) return;
            warmed = true;
            fetch(endpoint, { method: 'HEAD' })
                .then((response) => { if (!response.ok) warmed = false; })
                .catch(() => { warmed = false; });
        },

        async reply({ message, history, contextId }) {
            if (!endpoint) return local.reply({ message });
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message,
                        history: history.slice(-HISTORY_MESSAGES),
                        ...(contextId ? { context_id: contextId } : {})
                    }),
                    signal: controller.signal
                });
                const data = await response.json().catch(() => null);
                const reply = typeof data?.reply === 'string' ? data.reply.trim() : '';
                if (!response.ok || !reply) throw new Error(`HTTP ${response.status}`);
                return {
                    reply,
                    modelIds: mentionedModels(config.models, reply),
                    handoff: data.handoff?.suggested === true,
                    source: 'api'
                };
            } catch {
                // Erro HTTP, timeout, rede ou CORS: a conversa segue com a base local.
                return local.reply({ message });
            } finally {
                clearTimeout(timer);
            }
        }
    };
};
