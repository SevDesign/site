// Energia solar on-grid: regras puras (sem DOM). Premissas em config.solar, perfis em config.profiles e
// padrões de entrada em config.connections. Os mesmos números alimentam a página, o chat e o tenant da IA.
//
// Conta de luz de quem tem energia solar (Lei 14.300/2022, sistemas novos), num mês médio:
//   C consumo, G geração. Parte da geração é usada na hora (simultaneidade s do perfil): S = mín(s·G, C)
//   injetado I = G − S · puxado da rede D = C − S · compensado E = mín(I, D) · comprado N = D − E
//   energia = N·tarifa + E·fioB      ← a parte do Fio B que não se compensa (sobe até 2029)
//   conta   = máx(energia, taxa mínima·tarifa) + iluminação pública
// A taxa mínima do padrão de entrada é um piso (não se soma), e a iluminação pública nunca é compensada.

const DAYS = 30;
// O kit indicado cobre pelo menos 95% do consumo: evita pular para um kit bem maior por poucos kWh.
export const FIT = 0.95;
// O próximo tamanho só aparece na indicação quando a conta está perto do limite do indicado.
const GROWTH = 1.5;

export const profileOf = (profiles, id) => profiles.find((profile) => profile.id === id);
export const connectionOf = (connections, id) => connections.find((connection) => connection.id === id);

/** kWh que 1 kWp gera num mês médio: horas de sol pleno × 30 dias × rendimento do sistema. */
export const yieldPerKwp = (solar) => solar.sunHours * DAYS * solar.performanceRatio;
export const kitPower = (kit, solar) => (kit.panels * solar.panelW) / 1000;
export const kitGeneration = (kit, solar) => kitPower(kit, solar) * yieldPerKwp(solar);
export const kitArea = (kit, solar) => kit.panels * solar.panelAreaM2;

/** Geração de cada mês (jan a dez): a média sobe na seca e cai na quadra chuvosa. */
export const monthlyGeneration = (generation, solar) => {
    const mean = solar.monthlyProfile.reduce((sum, value) => sum + value, 0) / 12;
    return solar.monthlyProfile.map((factor) => (generation * factor) / mean);
};

export const consumptionFromBill = (bill, { tariff, solar }) => Math.max(0, bill - solar.publicLighting) / tariff;
export const billFromConsumption = (kwh, { tariff, solar }) => kwh * tariff + solar.publicLighting;

/** Parte do Fio B que não se compensa num ano civil (a tabela da lei vale até 2028; depois, premissa). */
export const gridFeeShare = (solar, year) => {
    const years = Object.keys(solar.gridFeeSchedule).map(Number).sort((a, b) => a - b);
    const known = years.filter((item) => item <= year);
    return solar.gridFeeSchedule[known.length ? known[known.length - 1] : years[0]];
};

/** Conta de um mês médio com o sistema ligado. */
export const monthBill = ({ consumption, generation, tariff, minimumKwh, simultaneity, fee, lighting }) => {
    const selfUse = Math.min(simultaneity * generation, consumption);
    const injected = generation - selfUse;
    const drawn = consumption - selfUse;
    const compensated = Math.min(injected, drawn);
    const bought = drawn - compensated;
    const energy = bought * tariff + compensated * fee;
    const floor = minimumKwh * tariff;
    const before = consumption * tariff + lighting;
    const after = Math.max(energy, floor) + lighting;
    return {
        before, after, savings: before - after,
        boughtCost: bought * tariff, feeCost: compensated * fee, floorTopUp: Math.max(0, floor - energy), lighting,
        coverage: consumption > 0 ? Math.min(1, generation / consumption) : 1
    };
};

/**
 * Simulação de um kit para um consumo: mês médio do 1º ano, retorno e 25 anos em valores de hoje
 * (tariffGrowth 0 = tarifa acompanhando a inflação). Desconta a perda anual das placas, a subida do Fio B
 * e uma troca de inversor.
 */
export const simulate = ({ kit, consumption, tariff, minimumKwh, simultaneity, price, solar, tariffGrowth = 0 }) => {
    const generation = kitGeneration(kit, solar);
    const year = (n) => {
        const growth = (1 + tariffGrowth) ** (n - 1);
        return monthBill({
            consumption,
            generation: generation * (1 - solar.degradation) ** (n - 1),
            tariff: tariff * growth,
            minimumKwh,
            simultaneity,
            fee: solar.gridFee * growth * gridFeeShare(solar, solar.startYear + n - 1),
            lighting: solar.publicLighting
        });
    };
    const month = year(1);
    const replacement = price * solar.inverterReplacement.share;
    let cumulative = 0;
    let total = 0;
    let payback = Infinity;
    for (let n = 1; n <= solar.lifetimeYears; n += 1) {
        const saved = year(n).savings * 12;
        const net = saved - (n === solar.inverterReplacement.year ? replacement : 0);
        if (payback === Infinity && net > 0 && cumulative + net >= price) payback = n - 1 + (price - cumulative) / net;
        cumulative += net;
        total += saved;
    }
    return { generation, month, firstYear: month.savings * 12, total, replacement, netSavings: cumulative, profit: cumulative - price, payback };
};

