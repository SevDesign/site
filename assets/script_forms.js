document.addEventListener('DOMContentLoaded', () => {
    const mainForm = document.getElementById('mainForm');
    if (!mainForm) return;

    // Pré-seleciona o chip quando o usuário clica no CTA de algum painel da vitrine
    document.querySelectorAll('[data-select-service]').forEach((trigger) => {
        trigger.addEventListener('click', () => {
            const serviceValue = trigger.dataset.selectService;
            const checkbox = mainForm.querySelector(
                `input[name="necessidades"][value="${serviceValue}"]`
            );
            if (checkbox) {
                checkbox.checked = true;
            }
        });
    });

    // Remove destaque de erro ao digitar
    mainForm.querySelectorAll('input[required]').forEach((input) => {
        input.addEventListener('input', () => input.classList.remove('input-error'));
    });

    mainForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const nomeInput = mainForm.querySelector('input[name="nome"]');
        const nichoInput = mainForm.querySelector('input[name="nicho"]');

        let hasError = false;
        [nomeInput, nichoInput].forEach((field) => {
            if (!field.value.trim()) {
                field.classList.add('input-error');
                hasError = true;
            }
        });

        if (hasError) {
            mainForm.querySelector('.input-error')?.focus();
            return;
        }

        const formData = new FormData(mainForm);
        const dados = {
            nome: formData.get('nome')?.toString().trim() || '',
            nicho: formData.get('nicho')?.toString().trim() || '',
            instaSite: formData.get('instaSite')?.toString().trim() || '',
            necessidades: formData.getAll('necessidades')
        };

        enviarMensagemProZap(dados);
    });
});

function enviarMensagemProZap(dados) {
    const interesse = dados.necessidades.length > 0
        ? dados.necessidades.join(', ')
        : 'Ainda estou avaliando a melhor solução';

    const mensagem = [
        'Olá, equipe da SevMarket!',
        'Vim pelo site e gostaria de um orçamento para solução digital.',
        '',
        `*Nome:* ${dados.nome}`,
        `*Segmento:* ${dados.nicho}`,
        `*Instagram/Site:* ${dados.instaSite || 'Ainda não tenho'}`,
        `*Interesse:* ${interesse}`
    ].join('\n');

    const numeroAgencia = '558894654939';
    const urlWhatsApp = `https://wa.me/${numeroAgencia}?text=${encodeURIComponent(mensagem)}`;

    window.open(urlWhatsApp, '_blank', 'noopener,noreferrer');
}