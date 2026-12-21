(function (global) {
  const curty = global.curty;
  const { escapeHtml, rootAttributes } = curty;
  const states = new Map();

  curty.component('contador', (props) => {
    const key = props.id || props.titulo || 'contador-padrao';
    if (!states.has(key)) {
      const initialValue = Number(props.valorInicial || 0);
      states.set(key, curty.state({
        contadorValor: Number.isFinite(initialValue) ? initialValue : 0
      }));
    }

    const state = states.get(key);
    return `
      <article ${rootAttributes(props, 'rounded-lg bg-white p-4 text-slate-900 shadow')}>
        <h3 class="font-semibold">${escapeHtml(props.titulo || 'Contador')}</h3>
        <p class="my-3 text-3xl font-bold text-blue-700">${state.contadorValor}</p>
        <div class="flex gap-2">
          <button ${curty.bindEvent('click', () => state.contadorValor--)}
            class="rounded bg-blue-300 px-3 py-2 hover:bg-blue-400">−</button>
          <button ${curty.bindEvent('click', () => state.contadorValor++)}
            class="rounded bg-blue-300 px-3 py-2 hover:bg-blue-400">+</button>
        </div>
      </article>
    `;
  });
})(window);
