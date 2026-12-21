// Financiamento: regra comum a todos os segmentos.

/** Parcela fixa (tabela Price). */
export const installment = (principal, monthlyRate, months) => {
    if (principal <= 0) return 0;
    if (!monthlyRate) return principal / months;
    return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
};

/** Maior entrada aceita para um valor, arredondada para baixo no passo do slider. */
export const maxDown = (price, ratio, step) => Math.floor((price * ratio) / step) * step;
