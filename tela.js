/* Painel único - desenvolvido por Adilton Andre. (c) 2026 Todos os direitos reservados.
   Cada app continua com o seu servidor e a sua lista de clientes. Aqui só se juntam as telas:
   se um app sair do ar, os outros continuam funcionando. */
(function () {
'use strict';
var APPS = window.PAINEL.APPS, D = null, aba = 'clientes', filtro = '', soApp = '', texto = '', tela = $('#app');

function app(id) { return APPS.find(function (a) { return a.id === id; }); }
function noAr() { return APPS.filter(function (a) { return D.apps[a.id].ok; }); }
function chamar(a, acao, dados) {
  return servidor(a, acao, dados).catch(function (e) { if (e.codigo === 'LOGIN') porta(e.message); throw e; });
}
function falhou(e) { if (e.codigo !== 'LOGIN') avisar(e.message, true); }

/* A chave junta o app e o cliente: apps diferentes podem ter clientes com a mesma pessoa. */
function cli(k) { return D.clientes.find(function (c) { return c.k === k; }); }
function marcar(a, c) { c.app = a.id; c.k = a.id + ':' + c.id; return c; }
function info(c) { return D.apps[c.app]; }
function quer(c) { return c.status !== 'pendente' && /^(Interesse:|Quer assinar)/.test(c.obs); }
function plano(c, id) { return (info(c).planos.find(function (p) { return p.id === id; }) || { nome: '' }).nome; }
function dias(c) { return Math.round((Date.parse(c.validade + 'T12:00:00Z') - Date.parse(info(c).hoje + 'T12:00:00Z')) / 864e5); }
function fase(c) {
  if (c.status === 'pendente' || quer(c)) return 'pedido';
  if (c.status === 'convite') return 'convite';
  if (c.status === 'bloqueado') return 'suspenso';
  if (c.plano === 'teste' && dias(c) >= 0) return 'teste';
  if (!c.validade || dias(c) > 7) return 'ativo';
  return dias(c) < 0 ? 'vencido' : 'vencendo';
}
var FASES = { pedido: ['Pedidos', '#b8860b'], vencendo: ['Vencendo', '#c2410c'], vencido: ['Vencidos', '#be2456'], teste: ['Em teste', '#0e7490'], ativo: ['Ativos', '#0f7b5f'], convite: ['Convites', '#2456d6'], suspenso: ['Suspensos', '#5b6472'] };
var ORDEM = Object.keys(FASES);
function frase(c) {
  var f = fase(c), n = c.validade ? dias(c) : 0;
  return { pedido: quer(c) ? 'Quer assinar ou renovar' : 'Aguardando sua liberação', teste: n === 0 ? 'Teste termina hoje' : 'Teste: ' + (n === 1 ? 'falta 1 dia' : 'faltam ' + n + ' dias'), convite: 'Código ainda não usado', suspenso: 'Suspenso por você', vencido: 'Venceu em ' + dataBr(c.validade), vencendo: n === 0 ? 'Vence hoje' : 'Vence em ' + plural(n, 'dia', 'dias'), ativo: c.validade ? 'Até ' + dataBr(c.validade) : 'Sem vencimento' }[f];
}
function mensagem(c) {
  var a = app(c.app), n = a.nome, oi = 'Olá, ' + c.nome.split(' ')[0] + '! ', preco = c.valor ? ' (' + dinheiro(c.valor) + ')' : '';
  return {
    pedido: oi + (quer(c) ? 'Vi que você quer continuar com o ' + n + '. Vamos combinar o pagamento?' : 'Recebi seu pedido para usar o ' + n + '. Podemos combinar o plano?'),
    convite: oi + 'Seu acesso ao ' + n + ' está pronto.\n\n1. Abra: ' + a.link + '\n2. Toque em Entrar com Google.\n3. Escolha "Tenho um código de ativação" e digite: ' + c.codigo,
    suspenso: oi + 'Sua assinatura do ' + n + ' está suspensa. ' + a.dados + ' Vamos resolver?',
    vencido: oi + (c.plano === 'teste' ? 'Seu teste do ' + n + ' terminou. Gostou? Vamos assinar' + preco + '?' : 'Sua assinatura do ' + n + ' venceu em ' + dataBr(c.validade) + '. Você continua vendo tudo; para ' + a.renovar + ', é só renovar' + preco + '.'),
    vencendo: oi + 'Sua assinatura do ' + n + ' vence em ' + dataBr(c.validade) + '. Quer renovar' + preco + '?',
    teste: oi + 'Está gostando do teste do ' + n + '? Se precisar de ajuda, me chame.', ativo: oi + 'Tudo certo com o seu ' + n + '?'
  }[fase(c)];
}

/* ---------- telas ---------- */
function etiqueta(a) { return '<b class="selo" style="--c:' + a.cor + '">' + esc(a.nome) + '</b>'; }
function doApp(l) { return l.filter(function (x) { return !soApp || x.app === soApp; }); }
function desenhar() {
  var pedidos = D.clientes.filter(function (c) { return fase(c) === 'pedido'; }).length, ativos = D.clientes.filter(function (c) { return ['ativo', 'vencendo'].indexOf(fase(c)) >= 0; }).length;
  tela.innerHTML = '<header class="topo"><div class="larg"><div class="etiqueta"><h1>Painel</h1><span>' + plural(ativos, 'cliente ativo', 'clientes ativos') + '</span></div>' +
    (aba === 'clientes' ? '<label class="busca">' + ic('busca') + '<input id="busca" type="search" placeholder="Buscar cliente…" aria-label="Buscar cliente" value="' + esc(texto) + '"></label>' : '') + '</div></header><main class="larg" id="corpo"></main><nav class="nav">' +
    [['clientes', 'familia', 'Clientes'], ['receita', 'dinheiro', 'Pagamentos'], ['+'], ['apps', 'celular', 'Apps'], ['ajustes', 'ajustes', 'Ajustes']].map(function (a) {
      return a[0] === '+' ? '<button class="mais" data-a="convite"><span>' + ic('mais') + '</span>Novo cliente</button>' :
        '<button data-a="aba" data-id="' + a[0] + '"' + (aba === a[0] ? ' aria-current="page"' : '') + '>' + ic(a[1]) + a[2] + (a[0] === 'clientes' && pedidos ? '<em>' + pedidos + '</em>' : '') + '</button>';
    }).join('') + '</nav>';
  var b = $('#busca');
  if (b) b.oninput = function () { texto = b.value; corpo(); };
  corpo();
}
function corpo() {
  $('#corpo').innerHTML = (aba === 'apps' ? '' : htmlFora()) + { clientes: htmlClientes, receita: htmlReceita, apps: htmlApps, ajustes: htmlAjustes }[aba]();
  if (aba === 'ajustes') aoEnviar($('#corpo form'), 'Salvando…', salvarAjustes);
}
function htmlFora() {
  return APPS.filter(function (a) { return !D.apps[a.id].ok; }).map(function (a) {
    return '<p class="erro" role="alert" style="margin-bottom:12px"><b>' + esc(a.nome) + ':</b> ' + esc(D.apps[a.id].erro) + ' Os outros apps continuam normais.</p>';
  }).join('');
}
function filaApps() {
  return '<div class="fila"><button class="chip" data-a="soApp" data-id="" aria-pressed="' + !soApp + '">Todos os apps</button>' + APPS.map(function (a) {
    return '<button class="chip" data-a="soApp" data-id="' + a.id + '" aria-pressed="' + (soApp === a.id) + '" style="--c:' + a.cor + '"><i></i>' + esc(a.nome) + '</button>';
  }).join('') + '</div>';
}
function htmlClientes() {
  if (!D.clientes.length) return '<div class="vazio"><h2>Nenhum cliente ainda</h2><p>Crie um cliente para gerar o código de ativação. Quem entrar em um dos seus apps também aparece aqui.</p><button class="bt p" data-a="convite">' + ic('mais') + 'Novo cliente</button></div>';
  var t = texto.toLowerCase(), base = doApp(D.clientes), l = base.filter(function (c) { return (!filtro || fase(c) === filtro) && (c.nome + ' ' + c.whatsapp + ' ' + c.email).toLowerCase().indexOf(t) >= 0; })
    .sort(function (a, b) { return ORDEM.indexOf(fase(a)) - ORDEM.indexOf(fase(b)) || (a.validade || '9').localeCompare(b.validade || '9') || a.nome.localeCompare(b.nome, 'pt-BR'); });
  return filaApps() + '<div style="height:8px"></div><div class="fila"><button class="chip" data-a="filtro" data-id="" aria-pressed="' + !filtro + '">Todos ' + base.length + '</button>' + ORDEM.map(function (f) {
    var n = base.filter(function (c) { return fase(c) === f; }).length;
    return n ? '<button class="chip" data-a="filtro" data-id="' + f + '" aria-pressed="' + (filtro === f) + '" style="--c:' + FASES[f][1] + '"><i></i>' + FASES[f][0] + ' ' + n + '</button>' : '';
  }).join('') + '</div><div style="height:14px"></div>' + (l.length ? '<section class="bloco">' + l.map(function (c) {
    return item('cliente', c.k, '<span class="bola" style="--c:' + FASES[fase(c)][1] + '">' + esc(c.nome.charAt(0).toUpperCase()) + '</span>', c.nome, frase(c), etiqueta(app(c.app)));
  }).join('') + '</section>' : '<div class="vazio"><h2>Nada encontrado</h2></div>');
}
function htmlReceita() {
  var mes = hoje().slice(0, 7), ano = mes.slice(0, 4), l = doApp(D.pagamentos);
  function soma(lista, ini) { return lista.reduce(function (s, p) { return p.data.indexOf(ini) === 0 ? s + p.valor : s; }, 0); }
  return filaApps() + '<div style="height:14px"></div><dl style="margin-bottom:18px"><div><dt>Recebido neste mês</dt><dd><b>' + dinheiro(soma(l, mes)) + '</b></dd></div><div><dt>Recebido em ' + ano + '</dt><dd><b>' + dinheiro(soma(l, ano)) + '</b></dd></div>' +
    (soApp ? '' : noAr().map(function (a) { return '<div><dt>' + esc(a.nome) + ' em ' + ano + '</dt><dd>' + dinheiro(soma(D.pagamentos.filter(function (p) { return p.app === a.id; }), ano)) + '</dd></div>'; }).join('')) + '</dl>' +
    (l.length ? '<section class="bloco">' + l.slice(0, 200).map(function (p) { return '<div class="item"><span class="txt">' + esc(p.cliente) + '<small>' + esc(app(p.app).nome) + ' · ' + dataBr(p.data) + ' · ' + esc(p.plano) + (p.validade ? ' · até ' + dataBr(p.validade) : '') + '</small></span><b>' + dinheiro(p.valor) + '</b></div>'; }).join('') + '</section>' :
      '<div class="vazio"><h2>Nenhum pagamento</h2><p>Abra um cliente e toque em Registrar pagamento. A validade é renovada na hora.</p></div>');
}
function htmlApps() {
  return '<div class="pilha">' + APPS.map(function (a) {
    var i = D.apps[a.id], l = D.clientes.filter(function (c) { return c.app === a.id; });
    return '<section class="cartao appc" style="--c:' + a.cor + '"><h2>' + esc(a.nome) + '</h2><p class="sub">' + (i.ok ? 'No ar · ' + plural(l.length, 'cadastro', 'cadastros') : esc(i.erro)) + '</p>' +
      '<a class="bt" target="_blank" rel="noopener" href="' + esc(a.link) + '">Abrir o app</a><button class="bt" data-a="copiarLink" data-id="' + a.id + '">Copiar link para o cliente</button>' +
      (a.google ? '<a class="bt" target="_blank" rel="noopener" href="https://console.cloud.google.com/auth/overview?project=' + esc(a.google) + '">Login no Google Cloud</a>' : '') +
      (a.atalho ? '<a class="bt" target="_blank" rel="noopener" href="' + esc(a.atalho[1]) + '">' + esc(a.atalho[0]) + '</a>' : '') + '</section>';
  }).join('') + '<button class="bt t" data-a="atualizar">' + ic('girar') + 'Atualizar tudo</button></div>';
}
function htmlAjustes() {
  var l = noAr(), z = l.length ? D.apps[l[0].id].ajustes.whatsapp : '';
  return '<form>' + campo('Seu WhatsApp de suporte', 'name="whatsapp" type="tel" inputmode="tel" value="' + esc(z) + '"', 'Vale para todos os apps. Aparece no botão Falar com o desenvolvedor.') +
    '<h2 class="sub" style="margin:16px 0 6px">Teste grátis de 15 dias</h2>' + l.map(function (a) { return '<label class="marcar"><input type="checkbox" name="t_' + a.id + '"' + (D.apps[a.id].ajustes.teste ? ' checked' : '') + '> Oferecer no ' + esc(a.nome) + '</label>'; }).join('') +
    '<p class="erro" role="alert"></p><button class="bt p t" type="submit">Salvar ajustes</button></form><div class="pilha" style="margin-top:14px">' + Instalar.botao() + '<button class="bt t" data-a="sair">' + ic('sair') + 'Sair do painel</button></div><p class="sub" style="margin-top:18px;text-align:center">Desenvolvido por Adilton Andre</p>';
}
async function salvarAjustes(c) {
  var l = noAr(), r = await Promise.allSettled(l.map(function (a) { return chamar(a, 'salvarAjustes', { whatsapp: c.whatsapp.value, teste: c['t_' + a.id].checked, link: a.link }); })), erros = [];
  r.forEach(function (x, i) { if (x.status === 'fulfilled') D.apps[l[i].id].ajustes = x.value; else erros.push(l[i].nome + ': ' + x.reason.message); });
  if (erros.length) throw new Error(erros.join(' '));
  avisar('Ajustes salvos em ' + plural(l.length, 'app', 'apps') + '.');
}

/* ---------- formulários ---------- */
function escolhaPrazo(meses, min) {
  return '<label class="campo"><span>Prazo</span><select name="prazo">' + Array.from({ length: 24 }, function (_, i) { return i + 1; }).filter(function (n) { return n <= 12 || n % 6 === 0; }).map(function (n) { return '<option value="' + n + '"' + (n === meses ? ' selected' : '') + '>' + plural(n, 'mês', 'meses') + '</option>'; }).join('') +
    '<option value="data">Até uma data…</option><option value="teste">Teste de 15 dias</option><option value="vitalicio">Sem vencimento</option></select></label><div data-ate hidden>' + campo('Até quando', 'name="ate" type="date" min="' + min + '"') + '</div>';
}
function ligarPrazo(f) { var s = $('[name=prazo]', f); if (s) s.onchange = function () { $('[data-ate]', f).hidden = s.value !== 'data'; }; }
function lerPrazo(c) { var v = c.prazo.value; return Number(v) ? { plano: 'meses', meses: Number(v) } : { plano: v, ate: c.ate.value }; }
function mesesPedidos(c) { var m = String(c.obs).match(/^Interesse: (\d+)/); return m ? Number(m[1]) : 1; }
function troca(a, n) { marcar(a, n); var i = D.clientes.findIndex(function (c) { return c.k === n.k; }); if (i < 0) D.clientes.push(n); else D.clientes[i] = n; return n; }
function campoLimite(a, v) { return campo('Limite de ' + a.limite, 'name="limite" type="number" inputmode="numeric" min="0" max="999" value="' + (v || 0) + '"', '0 é sem limite.'); }
function reais(v) { return v === null ? '' : v.toFixed(2).replace('.', ','); }
function ficha(a, c, min) {
  return campo('Nome', 'name="nome" maxlength="60" required value="' + esc(c.nome) + '"') + campo('WhatsApp com DDD', 'name="whatsapp" type="tel" inputmode="tel" value="' + esc(c.whatsapp) + '"') +
    (c.novo ? escolhaPrazo(12, min) : '') + campo('Preço combinado (R$)', 'name="valor" inputmode="decimal" value="' + reais(c.valor) + '"') + (a.limite ? campoLimite(a, c.limiteUsuarios) : '') +
    (c.status !== 'convite' && c.status !== 'pendente' ? campo('Válida até', 'name="validade" type="date" value="' + esc(c.validade) + '"', 'Em branco é sem vencimento.') : '') +
    '<label class="campo"><span>Anotações</span><textarea name="obs" maxlength="1000">' + esc(c.obs) + '</textarea></label><p class="erro" role="alert"></p>';
}
function lerFicha(c) { return Object.assign({ nome: c.nome.value, whatsapp: c.whatsapp.value, valor: lerValor(c.valor.value), limiteUsuarios: c.limite ? c.limite.value : undefined, validade: c.validade ? c.validade.value : undefined, obs: c.obs.value }, c.prazo ? lerPrazo(c) : {}); }

/* Primeiro o app, depois a ficha. Com um filtro ligado, já vai direto. */
function telaConvite() {
  var l = noAr();
  if (soApp && D.apps[soApp].ok) return novoCliente(soApp);
  if (l.length === 1) return novoCliente(l[0].id);
  abrir(cab('Novo cliente de qual app?') + '<div class="pilha">' + l.map(function (a) { return '<button class="bt t" data-a="novoCliente" data-id="' + a.id + '">' + etiqueta(a) + '</button>'; }).join('') + '</div>');
}
function novoCliente(id) {
  fecharTudo();
  var a = app(id), f = abrir(cab('Novo cliente do ' + a.nome) + '<p class="sub" style="margin-bottom:14px">Gera um código. O prazo só começa quando a pessoa ativar.</p><form>' + ficha(a, { nome: '', whatsapp: '', status: 'convite', novo: true, valor: null, limiteUsuarios: 0, obs: '' }, D.apps[id].hoje) + '<button class="bt p t" type="submit">Gerar código de ativação</button></form>');
  ligarPrazo(f);
  aoEnviar($('form', f), 'Gerando…', async function (c) {
    var n = troca(a, await chamar(a, 'convidar', lerFicha(c)));
    fechar(f); aba = 'clientes'; desenhar(); telaCliente(n.k);
  });
}
function telaEditar(k) {
  var c = cli(k), a = app(c.app), f = abrir(cab('Editar cliente') + '<form>' + ficha(a, c) + '<button class="bt p t" type="submit">Salvar</button></form>');
  aoEnviar($('form', f), 'Salvando…', async function (e) { troca(a, await chamar(a, 'salvarCliente', Object.assign(lerFicha(e), { id: c.id }))); fecharTudo(); desenhar(); telaCliente(k); avisar('Cliente salvo.'); });
}
function linha(t, v) { return v ? '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>' : ''; }
function telaCliente(k) {
  var c = cli(k), a = app(c.app), f = fase(c), b = '';
  if (c.status === 'pendente') b = '<button class="bt p t" data-a="liberar" data-id="' + k + '">Liberar acesso</button>';
  else if (f === 'convite') b = '<button class="bt t" data-copiar>Copiar código</button>';
  else b = '<button class="bt p t" data-a="pagar" data-id="' + k + '">' + ic('dinheiro') + 'Registrar pagamento</button>';
  if (c.whatsapp) b += '<a class="bt t" target="_blank" rel="noopener" href="' + esc(linkZap(c.whatsapp, mensagem(c))) + '">Chamar no WhatsApp</a>';
  b += '<button class="bt t" data-a="editar" data-id="' + k + '">' + ic('lapis') + 'Editar</button>';
  if (c.status === 'ativo') b += '<button class="bt x t" data-a="suspender" data-id="' + k + '">Suspender</button>';
  if (c.status === 'bloqueado') b += '<button class="bt t" data-a="reativar" data-id="' + k + '">Reativar</button>';
  if (c.status === 'pendente' || c.status === 'convite') b += '<button class="bt x t" data-a="excluir" data-id="' + k + '">' + ic('lixo') + 'Excluir</button>';
  var j = abrir(cab(c.nome) + '<dl style="margin-bottom:16px">' + linha('App', etiqueta(a)) + linha('Situação', '<b>' + esc(frase(c)) + '</b>') + (f === 'convite' ? linha('Código', '<b style="letter-spacing:.08em">' + esc(c.codigo) + '</b>') : '') + linha('Plano', esc(plano(c, c.plano))) + linha('Preço', c.valor !== null ? dinheiro(c.valor) : '') +
    (a.limite ? linha('Limite de ' + a.limite, c.limiteUsuarios ? 'até ' + c.limiteUsuarios : 'sem limite') : '') + linha('WhatsApp', esc(c.whatsapp)) + linha('E-mail', esc(c.email)) + linha('Último contato', quando(c.ultimoContato)) + linha('Cadastro', quando(c.criadoEm)) + linha('Anotações', esc(c.obs)) + '</dl><div class="pilha">' + b + '</div>');
  var x = $('[data-copiar]', j);
  if (x) x.onclick = function () { copiar(c.codigo, 'Código copiado.'); };
}
function copiar(t, ok) { navigator.clipboard.writeText(t).then(function () { avisar(ok); }, function () { avisar('Não deu para copiar: ' + t, true); }); }
function telaLiberar(k) {
  var c = cli(k), a = app(c.app), f = abrir(cab('Liberar ' + c.nome) + '<p class="sub" style="margin-bottom:12px">' + etiqueta(a) + '</p><form>' + escolhaPrazo(mesesPedidos(c), info(c).hoje) + (a.limite ? campoLimite(0) : '') + '<p class="erro" role="alert"></p><button class="bt p t" type="submit">Liberar agora</button></form>');
  ligarPrazo(f);
  aoEnviar($('form', f), 'Liberando…', async function (e) { troca(a, await chamar(a, 'liberar', Object.assign({ id: c.id, limiteUsuarios: e.limite ? e.limite.value : undefined }, lerPrazo(e)))); fecharTudo(); desenhar(); telaCliente(k); avisar('Liberado. O cliente recebe um e-mail e já pode entrar.'); });
}
function telaPagar(k) {
  var c = cli(k), a = app(c.app), pid = crypto.randomUUID();
  var f = abrir(cab('Registrar pagamento') + '<p class="sub" style="margin-bottom:12px">' + esc(c.nome) + ' ' + etiqueta(a) + '</p><form>' + escolhaPrazo(mesesPedidos(c), info(c).hoje) + '<div class="par">' + campo('Valor recebido (R$)', 'name="valor" inputmode="decimal" required value="' + reais(c.valor) + '"') + campo('Data', 'name="data" type="date" required value="' + info(c).hoje + '"') + '</div><p class="sub">' +
    (c.validade && dias(c) >= 0 ? 'O prazo soma ao que falta, a partir de ' + dataBr(c.validade) + '.' : 'O prazo começa hoje.') + '</p><p class="erro" role="alert"></p><button class="bt p t" type="submit">Registrar e renovar</button></form>');
  ligarPrazo(f);
  aoEnviar($('form', f), 'Registrando…', async function (e) {
    var v = lerValor(e.valor.value), data = e.data.value, n = troca(a, await chamar(a, 'renovar', Object.assign({ id: c.id, pagamentoId: pid, valor: v, data: data }, lerPrazo(e))));
    D.pagamentos.unshift({ id: pid, app: a.id, cliente: n.nome, data: data, valor: v, plano: plano(n, n.plano), validade: n.validade });
    fecharTudo(); desenhar(); telaCliente(k); avisar('Pagamento registrado' + (n.validade ? '. Válida até ' + dataBr(n.validade) : '') + '.');
  });
}
async function acao(nome, k, tx, ok) {
  var c = cli(k), a = app(c.app);
  tampa(tx);
  try { var n = await chamar(a, nome, { id: c.id }); if (n) troca(a, n); else D.clientes = D.clientes.filter(function (x) { return x.k !== k; }); fecharTudo(); desenhar(); if (n) telaCliente(k); avisar(ok); } catch (e) { falhou(e); }
  tampa();
}
var TOQUES = {
  fechar: tentarFechar, convite: telaConvite, novoCliente: novoCliente, cliente: telaCliente, editar: telaEditar, liberar: telaLiberar, pagar: telaPagar,
  aba: function (id) { aba = id; desenhar(); scrollTo(0, 0); }, filtro: function (id) { filtro = id; corpo(); }, soApp: function (id) { soApp = id; filtro = ''; corpo(); },
  suspender: async function (k) { var c = cli(k); if (await confirmar('Suspender ' + c.nome + ' no ' + app(c.app).nome + '?', 'O cliente continua vendo e baixando tudo, mas não coloca nada novo. Os outros apps dele não mudam.', 'Suspender', true)) acao('suspender', k, 'Suspendendo…', 'Cliente suspenso.'); },
  reativar: function (k) { acao('reativar', k, 'Reativando…', 'Cliente reativado.'); },
  excluir: async function (k) { if (await confirmar('Excluir ' + cli(k).nome + '?', 'O pedido ou convite sai do painel e não volta.', 'Excluir', true)) acao('excluir', k, 'Excluindo…', 'Cliente excluído.'); },
  copiarLink: function (id) { copiar(app(id).link, 'Link copiado.'); },
  atualizar: async function () { tampa('Atualizando…'); try { await carregar(); desenhar(); avisar('Tudo atualizado.'); } catch (e) { falhou(e); } tampa(); },
  sair: function () { porta(''); }, instalar: Instalar.abrir
};
document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && TOQUES[b.dataset.a]) TOQUES[b.dataset.a](b.dataset.id); });