// Kits com bateria (híbridos) só entram por escolha: custam mais e não economizam mais.
const onGrid = (kits, profileId) => kits
    .filter((kit) => kit.profile === profileId && !kit.battery)
    .sort((a, b) => a.panels - b.panels);

/** Maior consumo (kWh/mês) que o kit atende. */
export const kitMaxConsumption = (kit, solar) => kitGeneration(kit, solar) / FIT;

/** Menor kit on-grid do perfil que cobre o consumo; se nenhum cobre, o maior. */
export const pickKit = (kits, { profileId, consumption, solar }) => {
    const options = onGrid(kits, profileId);
    return options.find((kit) => kitMaxConsumption(kit, solar) >= consumption) || options[options.length - 1];
};

/** Até 2 kits: o indicado e, se a conta está perto do limite dele, o próximo tamanho. */
export const recommend = (kits, query) => {
    const picked = pickKit(kits, query);
    const options = onGrid(kits, query.profileId);
    const next = options[options.indexOf(picked) + 1];
    return next && kitMaxConsumption(picked, query.solar) < query.consumption * GROWTH ? [picked, next] : [picked];
};

/** Faixa de consumo (kWh/mês) do kit: de onde o kit menor do perfil para até onde ele atende. */
export const kitConsumptionRange = (kit, { kits, solar }) => {
    const smaller = onGrid(kits, kit.profile).filter((other) => other.panels < kit.panels);
    const min = smaller.length ? kitMaxConsumption(smaller[smaller.length - 1], solar) : 0;
    return { min, max: kitMaxConsumption(kit, solar) };
};

export const roofOf = (roofs, id) => roofs.find((roof) => roof.id === id);

/**
 * Preço instalado: custo fixo (projeto, aprovação, mão de obra) + valor por Wp, ajustado pelo telhado
 * (estrutura de laje ou de solo custa mais). Uma régua só para a vitrine e para o simulador.
 */
export const systemPrice = (kwp, { pricing }, roof, extra = 0) =>
    Math.round(((pricing.fixed + kwp * 1000 * pricing.perWp) * (roof?.priceFactor ?? 1) + extra) / 10) * 10;

/** Preço do kit: telhado do próprio kit (ex.: solo na irrigação) ou o escolhido, mais a bateria, se houver. */
export const kitPrice = (kit, config, roof = roofOf(config.roofs, kit.roof || 'ceramica')) =>
    systemPrice(kitPower(kit, config.solar), config, roof, kit.extra || 0);

/** Placas para cobrir o consumo (pelo menos 95%), respeitando o menor sistema vendido. */
export const panelsFor = (consumption, solar) =>
    Math.max(solar.minPanels, Math.ceil((consumption * FIT) / ((solar.panelW / 1000) * yieldPerKwp(solar))));

/** Sistema sob medida para o consumo: o mesmo formato de um kit, sem nome de vitrine. */
export const customSystem = (consumption, profileId, solar) => ({
    id: null, name: null, profile: profileId, panels: panelsFor(consumption, solar), battery: null, extra: 0
});

/** Kit on-grid da vitrine mais parecido com um tamanho (mesmo perfil, número de placas mais próximo). */
export const closestKit = (kits, { profileId, panels }) => onGrid(kits, profileId)
    .reduce((best, kit) => (!best || Math.abs(kit.panels - panels) < Math.abs(best.panels - panels) ? kit : best), null);

export const matchesFilter = (kit, filterId) => filterId === 'todos' || kit.profile === filterId;

/** Premissas padrão de um perfil: tarifa da loja, taxa mínima do padrão de entrada e simultaneidade. */
export const profileDefaults = (config, profileId) => {
    const profile = profileOf(config.profiles, profileId);
    return {
        profile,
        tariff: config.solar.tariff,
        connection: connectionOf(config.connections, profile.connection),
        simultaneity: profile.simultaneity
    };
};

const round10 = (value) => Math.round(value / 10) * 10;

/**
 * Números de um kit com as premissas padrão (o card, a ficha, o chat e o tenant da IA mostram estes):
 * kit trabalhando no limite da faixa, pagamento à vista e telhado do próprio kit (cerâmica, se não disser).
 */
export const kitFacts = (kit, config) => {
    const { solar, models } = config;
    const { tariff, connection, simultaneity } = profileDefaults(config, kit.profile);
    const range = kitConsumptionRange(kit, { kits: models, solar });
    const price = kitPrice(kit, config);
    const result = simulate({ kit, consumption: range.max, tariff, minimumKwh: connection.minimumKwh, simultaneity, price, solar });
    return {
        kwp: kitPower(kit, solar),
        generation: result.generation,
        area: kitArea(kit, solar),
        consumption: { min: Math.round(range.min), max: Math.round(range.max) },
        range: {
            min: range.min > 0 ? round10(billFromConsumption(range.min, { tariff, solar })) : 0,
            max: round10(billFromConsumption(range.max, { tariff, solar }))
        },
        price,
        savings: result.month.savings,
        payback: result.payback,
        profit: result.profit
    };
};
