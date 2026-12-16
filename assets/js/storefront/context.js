// Contexto compartilhado pela página: config da loja, links e o que já se sabe do visitante.

export const createContext = (config) => {
    const modelsById = new Map(config.models.map((model) => [model.id, model]));

    // Alimentado pela ficha, pelo simulador e pelo chat; vira o resumo enviado ao vendedor.
    const lead = { modelId: null, distance: null, terrain: null, topics: new Set(), question: null };

    const waUrl = (text) => `https://wa.me/${config.store.whatsapp}?text=${encodeURIComponent(text)}`;

    const leadLines = () => [
        lead.modelId && `Modelo: ${modelsById.get(lead.modelId).name}`,
        lead.distance && `Trajeto por dia: ${lead.distance}`,
        lead.terrain && `Ladeira ou garupa: ${lead.terrain}`,
        lead.topics.size > 0 && `Já tirei dúvida sobre: ${[...lead.topics].join(', ')}`,
        lead.question && `Minha pergunta: ${lead.question}`
    ].filter(Boolean);

    const leadWaUrl = () => {
        const lines = leadLines();
        const intro = `Olá! Conversei com o consultor na página da ${config.store.name}.`;
        return waUrl(lines.length ? `${intro}\n\n${lines.join('\n')}` : `${intro} Quero falar com um vendedor.`);
    };

    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(config.store.address)}`;

    return { config, lead, waUrl, leadLines, leadWaUrl, mapsUrl, getModel: (id) => modelsById.get(id) };
};
