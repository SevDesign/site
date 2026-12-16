// Responde texto livre do chat. Fase 1: simulado, busca por palavra-chave na base do storeConfig.
//
// Para plugar a IA real, troque só esta função por uma que chame o sev-ai-api, mantendo o contrato:
//   reply({ message, history }) => Promise<{ reply, topic?, modelIds?, unanswered? }>
// `history` já sai no formato da API: pares { role: 'user' | 'model', text }.
// Os botões de 1 clique e a qualificação continuam locais (consultant/index.js).

const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const THINKING_MS = 650;

export const createMockProvider = ({ consultant, models }) => ({
    async reply({ message }) {
        await new Promise((resolve) => { setTimeout(resolve, THINKING_MS); });
        const text = normalize(message);

        const mentioned = models.filter((model) => text.includes(normalize(model.name)));
        const best = consultant.knowledge
            .map((entry) => ({ entry, score: entry.keywords.filter((keyword) => text.includes(keyword)).length }))
            .sort((a, b) => b.score - a.score)[0];

        if (best.score > 0) return { reply: best.entry.answer, topic: best.entry.topic, modelIds: mentioned.slice(0, 2).map(({ id }) => id) };
        if (mentioned.length) return { reply: 'Aqui está a ficha:', modelIds: mentioned.slice(0, 2).map(({ id }) => id) };
        return { reply: consultant.fallback, unanswered: true };
    }
});
