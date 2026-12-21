// Gráfico de colunas: geração estimada de cada mês, com o consumo médio como linha de referência.
// Uma série só (sem legenda): o título do bloco diz o que é. Cada coluna tem tooltip; a tabela
// "Ver em tabela" traz os mesmos números sem depender do mouse.
import { h } from '../dom.js';
import { number } from '../format.js';

const SVG = 'http://www.w3.org/2000/svg';
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const HEIGHT = 210;
const PAD = { top: 34, right: 8, bottom: 26, left: 40 };
const BAR_MAX = 22;
const RADIUS = 4;

const svg = (tag, attrs = {}, text = null) => {
    const node = document.createElementNS(SVG, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== null) node.textContent = text;
    return node;
};

/** Passo "redondo" para 3 a 5 divisões do eixo. */
const niceStep = (max) => {
    const raw = max / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    const n = raw / power;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * power;
};

/** Coluna com o topo arredondado e a base reta, apoiada na linha de base. */
const columnPath = (x, y, width, base) => {
    const r = Math.min(RADIUS, width / 2, base - y);
    return `M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + width - r}Q${x + width} ${y} ${x + width} ${y + r}V${base}Z`;
};

export const createGenerationChart = (root) => {
    const plot = h('div', { class: 'chart__plot' });
    const tip = h('div', { class: 'chart__tip', 'aria-hidden': 'true', hidden: true });
    const body = h('tbody');
    const data = h('details', { class: 'chart__data' },
        h('summary', {}, 'Ver em tabela'),
        h('table', {}, h('caption', { class: 'visually-hidden' }, 'Geração estimada por mês'),
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Mês'), h('th', { scope: 'col' }, 'Geração (kWh)'))), body));
    root.append(plot, tip, data);
    let current = null;

    const showTip = (index, x, y) => {
        tip.replaceChildren(h('strong', {}, `${number(Math.round(current.months[index]))} kWh`), h('span', {}, MONTHS_LONG[index]));
        tip.hidden = false;
        // Nas pontas, o tooltip fica dentro do gráfico em vez de vazar pela borda.
        const half = tip.offsetWidth / 2;
        tip.style.left = `${Math.min(Math.max(x, half), plot.clientWidth - half)}px`;
        tip.style.top = `${y}px`;
    };

    const draw = () => {
        const { months, consumption } = current;
        const width = Math.max(280, plot.clientWidth);
        const plotWidth = width - PAD.left - PAD.right;
        const base = HEIGHT - PAD.bottom;
        const step = niceStep(Math.max(...months, consumption) * 1.08);
        const top = Math.ceil((Math.max(...months, consumption) * 1.08) / step) * step;
        const y = (value) => base - (value / top) * (base - PAD.top);
        const slot = plotWidth / 12;
        const barWidth = Math.min(BAR_MAX, slot * 0.58);
        const short = slot < 26;
        const low = months.indexOf(Math.min(...months));
        const high = months.indexOf(Math.max(...months));

        const chart = svg('svg', {
            viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, role: 'img',
            'aria-label': `Geração estimada por mês, de ${number(Math.round(months[low]))} kWh em ${MONTHS_LONG[low]} a ${number(Math.round(months[high]))} kWh em ${MONTHS_LONG[high]}. Consumo médio de ${number(Math.round(consumption))} kWh.`
        });

        // Grade e eixo: linhas finas e contínuas, recessivas.
        for (let value = 0; value <= top; value += step) {
            chart.append(
                svg('line', { class: 'chart__grid', x1: PAD.left, x2: width - PAD.right, y1: y(value), y2: y(value) }),
                svg('text', { class: 'chart__tick', x: PAD.left - 8, y: y(value) + 4, 'text-anchor': 'end' }, number(value)));
        }

        const bars = svg('g', { class: 'chart__bars' });
        const hits = svg('g');
        months.forEach((value, index) => {
            const x = PAD.left + slot * index + (slot - barWidth) / 2;
            const bar = svg('path', { class: 'chart__bar', d: columnPath(x, y(value), barWidth, base) });
            bars.append(bar);
            chart.append(svg('text', { class: 'chart__tick', x: PAD.left + slot * (index + 0.5), y: HEIGHT - 8, 'text-anchor': 'middle' },
                short ? MONTHS[index].charAt(0).toUpperCase() : MONTHS[index]));
            // Área de toque: a fatia inteira do mês, não só a coluna pintada.
            const hit = svg('rect', { x: PAD.left + slot * index, y: PAD.top, width: slot, height: base - PAD.top, fill: 'transparent' });
            hit.addEventListener('pointerenter', () => { bar.classList.add('is-active'); showTip(index, x + barWidth / 2, y(value)); });
            hit.addEventListener('pointerleave', () => { bar.classList.remove('is-active'); tip.hidden = true; });
            hits.append(hit);
        });
        chart.append(bars);

        // Linha de referência: tracejada, na cor do texto secundário, de ponta a ponta. O nome e o número
        // ficam na faixa de cima, com o mesmo traço como chave: assim nunca colidem com as colunas.
        const ref = y(consumption);
        const label = `Seu consumo: ${number(Math.round(consumption))} kWh`;
        const keyEnd = width - PAD.right - label.length * 6.1 - 8;
        chart.append(
            svg('line', { class: 'chart__ref', x1: PAD.left, x2: width - PAD.right, y1: ref, y2: ref }),
            svg('line', { class: 'chart__ref', x1: keyEnd - 20, x2: keyEnd, y1: 12, y2: 12 }),
            svg('text', { class: 'chart__ref-label', x: width - PAD.right, y: 16, 'text-anchor': 'end' }, label),
            hits);
        plot.replaceChildren(chart);
    };

    new ResizeObserver(() => { if (current) draw(); }).observe(plot);

    return {
        update: (next) => {
            current = next;
            draw();
            body.replaceChildren(
                ...next.months.map((value, index) => h('tr', {}, h('th', { scope: 'row' }, MONTHS_LONG[index]), h('td', {}, number(Math.round(value))))),
                h('tr', { class: 'chart__data-ref' }, h('th', { scope: 'row' }, 'Consumo médio'), h('td', {}, number(Math.round(next.consumption)))));
        }
    };
};
