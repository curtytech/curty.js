# Manual da curty.js

A `curty.js` é uma microbiblioteca para HTML/CDN. Ela oferece seleção e manipulação de elementos, estado reativo, bindings e chamadas assíncronas sem dependências.

## Carregamento

Carregue o arquivo antes do seu JavaScript:

```html
<script src="./curty.js"></script>

<script>
  const { $, state, bind, effect, onPageLoad, async: runAsync } = curty;
</script>
```

Depois do carregamento, a biblioteca fica disponível em `window.curty`.

---

## Seleção com `$`

```js
$('#titulo');
$('.card');
$('input');
```

O `$` aceita:

- seletores CSS, como `#id`, `.classe` e `button.primary`;
- um `Node`;
- uma `NodeList`;

Exemplo com elementos existentes:

```js
const titulo = $('#titulo');
```

O objeto retornado possui:

| Propriedade ou método | Descrição |
|---|---|
| `.els` | Lista dos elementos encontrados |
| `.first` | Primeiro elemento encontrado |
| `.text(valor)` | Lê ou define `textContent` |
| `.html(valor)` | Lê ou define `innerHTML` |
| `.addClass(...classes)` | Adiciona uma ou mais classes |
| `.removeClass(...classes)` | Remove uma ou mais classes |
| `.toggleClass(classe)` | Alterna uma classe |
| `.on(evento, handler)` | Adiciona um evento |
| `.attr(nome, valor)` | Lê ou define um atributo |
| `.show()` | Remove o `display: none` definido pelo método |
| `.hide()` | Define `display: none` |

Os métodos de manipulação podem ser encadeados:

```js
$('#mensagem')
  .removeClass('hidden', 'text-slate-400')
  .addClass('text-emerald-400')
  .text('Mensagem atualizada');
```

---

## Página carregada

Use `onPageLoad()` para aguardar o HTML ou todos os recursos da página.
O atributo `contentLoad` executa no evento `DOMContentLoaded`.
O atributo `Load` executa no evento `load`.

```js
const { onPageLoad } = curty;

onPageLoad(() => {
  $('#titulo').text('Aplicação pronta');
}, 'contentLoad');
```

```js
onPageLoad(() => {
  console.log('Página completamente carregada');
}, 'Load');
```

Também é possível registrar os dois eventos de uma vez:

```js
onPageLoad({
  contentLoad: () => {
    $('#titulo').text('HTML disponível');
  },
  Load: () => {
    console.log('Página e recursos totalmente carregados');
  }
});
```

Como o `script` normalmente fica após o HTML no exemplo, `DOMContentLoaded` pode ser omitido:

```js
const { $ } = curty;

$('#titulo').text('Aplicação pronta');
```

Se o evento já tiver ocorrido, `onPageLoad()` executa a função imediatamente.
Os nomes aceitos no segundo argumento são `contentLoad`, `Load` e `DOMContentLoaded`.

---

## Eventos

Use `.on(evento, handler)` para registrar eventos.

### Clique

```js
$('#btn-mais').on('click', () => {
  estado.contador++;
});
```

Clique em vários elementos:

```js
$('.botao-acao').on('click', (evento) => {
  const elemento = evento.currentTarget;
  console.log(elemento);
});
```

### Duplo clique

```js
$('#nome').on('dblclick', (evento) => {
  $('#nome').toggleClass('selecionado');
});
```

### Entrada de texto

```js
$('#busca').on('input', (evento) => {
  const termo = evento.currentTarget.value;
  $('#resultado').text(`Buscando por: ${termo}`);
});
```

### Mudança de valor

```js
$('#cidade').on('change', (evento) => {
  $('#cidade-selecionada').text(evento.currentTarget.value);
});
```

### Submissão de formulário

```js
$('#formulario').on('submit', (evento) => {
  evento.preventDefault();
  const form = evento.currentTarget;

  const dados = new FormData(form);
  console.log(dados.get('nome'), dados.get('email'));
});
```

### Teclado

```js
$('#campo').on('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    console.log('Enter pressionado');
  }
});
```

