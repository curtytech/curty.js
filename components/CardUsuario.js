(function (global) {
  const curty = global.curty;
  const { escapeHtml, rootAttributes } = curty;
  const states = new Map();

  curty.component('card-usuario', (props) => {
    const key = props.id || props.userId || 'card-usuario-padrao';
    if (!states.has(key)) {
      states.set(key, curty.state({
        cardCarregando: false,
        cardErro: '',
        cardUsuario: null
      }));
    }

    const state = states.get(key);
    const status = state.cardCarregando
      ? 'Carregando usuário...'
      : state.cardErro
        ? `Erro: ${state.cardErro}`
        : state.cardUsuario
          ? 'Usuário carregado.'
          : 'Clique para buscar um usuário.';

    const userContent = state.cardUsuario
      ? `<p class="mt-3 font-semibold">${escapeHtml(state.cardUsuario.name)}</p>
         <p class="text-sm text-slate-600">${escapeHtml(state.cardUsuario.email)}</p>`
      : '';

    return `
      <article ${rootAttributes(props, 'rounded-lg bg-white p-4 text-slate-900 shadow', 'border: 1px solid #cbd5e1;')}>
        <h3 class="font-semibold">${escapeHtml(props.titulo || 'Card de usuário')}</h3>
        <p class="mt-2 text-sm text-slate-600">${escapeHtml(status)}</p>
        ${userContent}
        <button
          ${curty.bindEvent('click', () => {
            if (state.cardCarregando) return;
            curty.async(`https://jsonplaceholder.typicode.com/users/${encodeURIComponent(props.userId || 1)}`, {
              onStart: () => {
                state.cardCarregando = true;
                state.cardErro = '';
              },
              onSuccess: user => (state.cardUsuario = user),
              onError: error => (state.cardErro = error.message),
              onFinally: () => (state.cardCarregando = false)
            });
          })}
          class="mt-3 rounded bg-blue-300 px-3 py-2 hover:bg-blue-400 disabled:opacity-50"
          ${state.cardCarregando ? 'disabled' : ''}
        >${state.cardCarregando ? 'Buscando...' : 'Carregar usuário'}</button>
      </article>
    `;
  });
})(window);
