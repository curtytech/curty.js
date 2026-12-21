(function (global) {
  const curty = global.curty;
  const { escapeHtml, rootAttributes } = curty;

  curty.component('painel', (props) => `
    <section ${rootAttributes(props, 'rounded-lg bg-blue-300 p-4 text-slate-950')}>
      <h3 class="mb-3 text-lg font-bold">${escapeHtml(props.titulo || 'Painel')}</h3>
      <div class="grid gap-3 md:grid-cols-2">${props.children}</div>
    </section>
  `);
})(window);
