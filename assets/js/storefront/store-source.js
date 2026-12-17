// Única porta de entrada dos dados da loja: a interface só recebe o objeto pronto e não sabe de onde ele veio.
// Hoje a fonte é um módulo JS (assets/js/stores/<loja>.js). Para um CMS ou planilha, passe a URL de um JSON
// com o mesmo formato. Atenção: o JSON não calcula nada; textos que o módulo monta (ex.: custo de recarga)
// e caminhos de imagem precisam vir prontos.

const REQUIRED = ['store', 'models', 'finance', 'energy', 'simulator', 'filters', 'testRide', 'hub', 'workshop', 'faq', 'consultant'];

/** @param {(() => Promise<{ default: object }>) | string} source import() do módulo da loja ou URL de um JSON. */
export const loadStoreConfig = async (source) => {
    let config;
    if (typeof source === 'string') {
        const response = await fetch(source, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`Dados da loja: HTTP ${response.status} em ${source}`);
        config = await response.json();
    } else {
        config = (await source()).default;
    }

    const missing = REQUIRED.filter((key) => !(key in config));
    if (missing.length || !Array.isArray(config.models) || !config.models.length) {
        throw new Error(`Dados da loja incompletos: ${missing.join(', ') || 'models vazio'}`);
    }
    return config;
};
