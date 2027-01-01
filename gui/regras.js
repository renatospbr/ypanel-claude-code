// Textos, cores e contas da tela, iguais aos do YPanel do Claude Code. Sem Intl: o motor da tela não o garante.
const TEMA = { fundo: '#0B1220', cartao: '#131C2E', linha: '#33445F', texto: '#E6EDF7', suave: '#A3B3C9' }
const AZUL = { faixa: '#1D4ED8', borda: '#3B82F6', texto: '#7DB4FF' }
const LARANJA = { faixa: '#C2410C', borda: '#F97316', texto: '#FDA65B' }
const VERDE = { faixa: '#15803D', texto: '#4ADE80' }
const VERMELHO = { faixa: '#B91C1C', borda: '#F87171', texto: '#FCA5A5' }
const VIOLETA = { faixa: '#6D28D9', borda: '#A78BFA', texto: '#C4B5FD' }
const AMARELO = '#FDE047'
const BRANCO = '#FFFFFF'
const CINZA = '#475569'
const PETROLEO = '#0F766E'
// Fundo (de cima para baixo), contorno e texto dos botões.
const TONS = {
  principal: ['#2F6BEB', '#1D4ED8', '#6EA0FF', '#FFFFFF'],
  // O botão que espera o clique para seguir: o nome em amarelo destaca mesmo parado.
  chamada: ['#2457D6', '#1D4ED8', '#6EA0FF', '#FDE047'],
  neutro: ['#2B3D5E', '#1F2E49', '#4A6085', '#E6EDF7'],
  perigo: ['#4A1D2A', '#38141F', '#8F3B4F', '#FECACA'],
  // Do Modo Revezamento: cor lisa e cantos menos redondos.
  usar: ['#2A7FB5', '#2A7FB5', '#2A7FB5', '#FFFFFF'],
  emUso: ['#1F8A56', '#1F8A56', '#1F8A56', '#FFFFFF'],
  // Acabou de ser clicado: confirma que o clique foi recebido.
  clicado: ['#22A565', '#15803D', '#8DF7BC', '#FFFFFF'],
}
const COR_SESSAO = { 'esperando você': AMARELO, trabalhando: VERDE.texto, parada: TEMA.suave, desconhecida: TEMA.suave }
const SELO_PROMPT = {
  gerado: [AZUL.faixa, '⏳ gerado'],
  antigo: [CINZA, '⌛ antigo'],
  aprovado: [VERDE.faixa, '✓ aprovado'],
  'aprovado (todos)': [VERDE.faixa, '✓ aprovado (todos)'],
  'aprovado (um a um)': [VERDE.faixa, '✓ aprovado (um a um)'],
  executando: [AZUL.faixa, '▶ executando'],
  'executando automaticamente': [VIOLETA.faixa, '▶ automático'],
  executado: [VERDE.faixa, '✓ executado'],
  descartado: [CINZA, '– descartado'],
  sumiu: [VERMELHO.faixa, '✗ sumiu'],
  alterado: [VERMELHO.faixa, '! alterado'],
  'inválido': [VERMELHO.faixa, '! inválido'],
}

const COR = { 'testes ok': VERDE.texto, 'falhas conhecidas': AMARELO, 'sem número de teste': TEMA.suave }
const CURTO = { 'testes ok': '✓ ok', 'falhas conhecidas': '! falhas conhecidas', 'sem número de teste': 'sem teste' }
const COR_CICLO = { 'fechado ✔': VERDE.texto, 'fechado ⚠': AMARELO, 'reaberto ✗': VERMELHO.texto, 'fechado ?': TEMA.suave }
const CICLO_LONGO = {
  'fechado ✔': 'FECHADO',
  'fechado ⚠': 'FECHADO COM RESSALVA',
  'reaberto ✗': 'REABERTO',
  'fechado ?': 'FECHADO, SITUAÇÃO DESCONHECIDA',
}
const RESUMO_LEITURA = {
  'fechado ✔': 'lida ✓',
  'fechado ⚠': 'lida ✓ · ressalva',
  'reaberto ✗': 'lida ✗ · reaberto',
  'fechado ?': 'lida · sem situação',
}
const PASSOS = ['Prompt', 'Execução', 'Leitura', 'Fechado']
const PERIODOS = [
  { id: 'recentes', nome: 'Hoje e ontem', dias: 2 },
  { id: 'hoje', nome: 'Só hoje', dias: 1 },
  { id: '7', nome: 'Últimos 7 dias', dias: 7 },
  { id: '30', nome: 'Últimos 30 dias', dias: 30 },
  { id: 'todas', nome: 'Todas as datas', dias: 0 },
]

// shortcut: São Paulo fixo em -03:00, como na leitura do INDEX.md; rever se o horário de verão voltar.
const emSaoPaulo = ms => new Date(ms - 3 * 3600000)
const dois = n => (n < 10 ? `0${n}` : `${n}`)
const numeroDoDia = ms => Math.floor((ms - 3 * 3600000) / 86400000)
const dia = ms => `${dois(emSaoPaulo(ms).getUTCDate())}/${dois(emSaoPaulo(ms).getUTCMonth() + 1)}`
const diaComAno = ms => `${dia(ms)}/${emSaoPaulo(ms).getUTCFullYear()}`
const hora = ms => `${dois(emSaoPaulo(ms).getUTCHours())}:${dois(emSaoPaulo(ms).getUTCMinutes())}`
const quando = (ms, agora) => {
  const atras = numeroDoDia(agora) - numeroDoDia(ms)
  return atras === 0 ? hora(ms) : atras === 1 ? `ontem ${hora(ms)}` : `${dia(ms)} ${hora(ms)}`
}

