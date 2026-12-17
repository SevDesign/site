// Simulador único: modelo, gasto semanal e entrada. O resto fica no modo avançado.
import { h, pills, waLink } from './dom.js';
import { installment, savings } from './domain.js';
import { money } from './format.js';

// Preenchimento da trilha: valor calculado, entra só como custom property (consumida no SCSS).
const paintRange = (input) => {
    const ratio = (input.value - input.min) / (input.max - input.min || 1);
    input.style.setProperty('--fill', `${ratio * 100}%`);
};

/** Campo decimal em pt-BR ("6,30" ou "6.30"). Fora da faixa, vale o último valor válido. */
const numberField = (id, { label, initial, min, max, decimals }, onChange) => {
    const format = (value) => value.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    let current = initial;
    const input = h('input', {
        type: 'text', id, inputmode: 'decimal', autocomplete: 'off', maxlength: 6, value: format(initial),
        onInput: () => {
            const value = Number(input.value.replace(',', '.'));
            if (!(value >= min && value <= max)) return;
            current = value;
            onChange(value);
        },
        onBlur: () => { input.value = format(current); }
    });
    return h('div', { class: 'field' }, h('label', { for: id }, label), input);
};

export const initSimulator = (root, ctx) => {
    const { energy, finance, models, simulator } = ctx.config;
    const { advanced } = simulator;
    const $ = (selector) => root.querySelector(selector);
    const state = {
        modelId: simulator.modelId,
        weekly: simulator.weekly.initial,
        down: simulator.down.initial,
        months: finance.defaultInstallments,
        transport: simulator.transports[0],
        ...Object.fromEntries(Object.entries(advanced).map(([key, field]) => [key, field.initial]))
    };

    const select = $('#sim-model');
    const weekly = $('#sim-weekly');
    const down = $('#sim-down');
    const send = waLink('#', 'Simular essa condição no WhatsApp', 'btn btn--wa btn--block');

    const coverageContent = (monthlySavings, monthlyInstallment) => {
        if (monthlySavings < 1) return ['Com esses valores, a recarga não gera economia.'];
        const intro = `Sua economia de ~${money(monthlySavings)}/mês `;
        const coverage = Math.floor((monthlySavings / monthlyInstallment) * 100);
        return coverage >= 100
            ? [intro, h('strong', {}, 'paga a parcela inteira'), '.']
            : [intro, h('strong', {}, `cobre ${coverage}% da parcela`), '.'];
    };

    const render = () => {
        const model = ctx.getModel(state.modelId);
        const result = savings({
            weeklySpend: state.weekly,
            costPerKm: state.transport.costPerKm ?? state.fuelPrice / state.kmPerLiter,
            tariff: state.tariff,
            kwhPerKm: energy.kwhPerKm,
            maxWeeklyKm: model.rangeKm * 7
        });
        const monthly = installment(model.price - state.down, finance.monthlyRate, state.months);

        $('[data-weekly]').textContent = money(state.weekly);
        $('[data-down]').textContent = state.down ? money(state.down) : 'Sem entrada';
        $('[data-installment-count]').textContent = `${state.months}x de`;
        $('[data-installment]').textContent = money(monthly);
        $('[data-coverage]').replaceChildren(...coverageContent(result.monthly, monthly));
        $('[data-year]').textContent = `Economia estimada em um ano: ${money(result.yearly)}`;
        $('[data-cap]').textContent = `Conta limitada a 1 carga/dia da ${model.name} (${model.rangeKm} km).`;
        $('[data-cap]').hidden = !result.capped;
        send.href = ctx.waUrl([
            'Olá! Fiz uma simulação na página:',
            '',
            `Modelo: ${model.name} (${money(model.price)} à vista)`,
            `Entrada: ${state.down ? money(state.down) : 'sem entrada'}`,
            `Parcelas: ${state.months}x de ${money(monthly)} (estimativa)`,
            `Gasto por semana hoje: ${money(state.weekly)} (${state.transport.label.toLowerCase()})`,
            '',
            'Consegue confirmar essa condição?'
        ].join('\n'));
        paintRange(weekly);
        paintRange(down);
    };

    const selectModel = (id) => {
        state.modelId = id;
        select.value = id;
        // A entrada máxima depende do preço do modelo.
        const max = Math.floor((ctx.getModel(id).price * finance.maxDownRatio) / simulator.down.step) * simulator.down.step;
        Object.assign(down, { min: 0, max, step: simulator.down.step });
        state.down = Math.min(state.down, max);
        down.value = state.down;
        render();
    };

    // --- Modo simples ---
    select.append(...models.map((model) => h('option', { value: model.id }, `${model.name} · ${money(model.price)}`)));
    select.addEventListener('change', () => { ctx.lead.modelId = select.value; selectModel(select.value); });
    const { min, max, step } = simulator.weekly;
    Object.assign(weekly, { min, max, step, value: state.weekly });
    weekly.addEventListener('input', () => { state.weekly = Number(weekly.value); render(); });
    down.addEventListener('input', () => { state.down = Number(down.value); render(); });
    $('[data-send]').append(send);

    // --- Modo avançado ---
    const fields = Object.entries(advanced).map(([key, field]) => ({
        field,
        el: numberField(`sim-${key}`, field, (value) => { state[key] = value; render(); })
    }));
    $('[data-numbers]').append(...fields.map(({ el }) => el));
    $('[data-transports]').append(pills(simulator.transports, {
        selected: state.transport.id, label: 'Gasto atual', className: 'pills pills--fill',
        onChange: (id) => {
            state.transport = simulator.transports.find((transport) => transport.id === id);
            // Consumo e preço da gasolina não entram na conta de quem usa app.
            fields.forEach(({ field, el }) => { el.hidden = Boolean(field.fuelOnly && state.transport.costPerKm); });
            render();
        }
    }));
    $('[data-months]').append(pills(
        finance.installments.map((months) => ({ id: months, label: `${months}x` })),
        { selected: state.months, label: 'Número de parcelas', className: 'pills pills--fill', onChange: (months) => { state.months = months; render(); } }
    ));
    $('[data-finance-note]').textContent = finance.disclaimer;

    selectModel(state.modelId);

    return { selectModel };
};
