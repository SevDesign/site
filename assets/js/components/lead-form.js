import { openWhatsApp } from './whatsapp.js';

// Formulário de orçamento (#mainForm) → mensagem formatada no WhatsApp.
export function initLeadForm(form = document.getElementById('mainForm')) {
    if (!form) return;

    // Pré-seleciona o chip quando o usuário clica num CTA com data-select-service
    document.querySelectorAll('[data-select-service]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const checkbox = form.querySelector(
                `input[name="necessidades"][value="${trigger.dataset.selectService}"]`
            );
            if (checkbox) checkbox.checked = true;
        });
    });

    // Remove destaque de erro ao digitar
    form.querySelectorAll('input[required]').forEach((input) => {
        input.addEventListener('input', () => input.classList.remove('input-error'));
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const required = [
            form.querySelector('input[name="nome"]'),
            form.querySelector('input[name="nicho"]')
        ];

        let hasError = false;
        required.forEach((field) => {
            if (!field.value.trim()) {
                field.classList.add('input-error');
                hasError = true;
            }
        });

        if (hasError) {
            form.querySelector('.input-error')?.focus();
            return;
        }

        const formData = new FormData(form);
        openWhatsApp(buildLeadMessage({
            nome: formData.get('nome')?.toString().trim() || '',
            nicho: formData.get('nicho')?.toString().trim() || '',
            instaSite: formData.get('instaSite')?.toString().trim() || '',
            necessidades: formData.getAll('necessidades')
        }));
    });
}

function buildLeadMessage(dados) {
    const interesse = dados.necessidades.length > 0
        ? dados.necessidades.join(', ')
        : 'Ainda estou avaliando a melhor solução';

    return [
        'Olá, equipe da SevMarket!',
        'Vim pelo site e gostaria de um orçamento para solução digital.',
        '',
        `*Nome:* ${dados.nome}`,
        `*Segmento:* ${dados.nicho}`,
        `*Instagram/Site:* ${dados.instaSite || 'Ainda não tenho'}`,
        `*Interesse:* ${interesse}`
    ].join('\n');
}
