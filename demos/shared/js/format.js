const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const currencyCents = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const integer = new Intl.NumberFormat('pt-BR');

export const money = (value) => currency.format(value);
export const moneyCents = (value) => currencyCents.format(value);
export const number = (value) => integer.format(value);

/** Decimal fixo em pt-BR: decimal(4.88, 2) → "4,88". */
export const decimal = (value, digits = 1) => value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
