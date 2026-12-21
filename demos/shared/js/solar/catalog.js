// Energia solar: card do kit na vitrine e os textos que o card, a ficha, o simulador e o chat repetem.
import { h, icon } from '../dom.js';
import { decimal, money, number } from '../format.js';
import { kitFacts, profileOf } from './domain.js';

/** "Até R$ 340" ou "R$ 500 a R$ 650". `inline`: para o meio da frase ("até R$ 340", "de R$ 500 a R$ 650"). */
export const rangeText = ({ min, max }, { inline = false } = {}) => {
    if (min > 0) return `${inline ? 'de ' : ''}${money(min)} a ${money(max)}`;
    return `${inline ? 'até' : 'Até'} ${money(max)}`;
};

/** Primeira letra minúscula só quando é palavra ("Acima de R$ 900" → "acima de R$ 900"; "R$ 600" fica). */
export const inlineLabel = (text) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

/** "2 anos e 9 meses". Acima da vida útil das placas não vale prometer. */
export const paybackText = (years) => {
    if (!Number.isFinite(years) || years > 25) return 'mais de 25 anos';
    let whole = Math.floor(years);
    let months = Math.round((years - whole) * 12);
    if (months === 12) { whole += 1; months = 0; }
    const y = whole === 1 ? '1 ano' : `${whole} anos`;
    const m = months === 1 ? '1 mês' : `${months} meses`;
    if (whole === 0) return m;
    return months === 0 ? y : `${y} e ${m}`;
};

/** Valores grandes por extenso curto: "R$ 117 mil", "R$ 1,2 milhão". */
export const compactMoney = (value) => {
    if (value >= 1e6) return `R$ ${decimal(value / 1e6, 1)} ${value >= 2e6 ? 'milhões' : 'milhão'}`;
    if (value >= 1e4) return `R$ ${number(Math.round(value / 1000))} mil`;
    return money(value);
};

export const kitTag = (kit, config) => (kit.battery
    ? h('span', { class: 'tag tag--battery' }, 'Com bateria')
    : h('span', { class: 'tag' }, profileOf(config.profiles, kit.profile).label));

export const kitWaText = (kit) => `Olá! Vi o sistema ${kit.name} na página e quero uma proposta para o meu imóvel.`;

export const kitAlt = (kit) => `${kit.name}: ${kit.panels} placas solares`;

export const kitCard = (kit, ctx, openModel) => {
    const facts = kitFacts(kit, ctx.config);
    return h('article', { class: 'kit', role: 'listitem', dataset: { model: kit.id } },
        h('div', { class: 'kit__media' },
            h('img', { src: kit.image, alt: kitAlt(kit), width: 740, height: 490, loading: 'lazy', decoding: 'async' }),
            kitTag(kit, ctx.config)),
        h('div', { class: 'kit__body' },
            h('h3', { class: 'kit__name' }, kit.name),
            h('p', { class: 'kit__range' }, `Conta ${rangeText(facts.range, { inline: true })}`),
            h('p', { class: 'kit__saving' }, h('span', {}, 'Economia de até'), h('strong', {}, money(facts.savings), h('small', {}, '/mês'))),
            h('p', { class: 'kit__meta' }, `${kit.panels} placas · ${decimal(facts.kwp, 2)} kWp`)),
        h('div', { class: 'kit__actions' },
            h('button', { type: 'button', class: 'btn btn--soft', 'aria-label': `Ver detalhes do ${kit.name}`, onClick: () => openModel(kit.id) }, 'Ver detalhes'),
            h('a', {
                class: 'btn btn--wa btn--icon', href: ctx.waUrl(kitWaText(kit)), target: '_blank', rel: 'noopener noreferrer',
                'aria-label': `Pedir proposta do ${kit.name} no WhatsApp`
            }, icon('whatsapp'))));
};
