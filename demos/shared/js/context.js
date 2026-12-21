// Contexto compartilhado pela página: config da loja, links e o que já se sabe do visitante.
// O segmento define os campos do lead e como eles viram linhas do resumo enviado ao WhatsApp.

/**
 * @param {object} config storeConfig
 * @param {{ lead?: object, leadLines?: (lead, ctx) => (string|false|null)[], contact?: string }} segment
 */
export const createContext = (config, { lead: fields = {}, leadLines: segmentLines = () => [], contact = 'um vendedor' } = {}) => {
    const modelsById = new Map(config.models.map((model) => [model.id, model]));

    // Alimentado pela ficha, pelo simulador e pelo chat. `modelId` é o item do catálogo em foco.
    const lead = { modelId: null, ...fields, topics: new Set(), question: null };

    // Sem número (demo antes do fechamento), o wa.me abre e o visitante escolhe o contato.
    const waUrl = (text) => `https://wa.me/${config.store.whatsapp || ''}?text=${encodeURIComponent(text)}`;

    const ctx = { config, lead, waUrl, getModel: (id) => modelsById.get(id) };

    ctx.leadLines = () => [
        ...segmentLines(lead, ctx),
        lead.topics.size > 0 && `Já tirei dúvida sobre: ${[...lead.topics].join(', ')}`,
        lead.question && `Minha pergunta: ${lead.question}`
    ].filter(Boolean);

    ctx.leadWaUrl = () => {
        const lines = ctx.leadLines();
        const intro = `Olá! Conversei com o atendente virtual na página da ${config.store.name}.`;
        return waUrl(lines.length ? `${intro}\n\n${lines.join('\n')}` : `${intro} Quero falar com ${contact}.`);
    };

    ctx.mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(config.store.address)}`;

    return ctx;
};
