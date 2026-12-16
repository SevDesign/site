// Helpers de DOM. Todo texto entra por textContent: nunca use innerHTML com dado dinâmico.

/** Cria um elemento. Props `on*` viram listeners; `dataset` e atributos comuns são aplicados direto. */
export const h = (tag, props = {}, ...children) => {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
        if (value === null || value === undefined || value === false) return;
        if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
        else if (key === 'dataset') Object.assign(el.dataset, value);
        else if (key === 'class') el.className = value;
        else el.setAttribute(key, value === true ? '' : value);
    });
    el.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
    return el;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Ícone do sprite inline da página (<symbol id="i-nome">). */
export const icon = (name) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#i-${name}`);
    svg.append(use);
    return svg;
};

/** Link de WhatsApp: sempre <a>, porque window.open pode ser bloqueado no WebView do Instagram. */
export const waLink = (href, label, className = 'btn btn--wa') =>
    h('a', { class: className, href, target: '_blank', rel: 'noopener noreferrer' }, icon('whatsapp'), h('span', {}, label));

/** Pílulas de escolha única. Retorna o grupo; onChange recebe o id. */
export const pills = (options, { selected, label, onChange, className = 'pills' }) => {
    const group = h('div', { class: className, role: 'group', 'aria-label': label });
    const select = (id) => {
        group.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.id === String(id))));
    };
    options.forEach((option) => {
        group.append(h('button', {
            type: 'button', class: 'pill', dataset: { id: option.id }, 'aria-pressed': String(option.id === selected),
            onClick: () => { select(option.id); onChange(option.id); }
        }, option.label, option.count !== undefined && h('span', { class: 'pill__count' }, String(option.count))));
    });
    group.select = select;
    return group;
};
