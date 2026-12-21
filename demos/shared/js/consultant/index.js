// Chat do consultor: botões de 1 clique, qualificação em 2 perguntas e transbordo para o WhatsApp.
import { h, icon } from '../dom.js';
import { needsLicense, recommend } from '../domain.js';
import { number } from '../format.js';
import { openOverlay } from '../overlay.js';
import { createProvider } from './provider.js';

const LOCAL_DELAY_MS = 450;
const HISTORY_MESSAGES = 6; // = ChatService::MAX_HISTORY_TURNS no sev-ai-api (mensagens, em pares)

export const initConsultant = (dialog, ctx, sheets) => {
    const { config, lead } = ctx;
    const { consultant } = config;
    const provider = createProvider(config);
    const log = dialog.querySelector('[data-log]');
    const options = dialog.querySelector('[data-options]');
    const form = dialog.querySelector('form');
    const input = form.querySelector('input');
    const summary = dialog.querySelector('[data-summary]');
    const handoff = dialog.querySelector('[data-handoff]');
    const history = [];
    let started = false;
    let busy = false;

    const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
    const scrollDown = () => { log.scrollTop = log.scrollHeight; };

    const updateHandoff = () => {
        const parts = [lead.modelId && ctx.getModel(lead.modelId).name, lead.distance && `${lead.distance} por dia`, lead.terrain, ...lead.topics].filter(Boolean);
        summary.hidden = parts.length === 0;
        summary.textContent = `Resumo: ${parts.join(' · ')}`;
        handoff.href = ctx.leadWaUrl();
    };

    const modelCard = (id) => {
        const model = ctx.getModel(id);
        return h('button', { type: 'button', class: 'chat-model', onClick: () => sheets.openModel(id) },
            h('img', { src: model.image, alt: '', width: 740, height: 490 }),
            h('span', {},
                h('strong', {}, model.name),
                h('small', {}, `${number(model.powerW)} W · ${model.rangeKm} km · ${needsLicense(model) ? 'exige CNH A/ACC' : 'sem CNH'}`),
                h('em', {}, 'Ver ficha')));
    };

    const add = (role, text, extra = []) => {
        log.append(h('div', { class: `msg msg--${role}` }, h('p', {}, text), ...extra));
        scrollDown();
    };

    const setOptions = (items, compact = false) => {
        // Depois da primeira resposta, o menu vira uma linha rolável para sobrar espaço à conversa.
        options.classList.toggle('chat__options--row', compact);
        options.replaceChildren(...items.map((item) => h('button', {
            type: 'button', class: 'chat-option', onClick: () => { if (!busy) item.run(); }
        }, item.label)));
        scrollDown();
    };

    /** Um turno: mostra a fala do visitante, "digitando" e a resposta produzida por `answer`. */
    const turn = async (userText, answer) => {
        if (busy) return;
        busy = true;
        setOptions([]);
        add('user', userText);
        const typing = h('div', { class: 'msg msg--bot msg--typing', 'aria-label': 'Digitando' }, h('i'), h('i'), h('i'));
        log.append(typing);
        scrollDown();
        const result = await answer();
        typing.remove();
        add('bot', result.reply, (result.modelIds || []).map(modelCard));
        // Botões locais entram no histórico com os modelos que viraram card: a IA entende "ela sobe ladeira?".
        const cards = (result.modelIds || []).map((id) => ctx.getModel(id).name).filter((name) => !result.reply.includes(name));
        history.push({ role: 'user', text: userText }, { role: 'model', text: cards.length ? `${result.reply} ${cards.join(' e ')}.` : result.reply });
        history.splice(0, Math.max(0, history.length - HISTORY_MESSAGES));
        updateHandoff();
        busy = false;
        if (result.options) setOptions(result.options);
        else setOptions(menu(), true);
    };

    const local = (result) => async () => { await wait(LOCAL_DELAY_MS); return result(); };

    const answerTopic = (label, topic) => turn(label, local(() => {
        const entry = consultant.knowledge.find((item) => item.topic === topic);
        lead.topics.add(entry.label);
        return { reply: entry.answer };
    }));

    const askTerrain = (distance) => turn(distance.label, local(() => {
        lead.distance = distance.label;
        return {
            reply: consultant.match.terrain.question,
            options: consultant.match.terrain.options.map((terrain) => ({ label: terrain.label, run: () => finishMatch(distance, terrain) }))
        };
    }));

    const finishMatch = (distance, terrain) => turn(terrain.label, local(() => {
        lead.terrain = terrain.label;
        const found = recommend(config.models, { km: distance.km, hills: terrain.hills, passenger: terrain.passenger });
        if (!found.length) return { reply: 'Nenhum modelo da vitrine cobre isso com folga. O vendedor pode ver outra opção com você.' };
        lead.modelId = found[0].id;
        const intro = found.length > 1 ? 'Estas duas atendem com folga de bateria:' : 'Esta atende com folga de bateria:';
        const warning = found.every(needsLicense) ? ' Para essa distância, o modelo já exige ACC ou CNH A.' : '';
        return { reply: intro.replace(':', warning ? '.' : ':') + warning, modelIds: found.map(({ id }) => id) };
    }));

    const startMatch = (label) => turn(label, local(() => ({
        reply: consultant.match.distance.question,
        options: consultant.match.distance.options.map((distance) => ({ label: distance.label, run: () => askTerrain(distance) }))
    })));

    const run = (quick) => {
        if (quick.flow === 'match') return startMatch(quick.label);
        if (quick.flow === 'test-ride') return sheets.openTestRide();
        return answerTopic(quick.label, quick.topic);
    };

    function menu() {
        return consultant.quickReplies.map((quick) => ({ label: quick.label, run: () => run(quick) }));
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message || busy) return;
        input.value = '';
        turn(message, async () => {
            const result = await provider.reply({ message, history: [...history], contextId: lead.modelId });
            const entry = consultant.knowledge.find((item) => item.topic === result.topic);
            if (entry) lead.topics.add(entry.label);
            // Pedido que só o vendedor resolve (ou sem resposta): a pergunta vai no resumo do WhatsApp.
            if (result.unanswered || result.handoff) lead.question = message;
            if (result.modelIds?.length) [lead.modelId] = result.modelIds;
            return result;
        });
    });

    // Teclado virtual: o iOS não reduz dvh, então a altura real vem do visualViewport.
    const viewport = window.visualViewport;
    if (viewport) {
        const sync = () => {
            dialog.style.setProperty('--vvh', `${viewport.height}px`);
            dialog.style.setProperty('--vvt', `${viewport.offsetTop}px`);
            scrollDown();
        };
        viewport.addEventListener('resize', sync);
        viewport.addEventListener('scroll', sync);
        sync();
    }

    input.addEventListener('focus', provider.warm);

    return {
        open: () => {
            provider.warm();
            if (!started) {
                started = true;
                add('bot', consultant.greeting);
                setOptions(menu());
            }
            updateHandoff();
            openOverlay(dialog);
            scrollDown();
        }
    };
};