### Mouse

```js
$('#painel').on('mouseenter', () => {
  $('#painel').addClass('ring-2');
});

$('#painel').on('mouseleave', () => {
  $('#painel').removeClass('ring-2');
});

$('#painel').on('mousedown', () => {
  console.log('Botão do mouse pressionado');
});

$('#painel').on('mouseup', () => {
  console.log('Botão do mouse liberado');
});
```

### Scroll e redimensionamento

```js
window.addEventListener('scroll', () => {
  $('#indicador').text(`Posição: ${window.scrollY}px`);
});

window.addEventListener('resize', () => {
  $('#largura').text(`Largura: ${window.innerWidth}px`);
});
```

### Eventos comuns

| Evento | Uso |
|---|---|
| `click` | Clique |
| `dblclick` | Duplo clique |
| `submit` | Envio de formulário |
| `input` | Digitação em campo |
| `change` | Alteração confirmada |
| `keydown` | Tecla pressionada |
| `keyup` | Tecla liberada |
| `focus` | Elemento recebe foco |
| `blur` | Elemento perde foco |
| `mouseenter` | Mouse entra no elemento |
| `mouseleave` | Mouse sai do elemento |
| `mousedown` | Botão do mouse pressionado |
| `mouseup` | Botão do mouse liberado |

Qualquer evento nativo suportado pelo navegador pode ser usado como primeiro argumento de `.on()`.

---

## Texto e HTML

Ler texto:

```js
const texto = $('#titulo').text();
console.log(texto);
```

Alterar texto:

```js
$('#titulo').text('Novo título');
```

Ler HTML:

```js
const html = $('#conteudo').html();
```

Alterar HTML:

```js
$('#conteudo').html('<strong>Conteúdo atualizado</strong>');
```

Evite inserir dados não confiáveis com `.html()`, pois o valor é interpretado como HTML.

---

## Classes

```js
$('#card').addClass('ativo', 'sombra');
$('#card').removeClass('ativo');
$('#card').toggleClass('ativo');
```

### Alterar cor com Tailwind CSS

```js
const cores = [
  'bg-amber-500',
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-pink-500'
];

$('.trocar-cor').on('click', () => {
  const corAtual = cores.find(cor => document.body.classList.contains(cor));

  let novaCor;
  do {
    novaCor = cores[Math.floor(Math.random() * cores.length)];
  } while (novaCor === corAtual);

  $('body')
    .removeClass(...cores)
    .addClass(novaCor);
});
```

---

## Atributos

Ler atributo:

```js
const link = $('#link').attr('href');
```

Alterar atributo:

```js
$('#link').attr('href', 'https://example.com');
$('#imagem').attr('src', '/foto.jpg');
$('#imagem').attr('alt', 'Descrição da imagem');
$('#botao').attr('disabled', '');
```

---

## Mostrar e esconder

```js
$('#modal').show();
$('#modal').hide();

$('#modal').toggleClass('hidden');
```

---

## Estado reativo

Crie um estado com `state()`:

```js
const estado = state({
  contador: 0,
  nome: '',
  carregando: false,
  usuarios: []
});
```

Leia ou altere os valores normalmente:

```js
estado.contador++;
estado.nome = 'Maria';
estado.usuarios.push({ name: 'João' });
```

### Importante sobre arrays

O sistema atual detecta alterações feitas substituindo uma propriedade, mas não contém detecção profunda para métodos como `push()`, `pop()` ou `splice()`.

Após alterar um array, atribua o array novamente:

```js
estado.usuarios = [...estado.usuarios, novoUsuario];
estado.usuarios = estado.usuarios.filter(usuario => usuario.id !== id);
```

---

## Bind

`bind()` associa um elemento a uma função de renderização. Quando uma propriedade usada pela função é alterada, o elemento é atualizado.

```js
bind('#contador', () => estado.contador);
```

O valor retornado é convertido em HTML:

