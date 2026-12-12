// Gate simples de demonstrações: o texto digitado é mapeado para uma página em demos/.
// NÃO é autenticação — qualquer página aqui é pública por URL direta.
// Para adicionar: crie demos/<arquivo>.html e inclua { 'codigo': '<arquivo>.html' }.
const rotas = {};

const form = document.getElementById('loginForm');
const input = document.getElementById('proposalName');
const errorMessage = document.getElementById('errorMessage');

form.addEventListener('submit', (event) => {
    event.preventDefault();

    const destino = rotas[input.value.toLowerCase().trim()];

    if (destino) {
        errorMessage.hidden = true;
        window.location.href = destino;
        return;
    }

    errorMessage.hidden = false;
    input.classList.add('is-invalid');
    setTimeout(() => input.classList.remove('is-invalid'), 2500);
});
