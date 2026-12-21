// Controles dos simuladores: preenchimento do slider e campo decimal em pt-BR.
import { h } from './dom.js';

// Preenchimento da trilha: valor calculado, entra só como custom property (consumida no SCSS).
export const paintRange = (input) => {
    const ratio = (input.value - input.min) / (input.max - input.min || 1);
    input.style.setProperty('--fill', `${ratio * 100}%`);
};

/** Campo decimal em pt-BR ("6,30" ou "6.30"). Fora da faixa, vale o último valor válido. */
export const numberField = (id, { label, initial, min, max, decimals }, onChange) => {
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
