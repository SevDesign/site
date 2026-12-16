const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const currencyCents = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const integer = new Intl.NumberFormat('pt-BR');

export const money = (value) => currency.format(value);
export const moneyCents = (value) => currencyCents.format(value);
export const number = (value) => integer.format(value);