```js
bind('#titulo', () => `Olá, ${estado.nome}`);

bind('#lista', () => {
  if (!estado.usuarios.length) {
    return '<li>Sem usuários</li>';
  }

  return estado.usuarios
    .map(usuario => `<li>${usuario.name}</li>`)
    .join('');
});
```

### Templates no HTML

`bindTemplate()` renderiza o HTML existente com dados reativos. Use `{{ caminho }}` para interpolar valores, `data-curty-if` para condições e `data-curty-for` para repetir elementos:

```html
<ul id="lista">
  <li data-curty-if="estado.carregando">Carregando...</li>
  <li data-curty-if="!estado.carregando && !estado.usuarios.length">
    Sem usuários
  </li>
  <li data-curty-for="usuario of estado.usuarios">
    {{ usuario.name }} — {{ usuario.email }}
  </li>
</ul>
```

```js
curty.bindTemplate('#lista', { estado });
```

As expressões aceitam caminhos de propriedades, negação (`!`) e operadores booleanos (`&&`, `||`). O `foreach` aceita arrays com `of` ou `in`; dentro dele, `usuarioIndex` contém o índice, usando o nome da variável do exemplo. Os valores interpolados são tratados como texto, não como HTML.

Atualizações:

```js
estado.nome = 'Maria';
estado.usuarios = usuariosNovos;
```

Não use `.bind()` para propriedades que não são lidas dentro da função de renderização.

---

## Effect

`effect()` executa uma função e registra as propriedades reativas que ela lê:

```js
effect(() => {
  document.title = `Contador: ${estado.contador}`;
});

estado.contador++;
```

Toda vez que uma propriedade utilizada é alterada, o efeito é executado novamente.

---

## runAsync

O alias `runAsync` representa `curty.async`.

```js
const { async: runAsync } = curty;
```

Estrutura básica:

```js
runAsync(
  asyncFunction,
  {
    onStart,
    onSuccess,
    onError,
    onFinally
  }
);
```

### GET com Fetch

```js
runAsync(
  () => fetch('https://jsonplaceholder.typicode.com/users')
    .then(resposta => {
      if (!resposta.ok) {
        throw new Error(`Erro HTTP: ${resposta.status}`);
      }

      return resposta.json();
    }),
  {
    onStart: () => {
      estado.carregando = true;
    },
    onSuccess: dados => {
      estado.usuarios = dados;
    },
    onError: erro => {
      console.error(erro);
    },
    onFinally: () => {
      estado.carregando = false;
    }
  }
);
```

### POST com Fetch

```js
runAsync(
  () => fetch('/api/usuarios', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      nome: 'Maria',
      email: 'maria@example.com'
    })
  }).then(resposta => resposta.json()),
  {
    onSuccess: usuario => {
      estado.usuarios = [...estado.usuarios, usuario];
    },
    onError: erro => {
      console.error('Não foi possível cadastrar:', erro);
    }
  }
);
```

### Promise própria

```js
runAsync(
  () => new Promise(resolve => {
    setTimeout(() => resolve('Concluído'), 1000);
  }),
  {
    onStart: () => (estado.carregando = true),
    onSuccess: resultado => console.log(resultado),
    onFinally: () => (estado.carregando = false)
  }
);
```

### Resultado retornado

`runAsync()` também aceita diretamente uma URL. Nesse modo, a biblioteca usa `fetch`, verifica respostas HTTP de erro e interpreta JSON ou texto automaticamente:

```js
runAsync('/api/usuarios', {
  method: 'GET',
  headers: {
    Accept: 'application/json',
    Authorization: 'Bearer seu-token'
  },
  onSuccess: usuarios => {
    estado.usuarios = usuarios;
  },
  onError: erro => {
    console.error(erro);
  }
});
```

Parâmetros da requisição:

| Opção | Tipo/uso | Padrão |
|---|---|---|
| `method` | Verbo HTTP: `GET`, `POST`, `PUT`, `PATCH`, `DELETE` etc. | `GET` |
| `headers` | Cabeçalhos HTTP, como `Accept` e `Authorization` | Nenhum |
| `body` | Corpo HTTP, por exemplo `JSON.stringify(dados)` | Nenhum |
| `onStart` | Callback chamado antes da operação | Nenhum |
| `onSuccess(data)` | Callback chamado com o resultado | Nenhum |
| `onError(error)` | Callback chamado em falha de rede ou resposta HTTP não-OK | Nenhum |
| `onFinally` | Callback chamado ao terminar, em sucesso ou erro | Nenhum |

