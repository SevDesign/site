// Energia solar: simulador "quanto custa e quanto rende". Dois modos sobre o mesmo cálculo:
// - Fácil: onde vai instalar e quanto vem na conta. Resposta em reais: investe, economiza, se paga, lucro.
// - Completo: consumo em kWh, tarifa, padrão de entrada, telhado, pagamento e reajuste; mostra também a
//   geração mês a mês, a conta depois do sistema item por item e as premissas.
// O sistema sai sob medida (placas para o consumo); a ficha pode fixar um kit até o visitante mudar a conta.
import { h, pills, waLink } from '../dom.js';
import { numberField, paintRange } from '../controls.js';
import { installment, maxDown } from '../finance.js';
import { decimal, money, moneyCents, number } from '../format.js';
import {
    billFromConsumption, closestKit, connectionOf, consumptionFromBill, customSystem, gridFeeShare, kitArea,
    kitConsumptionRange, kitPower, kitPrice, monthlyGeneration, profileOf, roofOf, simulate, yieldPerKwp
} from './domain.js';
import { compactMoney, paybackText } from './catalog.js';
import { createGenerationChart } from './chart.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const percent = (value) => `${number(Math.round(value * 100))}%`;

export const initCalculator = (root, ctx, { openModel }) => {
    const { config, lead } = ctx;
    const { finance, profiles, connections, roofs, simulator, solar, store } = config;
    const $ = (selector) => root.querySelector(selector);
    const calc = $('.calc');
    const defaults = (profileId) => profileOf(profiles, profileId).connection;

    const state = {
        mode: 'easy',
        profileId: simulator.profileId,
        source: 'bill',                  // o que o visitante digitou por último: valor da conta ou kWh
        bill: simulator.bill.initial,
        consumption: 0,
        tariff: solar.tariff,
        growth: simulator.growth.initial / 100,
        connectionId: defaults(simulator.profileId),
        roofId: simulator.roofId,
        payment: 'cash',
        down: 0,
        months: finance.defaultInstallments,
        pinnedId: null
    };
    state.consumption = consumptionFromBill(state.bill, { tariff: state.tariff, solar });

    const consumption = () => (state.source === 'bill' ? consumptionFromBill(state.bill, { tariff: state.tariff, solar }) : state.consumption);
    const bill = () => (state.source === 'bill' ? state.bill : billFromConsumption(state.consumption, { tariff: state.tariff, solar }));
    const profile = () => profileOf(profiles, state.profileId);
    const roof = () => roofOf(roofs, state.roofId);
    const system = () => (state.pinnedId ? ctx.getModel(state.pinnedId) : customSystem(consumption(), state.profileId, solar));

    // --- Controles ---
    const billInput = $('#calc-bill');
    const kwhRange = $('#calc-kwh');
    const kwhValue = $('#calc-kwh-value');
    const downInput = $('#calc-down');
    const send = waLink('#', 'Receber proposta no WhatsApp', 'btn btn--wa btn--block');
    const chart = createGenerationChart($('[data-chart]'));

    const segmented = (options, selected, label, onChange) =>
        pills(options, { selected, label, className: 'pills pills--segmented', onChange });

    const modeGroup = segmented([{ id: 'easy', label: 'Fácil' }, { id: 'full', label: 'Completo' }], state.mode, 'Modo do simulador', (mode) => {
        // Ao trocar de modo, o número que o visitante vê continua o mesmo: conta ↔ kWh.
        if (mode === 'full' && state.source === 'bill') Object.assign(state, { consumption: consumption(), source: 'kwh' });
        if (mode === 'easy' && state.source === 'kwh') Object.assign(state, { bill: Math.round(bill()), source: 'bill' });
        state.mode = mode;
        calc.dataset.mode = mode;
        render();
    });
    $('[data-modes]').append(modeGroup);

    const placeGroup = segmented(profiles.map(({ id, short }) => ({ id, label: short })), state.profileId, 'Onde vai instalar', (id) => {
        Object.assign(state, { profileId: id, connectionId: defaults(id), pinnedId: null });
        connectionGroup.select(state.connectionId);
        render(true);
    });
    $('[data-place]').append(placeGroup);

    Object.assign(billInput, { min: simulator.bill.min, max: simulator.bill.max, step: simulator.bill.step, value: state.bill });
    billInput.addEventListener('input', () => {
        Object.assign(state, { bill: Number(billInput.value), source: 'bill', pinnedId: null });
        render(true);
    });

    Object.assign(kwhRange, { min: simulator.consumption.min, max: simulator.consumption.max, step: simulator.consumption.step });
    Object.assign(kwhValue, { min: simulator.consumption.min, max: simulator.consumption.max, step: 1 });
    const setConsumption = (value) => {
        Object.assign(state, { consumption: clamp(value, simulator.consumption.min, simulator.consumption.max), source: 'kwh', pinnedId: null });
        render(true);
    };
    kwhRange.addEventListener('input', () => setConsumption(Number(kwhRange.value)));
    kwhValue.addEventListener('change', () => { if (kwhValue.value !== '') setConsumption(Number(kwhValue.value)); });

    $('[data-numbers]').append(
        numberField('calc-tariff', { ...simulator.tariff, initial: solar.tariff }, (value) => { state.tariff = value; render(true); }),
        numberField('calc-growth', simulator.growth, (value) => { state.growth = value / 100; render(true); }));

    const connectionGroup = segmented(connections.map(({ id, label }) => ({ id, label })), state.connectionId, 'Padrão de entrada', (id) => {
        state.connectionId = id;
        render(true);
    });
    $('[data-connections]').append(connectionGroup);

    $('[data-roofs]').append(pills(roofs.map(({ id, label }) => ({ id, label })), {
        selected: state.roofId, label: 'Tipo de telhado', className: 'pills pills--wrap',
        onChange: (id) => { state.roofId = id; lead.roof = roof().label; render(true); }
    }));

    $('[data-payment]').append(segmented([{ id: 'cash', label: 'À vista' }, { id: 'financed', label: 'Financiado' }], state.payment, 'Forma de pagamento', (id) => {
        state.payment = id;
        render(true);
    }));
    downInput.addEventListener('input', () => { state.down = Number(downInput.value); render(true); });
    $('[data-months]').append(pills(finance.installments.map((months) => ({ id: months, label: `${months}x` })), {
        selected: state.months, label: 'Número de parcelas', className: 'pills pills--fill',
        onChange: (months) => { state.months = months; render(true); }
    }));
    $('[data-finance-note]').textContent = finance.disclaimer;

    // --- Resultado ---
    const row = (label, value, className = '') => h('div', { class: className }, h('dt', {}, label), h('dd', {}, value));
    const stat = (label, value, unit = '') => h('div', {}, h('dt', {}, label), h('dd', {}, value, unit && h('small', {}, ` ${unit}`)));

    const billRow = (label, value, ratio, className) => h('div', { class: `bills__row ${className}` },
        h('div', { class: 'bills__head' }, h('span', {}, label), h('strong', {}, value)),
        h('div', { class: 'bills__track' }, h('div', { class: 'bills__bar', style: `--w: ${(clamp(ratio, 0, 1) * 100).toFixed(1)}%` })));

    const coverageText = (savings, parcel) => {
        const share = Math.floor((savings / parcel) * 100);
        return share >= 100 ? 'paga a parcela inteira' : `cobre ${share}% da parcela`;
    };

    const premises = (current) => {
        const schedule = Object.entries(solar.gridFeeSchedule)
            .filter(([year]) => Number(year) >= solar.startYear)
            .map(([year, share]) => `${percent(share)} em ${year}`);
        return [
            `Tarifa de ${moneyCents(state.tariff)}/kWh, com impostos.`,
            `Sol: ${decimal(solar.sunHours, 1)} h de sol pleno por dia, ${percent(solar.performanceRatio)} de rendimento: ${number(Math.round(yieldPerKwp(solar)))} kWh por kWp ao mês.`,
            `${percent(profile().simultaneity)} da geração é usada na hora (${profile().label.toLowerCase()}) e não passa pela rede.`,
            `Fio B de ${moneyCents(solar.gridFee)}/kWh sobre a energia compensada: ${schedule.join(', ')} e depois (Lei 14.300).`,
            `Taxa mínima de ${current.connection.minimumKwh} kWh (${current.connection.label.toLowerCase()}): a conta nunca fica abaixo dela.`,
            `Iluminação pública de ${money(solar.publicLighting)}/mês, fora da compensação.`,
            `Placas perdem ${decimal(solar.degradation * 100, 1)}% de geração por ano, e o inversor é trocado uma vez, no ${solar.inverterReplacement.year}º ano.`,
            state.growth ? `Tarifa subindo ${decimal(state.growth * 100, 1)}% ao ano acima da inflação.` : 'Valores de hoje: a tarifa acompanha a inflação.'
        ];
    };

    // `touched`: só o que o visitante mexeu entra no resumo do lead (o estado inicial não).
    function render(touched = false) {
        const kwh = consumption();
        const current = {
            kit: system(),
            connection: connectionOf(connections, state.connectionId)
        };
        const { kit } = current;
        const price = kitPrice(kit, config, roof());
        const kwp = kitPower(kit, solar);
        const result = simulate({
            kit, consumption: kwh, tariff: state.tariff, minimumKwh: current.connection.minimumKwh,
            simultaneity: profile().simultaneity, price, solar, tariffGrowth: state.growth
        });
        const { month } = result;
        const financed = state.mode === 'full' && state.payment === 'financed';

        // Financiamento: a entrada máxima depende do preço.
        const downMax = maxDown(price, finance.maxDownRatio, simulator.down.step);
        Object.assign(downInput, { min: 0, max: downMax, step: simulator.down.step });
        state.down = Math.min(state.down, downMax);
        downInput.value = state.down;
        const parcel = installment(price - (financed ? state.down : 0), finance.monthlyRate, state.months);
        const totalPaid = (financed ? state.down : 0) + parcel * state.months;
        const profit = financed ? result.netSavings - totalPaid : result.profit;

        // Entradas
        $('[data-bill]').textContent = money(bill());
        billInput.value = Math.round(bill());
        kwhRange.value = Math.round(kwh);
        if (document.activeElement !== kwhValue) kwhValue.value = Math.round(kwh);
        $('[data-down]').textContent = state.down ? money(state.down) : 'Sem entrada';
        $('[data-financing]').hidden = state.payment !== 'financed';

        // Resumo: gasto e retorno
        $('[data-invest]').replaceChildren(financed ? `${state.months}x de ${money(parcel)}` : money(price));
        $('[data-invest-sub]').textContent = financed
            ? `${state.down ? `Entrada de ${money(state.down)} · ` : ''}total de ${money(totalPaid)}`
            : (state.mode === 'easy' ? `ou ${state.months}x de ${money(parcel)}` : 'à vista, instalado');
        $('[data-save]').replaceChildren(money(month.savings), h('small', {}, '/mês'));
        $('[data-save-sub]').textContent = `${money(result.firstYear)} no primeiro ano`;

        const verdict = [];
        if (month.savings < 1) {
            verdict.push('Com esses valores, a energia solar não traz economia.');
        } else {
            if (financed) verdict.push('A economia ', h('strong', {}, coverageText(month.savings, parcel)), '. ');
            else verdict.push('Se paga em ', h('strong', {}, paybackText(result.payback)), '. ');
            verdict.push(profit > 0
                ? ['Em 25 anos, o lucro estimado é de ', h('strong', {}, compactMoney(profit)), '.']
                : 'Em 25 anos, a economia não cobre o investimento.');
            if (state.mode === 'easy') verdict.push(` Parcelado, a economia ${coverageText(month.savings, parcel)}.`);
        }
        $('[data-verdict]').replaceChildren(...verdict.flat());

        $('[data-bills]').replaceChildren(
            billRow('Sua conta hoje', money(month.before), 1, 'bills__row--before'),
            billRow('Com energia solar', `~${money(month.after)}`, month.after / month.before, 'bills__row--after'));

        // Sistema: sob medida ou o kit fixado pela ficha
        const similar = kit.id ? kit : closestKit(config.models, { profileId: state.profileId, panels: kit.panels });
        $('[data-system]').replaceChildren(
            h('div', {},
                h('p', { class: 'calc__system-label' }, kit.id ? 'Sistema escolhido' : 'Sistema indicado'),
                h('p', { class: 'calc__system-name' }, kit.id ? kit.name : `${kit.panels} placas de ${number(solar.panelW)} W`),
                h('p', { class: 'calc__system-meta' }, [
                    kit.id && `${kit.panels} placas`, `${decimal(kwp, 2)} kWp`, `~${number(Math.round(kitArea(kit, solar)))} m² de telhado`
                ].filter(Boolean).join(' · '))),
            kit.id
                ? h('button', { type: 'button', class: 'link-btn', onClick: () => { state.pinnedId = null; render(true); } }, 'Voltar ao indicado')
                : similar && h('button', { type: 'button', class: 'link-btn', onClick: () => openModel(similar.id) }, `Parecido com o ${similar.name}`));

        const alert = $('[data-cap]');
        alert.hidden = month.coverage >= 0.95;
        alert.textContent = `Este sistema cobre ${percent(month.coverage)} do seu consumo. O resto continua vindo da rede.`;

        // Completo: detalhes
        if (state.mode === 'full') {
            $('[data-stats]').replaceChildren(
                stat('Potência', decimal(kwp, 2), 'kWp'),
                stat('Placas', String(kit.panels), `de ${number(solar.panelW)} W`),
                stat('Área', `~${number(Math.round(kitArea(kit, solar)))}`, 'm²'),
                stat('Geração', number(Math.round(result.generation)), 'kWh/mês'),
                stat('Cobertura', percent(month.coverage), 'do consumo'));
            chart.update({ months: monthlyGeneration(result.generation, solar), consumption: kwh });
            $('[data-breakdown]').replaceChildren(...[
                row('Conta hoje', money(month.before)),
                month.boughtCost > 0.5 && row('Energia que ainda vem da rede', money(month.boughtCost)),
                row(`Fio B da energia compensada (${percent(gridFeeShare(solar, solar.startYear))} em ${solar.startYear})`, money(month.feeCost)),
                month.floorTopUp > 0.5 && row('Complemento até a taxa mínima', money(month.floorTopUp)),
                row('Iluminação pública', money(month.lighting)),
                row('Conta com energia solar', `~${money(month.after)}`, 'rows__total')
            ].filter(Boolean));
            $('[data-longterm]').replaceChildren(
                row('Economia no 1º ano', money(result.firstYear)),
                row('Economia em 25 anos', money(result.total)),
                row(`Troca do inversor (${solar.inverterReplacement.year}º ano)`, `−${money(result.replacement)}`),
                row(financed ? 'Total pago no financiamento' : 'Investimento à vista', `−${money(financed ? totalPaid : price)}`),
                row('Lucro estimado', money(profit), 'rows__total'));
            $('[data-premises]').replaceChildren(...premises(current).map((text) => h('li', {}, text)));
        }

        $('[data-note]').textContent = `${state.growth && state.mode === 'full' ? 'Estimativa com reajuste da tarifa.' : 'Estimativa em valores de hoje.'} A taxa mínima e a iluminação pública continuam na conta.`;

        send.href = ctx.waUrl([
            'Olá! Fiz uma simulação de energia solar na página:',
            '',
            `Imóvel: ${profile().place}`,
            `Conta de luz: ${money(bill())}/mês${state.mode === 'full' ? ` (${number(Math.round(kwh))} kWh)` : ''}`,
            state.mode === 'full' && `Padrão: ${current.connection.label} · Telhado: ${roof().label}`,
            `Sistema: ${kit.id ? `${kit.name}, ` : ''}${kit.panels} placas, ${decimal(kwp, 2)} kWp`,
            `Economia estimada: ${money(month.savings)}/mês`,
            financed
                ? `Pagamento: ${state.down ? `entrada de ${money(state.down)} + ` : ''}${state.months}x de ${money(parcel)} (estimativa)`
                : `Investimento: ${money(price)} à vista ou ${state.months}x de ${money(parcel)} (estimativa)`,
            `Retorno: ${paybackText(result.payback)}`,
            '',
            'Podem confirmar com uma visita técnica?'
        ].filter((line) => typeof line === 'string').join('\n'));

        if (touched) {
            Object.assign(lead, {
                modelId: similar?.id || null,
                system: `${kit.id ? `${kit.name}, ` : ''}${kit.panels} placas (${decimal(kwp, 2)} kWp)`,
                bill: `${money(bill())}/mês`,
                property: profile().place,
                savings: `~${money(month.savings)}/mês`
            });
        }
        paintRange(billInput);
        paintRange(kwhRange);
        paintRange(downInput);
    }

    $('[data-send]').append(send);
    render();

    /** Simular um kit escolhido na ficha: fixa o kit e, se o consumo está fora da faixa dele, usa o limite da faixa. */
    const selectKit = (id) => {
        const kit = ctx.getModel(id);
        Object.assign(state, { profileId: kit.profile, connectionId: defaults(kit.profile), pinnedId: id });
        placeGroup.select(kit.profile);
        connectionGroup.select(state.connectionId);
        const range = kitConsumptionRange(kit, { kits: config.models, solar });
        const kwh = consumption();
        if (kwh < range.min || kwh > range.max) {
            const target = Math.floor(range.max / 10) * 10;
            if (state.mode === 'full') Object.assign(state, { consumption: target, source: 'kwh' });
            else Object.assign(state, { bill: Math.floor(billFromConsumption(target, { tariff: state.tariff, solar }) / 10) * 10, source: 'bill' });
        }
        render(true);
    };

    return { selectKit };
};