// "dia-19000" é um dia só, escolhido na lista de datas.
const noPeriodo = (id, agora) => {
  if (id.startsWith('dia-')) return ms => numeroDoDia(ms) === Number(id.slice(4))
  const { dias } = PERIODOS.find(p => p.id === id) || PERIODOS[0]
  return ms => {
    const atras = numeroDoDia(agora) - numeroDoDia(ms)
    return dias === 0 || (atras >= 0 && atras < dias)
  }
}

// "173", "v173" e "173 adendo 2" acham pelo começo de cada palavra do título.
const palavras = texto => texto.toLowerCase().split(/[^a-z0-9]+/).map(t => t.replace(/^v(?=\d|$)/, '')).filter(Boolean)
const combina = procura => {
  const termos = palavras(procura)
  return titulo => {
    const partes = palavras(titulo)
    return termos.every(t => partes.some(p => p.startsWith(t)))
  }
}

// Pesquisa ou outra data procura em tudo; o padrão é hoje e ontem.
const filtro = (periodo, procura, agora) => {
  const vale = noPeriodo(procura.trim() !== '' && periodo === 'recentes' ? 'todas' : periodo, agora)
  const bate = combina(procura)
  return (titulo, ms) => vale(ms) && bate(titulo)
}
const mesmaVersao = (a, b) => palavras(a).join(' ') === palavras(b).join(' ')

const tempo = ms => (ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60000)} min`)
const decorrido = ms => {
  const min = Math.floor(ms / 60000)
  return min < 1 ? '<1 min' : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`
}
const idade = ms => {
  const min = Math.max(0, Math.floor(ms / 60000))
  return min < 60 ? `há ${min} min` : min < 1440 ? `há ${Math.floor(min / 60)} h` : `há ${Math.floor(min / 1440)} d`
}

const passoDoItem = ({ leitura, semPrompt }) =>
  leitura === undefined ? null : !leitura ? { atual: 2, reaberto: false, semPrompt } : leitura.ciclo === 'reaberto ✗' ? { atual: 2, reaberto: true, semPrompt } : { atual: 3, reaberto: false, semPrompt }

// O mesmo texto do arquivo em completos (src/completos.ts), sem o aviso de montagem: a tela não alcança o src.
const secao = (titulo, lido) =>
  `## ${titulo}\n\n${!lido ? 'não encontrado' : `${lido.cortado ? '(arquivo grande: aqui está só o começo)\n\n' : ''}${lido.texto.trim() || '(arquivo vazio)'}`}\n`
const partesJuntas = (cabecalho, leitura, relatorio, prompt) =>
  [cabecalho, secao('Leitura', leitura), secao('Relatório da execução', relatorio), secao('Prompt', prompt)].join('\n---\n\n')

// O nome vem do próprio arquivo: cada leitor assina na segunda linha.
const autorDaLeitura = texto => (/^Leitura do [^·\n]{1,40}(?= ·)/m.exec(texto) || ['Leitura'])[0]

const chave = (pasta, nome) => `${pasta}|${nome}`

// O histórico na tela: a posição na fila diz mais que "todos"; o enviado vira só o sinal, e o que falhou mantém o motivo.
const vezCurta = modo => (/\d+\/\d+/.exec(modo) || [modo])[0]
// Adendo com relatório e sem envio registrado (feito fora do painel, ou já fora do limite do histórico) também entra, pela hora do relatório.
const SEM_ENVIO = 'sem registro de envio'
const comAdendosAntigos = (historico, itens) => {
  const antigos = itens.filter(i => / adendo/i.test(i.titulo) && !historico.some(v => mesmaVersao(v.versao, i.titulo)))
    .map(i => ({ hora: new Date(i.quando).toISOString(), versao: i.titulo, hash: '', modo: '', resultado: SEM_ENVIO }))
  return antigos.length ? [...historico, ...antigos].sort((a, b) => (Date.parse(a.hora) || 0) - (Date.parse(b.hora) || 0)) : historico
}
const sinalDaVez = resultado =>
  resultado === SEM_ENVIO ? ['·', TEMA.suave] :
  resultado.startsWith('enviado') ? ['➤', VERDE.texto] : resultado.startsWith('pulado') ? ['↷', AMARELO] : ['✕', resultado === 'não enviado' ? VERMELHO.texto : TEMA.suave]

module.exports = { vezCurta, sinalDaVez, comAdendosAntigos,
  TEMA, AZUL, LARANJA, VERDE, VERMELHO, VIOLETA, AMARELO, BRANCO, CINZA, PETROLEO, TONS, COR, CURTO, COR_CICLO, COR_SESSAO, CICLO_LONGO, RESUMO_LEITURA,
  SELO_PROMPT, PASSOS, PERIODOS,
  dia, diaComAno, hora, numeroDoDia, quando, filtro, mesmaVersao, tempo, decorrido, idade, passoDoItem, partesJuntas, autorDaLeitura, chave,
}