/* ---------- entrada ---------- */
async function carregar() {
  var r = await Promise.allSettled(APPS.map(function (a) { return chamar(a, 'painel'); })), n = { apps: {}, clientes: [], pagamentos: [] };
  var ruins = r.filter(function (x) { return x.status === 'rejected'; });
  if (ruins.length === APPS.length) throw ruins[0].reason;          // nenhum app aceitou: conta errada ou sem internet
  r.forEach(function (x, i) {
    var a = APPS[i];
    if (x.status === 'rejected') { n.apps[a.id] = { ok: false, erro: x.reason.codigo === 'PAINEL' ? 'este app ainda não reconhece o painel único. Publique a versão nova dele.' : x.reason.message }; return; }
    n.apps[a.id] = { ok: true, hoje: x.value.hoje, ajustes: x.value.ajustes, planos: x.value.planos };
    x.value.clientes.forEach(function (c) { n.clientes.push(marcar(a, c)); });
    x.value.pagamentos.forEach(function (p) { p.app = a.id; n.pagamentos.push(p); });
  });
  n.pagamentos.sort(function (a, b) { return b.data.localeCompare(a.data); });
  D = n;
}
function porta(motivo) {
  Acesso.sair(); D = null; aba = 'clientes'; filtro = soApp = texto = '';
  fecharTudo(); tampa();
  tela.innerHTML = '<div class="entrada"><div><div class="cartao"><h2>Painel do desenvolvedor</h2><p>Entre com a conta Google do desenvolvedor.</p><p class="erro" role="alert">' + esc(motivo) + '</p><button class="bt p t" type="button" id="entrar">Entrar com Google</button></div><div class="instalar">' + Instalar.botao() + '</div></div></div>';
  $('#entrar').onclick = async function () {
    $('.erro').textContent = '';
    try { await Acesso.entrar(); } catch (e) { $('.erro').textContent = e.message; return; }
    tampa('Abrindo o painel…');
    try { await carregar(); desenhar(); scrollTo(0, 0); } catch (e) { porta(e.message); }
    tampa();
  };
}
porta('');
})();
