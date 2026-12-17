// Regras de negócio puras (sem DOM): CNH, parcelas, energia e recomendação.

// Contran 996/2023: acima de qualquer limite, o veículo deixa de ser autopropelido.
const SELF_PROPELLED_LIMITS = { powerW: 1000, speedKmh: 32, wheelbaseCm: 130, widthCm: 70 };
const RANGE_MARGIN = 1.25; // folga sobre o trajeto: autonomia real cai com peso, ladeira e idade da bateria

export const needsLicense = (model) =>
    Object.entries(SELF_PROPELLED_LIMITS).some(([key, limit]) => model[key] > limit);

export const matchesFilter = (model, filterId) => {
    if (filterId === 'todos') return true;
    if (filterId === 'sem-cnh') return !needsLicense(model);
    return model.uses.includes(filterId);
};

/** Parcela fixa (tabela Price). */
export const installment = (principal, monthlyRate, months) => {
    if (principal <= 0) return 0;
    if (!monthlyRate) return principal / months;
    return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
};

export const chargeCost = ({ battery }, { tariff, chargerEfficiency }) =>
    (battery.volts * battery.ah / 1000 / chargerEfficiency) * tariff;

/**
 * Economia ao trocar o gasto semanal atual pela recarga dos mesmos km.
 * `maxWeeklyKm`: o que a bike roda com 1 carga por dia. Acima disso, a economia não cresce
 * (`capped`): a página não promete economia em km que o modelo não entrega.
 */
export const savings = ({ weeklySpend, costPerKm, tariff, kwhPerKm, maxWeeklyKm = Infinity }) => {
    const spentKm = weeklySpend / costPerKm;
    const weeklyKm = Math.min(spentKm, maxWeeklyKm);
    const monthlySpend = (weeklyKm * costPerKm * 52) / 12;
    const monthlyCharge = (weeklyKm * kwhPerKm * tariff * 52) / 12;
    const monthly = Math.max(0, monthlySpend - monthlyCharge);
    return { monthly, yearly: monthly * 12, capped: spentKm > maxWeeklyKm };
};

/** Até 2 modelos que atendem ao trajeto: primeiro os sem CNH, depois o menor preço. */
export const recommend = (models, { km, hills, passenger }) => {
    const fits = (model) => model.rangeKm >= km * RANGE_MARGIN && (!hills || model.hills) && (!passenger || model.passenger);
    return models
        .filter(fits)
        .sort((a, b) => needsLicense(a) - needsLicense(b) || a.price - b.price)
        .slice(0, 2);
};