Para enviar JSON em um POST:

```js
runAsync('/api/usuarios', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  },
  body: JSON.stringify({
    nome: 'Maria',
    email: 'maria@example.com'
  }),
  onSuccess: usuario => {
    estado.usuarios = [...estado.usuarios, usuario];
  },
  onError: erro => {
    console.error('Não foi possível cadastrar:', erro);
  }
});
```

`body` não deve ser informado para os métodos `GET` ou `HEAD`. Respostas com `Content-Type` JSON são convertidas com `response.json()`; outros conteúdos são retornados como texto. Uma resposta HTTP 204 retorna `null`.

O formato anterior que recebe uma função continua disponível para tarefas personalizadas:

```js
const resposta = await runAsync(
  () => Promise.resolve({ id: 1 })
);

console.log(resposta.data);
console.log(resposta.error);
```

Com uma função própria, configure método e cabeçalhos diretamente no `fetch`:

```js
runAsync(
  () => fetch('/api/usuarios', {
    method: 'GET',
    headers: { Accept: 'application/json' }
  }).then(response => {
    if (!response.ok) {
      throw new Error(`Erro HTTP: ${response.status}`);
    }
    return response.json();
  })
);
```

Quando a operação é bem-sucedida:

```js
{ data: resultado, error: null }
```

Quando ocorre erro:

```js
{ data: null, error: erro }
```

---

## Exemplo completo

```html
<button id="buscar">Buscar usuários</button>
<p id="status">Aguardando</p>
<ul id="lista"></ul>

<script src="./curty.js"></script>
<script>
  const { $, state, bind, async: runAsync } = curty;

  const estado = state({
    carregando: false,
    usuarios: []
  });

  bind('#status', () => (
    estado.carregando ? 'Carregando...' : 'Pronto'
  ));

  bind('#lista', () => (
    estado.usuarios
      .map(usuario => `
        <li>
          ${usuario.name}
          — <span>${usuario.email}</span>
        </li>
      `)
      .join('')
  ));

  $('#buscar').on('click', () => {
    runAsync(
      () => fetch('https://jsonplaceholder.typicode.com/users')
        .then(resposta => resposta.json()),
      {
        onStart: () => (estado.carregando = true),
        onSuccess: usuarios => (estado.usuarios = usuarios),
        onError: erro => console.error(erro),
        onFinally: () => (estado.carregando = false)
      }
    );
  });
</script>
```

---

## Referência rápida

```js
// Carregamento da página
onPageLoad(handler, 'contentLoad');
onPageLoad(handler, 'Load');
onPageLoad({
  contentLoad: handler,
  Load: handler
});

// DOM
$('#id').text('Texto');
$('.classe').addClass('ativa');
$('.classe').removeClass('ativa');
$('.classe').toggleClass('ativa');
$('.classe').on('click', handler);
$('#link').attr('href', 'https://example.com');
$('#painel').show();
$('#painel').hide();

// Estado
const estado = state({ contador: 0 });
estado.contador++;

// Reatividade
bind('#contador', () => estado.contador);
effect(() => console.log(estado.contador));

// Assíncrono
runAsync(carregarDados, {
  onStart: () => {},
  onSuccess: dados => {},
  onError: erro => {},
  onFinally: () => {}
});
```

## Limitações atuais

- Não há detecção profunda de objetos.
- Métodos como `push`, `pop`, `splice` não atualizam bindings automaticamente.
- Não há delegação automática de eventos em elementos criados posteriormente.
- Não há método exclusivo para remover um event listener.
- Não há método para fazer requisições além do que é fornecido por `runAsync` ou `fetch`.
- Recomenda-se evitar `.html()` com conteúdo fornecido pelo usuário.
