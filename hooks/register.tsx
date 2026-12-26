import { atom, read, update } from 'claude-code'
import type { ButtonProps, EngineInterface, FsReadTextOptions, Register, RenderChildren } from 'claude-code'

import type { Escolha, Pergunta, UmAUm, Aberto, Automatico, Ciclo, Contagem, EstadoPrompt, Gravado, Item, Lote, Painel, Pedidas, Projeto, Prompt, Prompts, Registro, Selo, Sessao } from '../types'
import { abrirLeitura, comLeituras, dentroDe, lerArquivo, lerSessoes, listar, mascarar, projetoEm, raizDaPasta, versaoDe } from './leitura'
import type { Leitor } from './leitura'
import { antigoParaFila, avancarUm, loteDe, LEITURA_ANTIGA, LIMITE_LOTE, andamentoDe, tempoComum, anotar, cabeNaFila, comandoDe, filaNoDisco, pedidoDeLeitura, podePedirLeitura, emExecucao, esperaDecisao, gravarRegistro, lerPrompts, passoDoItem, podeExecutar, trava, versaoDoRegistro } from './prompts'
import type { Escritor, PassoDoCiclo } from './prompts'
import { COMANDO_VOZ, falado, falaDaLeitura, falasDosPrompts, frase } from './voz'
import type { Fala } from './voz'
import { CHAVE, NOME, OLHO, pilula, seloRedondo, SETA, topo, lerTermometro, termometro } from './botoes'
import type { Tom, Termometro } from './botoes'
import { CUBO, ENGRENAGEM, LIVRO, PAUSA } from './icones'

const PANE = 'relatorios'
const COMANDOS = ['relatorios', 'YPanel'] as const
const PASSO = 5_000
const INTERVALO = 10_000
const INTERVALO_AUSENTE = 15_000
// Um desenho aceita 100.000 caracteres no total.
const LIMITE_TELA = 90_000
const LIMITE_TELA_LEITURA = 30_000
// Pasta comum das leituras, do pastas.json; vazia, elas ficam em relatorios_execucoes\leituras do projeto.
let leiturasComuns = ''
const SEGUNDOS = 10
// Por quanto tempo aparecem "concluído ✓" e "leitura gravada ✓".
const BREVE = 20_000
const LEITURA_BREVE = 60_000
// "Claude Desktop lendo…" fica ao menos este tempo, mesmo que a leitura seja instantânea.
const LENDO_MINIMO = 5_000
// Fundo próprio, sempre escuro: toda cor de texto abaixo é legível nele, com o aplicativo claro ou escuro.
const TEMA = { fundo: '#0B1220', cartao: '#131C2E', linha: '#33445F', texto: '#E6EDF7', suave: '#A3B3C9' }
// Azul é sempre a execução (prompt e relatório); laranja, a leitura do Claude Desktop; violeta, o automático.
const AZUL = { faixa: '#1D4ED8', borda: '#3B82F6', texto: '#7DB4FF' }
const LARANJA = { faixa: '#C2410C', borda: '#F97316', texto: '#FDA65B' }
const VERDE = { faixa: '#15803D', texto: '#4ADE80' }
const VERMELHO = { faixa: '#B91C1C', borda: '#F87171', texto: '#FCA5A5' }
const VIOLETA = { faixa: '#6D28D9', borda: '#A78BFA', texto: '#C4B5FD' }
const AMARELO = '#FDE047'
const CINZA = '#475569'
const PETROLEO = '#0F766E'
const PASSOS = ['Prompt', 'Execução', 'Leitura', 'Fechado']
const SELO_PROMPT: Record<EstadoPrompt, [string, string]> = {
  gerado: [AZUL.faixa, '⏳ gerado · aguardando permissão'],
  antigo: [CINZA, '⌛ antigo · aguardando permissão'],
  aprovado: [VERDE.faixa, '✓ aprovado'],
  'aprovado (todos)': [VERDE.faixa, '✓ aprovado (todos)'],
  'aprovado (um a um)': [VERDE.faixa, '✓ aprovado (um a um)'],
  executando: [AZUL.faixa, '▶ executando · aguardando relatório'],
  'executando automaticamente': [VIOLETA.faixa, '▶ executando automaticamente'],
  executado: [VERDE.faixa, '✓ executado'],
  descartado: [CINZA, '– descartado'],
  sumiu: [VERMELHO.faixa, '✗ sumiu'],
  alterado: [VERMELHO.faixa, '! alterado'],
  'inválido': [VERMELHO.faixa, '! inválido'],
}
const COR_SESSAO: Record<Sessao['situacao'], string> = {
  'esperando você': AMARELO,
  trabalhando: VERDE.texto,
  parada: TEMA.suave,
  desconhecida: TEMA.suave,
}
const COR: Record<Selo, string> = {
  'testes ok': VERDE.texto,
  'falhas conhecidas': AMARELO,
  'sem número de teste': TEMA.suave,
}
const CURTO: Record<Selo, string> = {
  'testes ok': '✓ ok',
  'falhas conhecidas': '! falhas conhecidas',
  'sem número de teste': 'sem teste',
}
const COR_CICLO: Record<Ciclo, string> = {
  'fechado ✔': VERDE.texto,
  'fechado ⚠': AMARELO,
  'reaberto ✗': VERMELHO.texto,
  'fechado ?': TEMA.suave,
}
const CICLO_LONGO: Record<Ciclo, string> = {
  'fechado ✔': 'FECHADO',
  'fechado ⚠': 'FECHADO COM RESSALVA',
  'reaberto ✗': 'REABERTO',
  'fechado ?': 'FECHADO, SITUAÇÃO DESCONHECIDA',
}
const RESUMO_LEITURA: Record<Ciclo, string> = {
  'fechado ✔': 'lida ✓',
  'fechado ⚠': 'lida ✓ · ressalva',
  'reaberto ✗': 'lida ✗ · reaberto',
  'fechado ?': 'lida · sem situação',
}
// Layout compacto: linhas do histórico por vez e espaço vertical entre blocos.
const HISTORICO_POR_VEZ = 6
const RENTE = 0.25
const DIA = 86_400_000
// v167: chave nova; a antiga ('avisar') guardava um desligado de teste e não é mais lida.
const PREFERENCIA = 'avisosLigados'

const painel = atom({ plugin: 'ypanel-mod-view-monitor', key: 'painel' } as const, { erro: '', projetos: [] } as Painel, { shape: '3' })
const sessoes = atom({ plugin: 'ypanel-mod-view-monitor', key: 'sessoes' } as const, [] as Sessao[] | null, { shape: '1' })
const vistos = atom({ plugin: 'ypanel-mod-view-monitor', key: 'vistos' } as const, {} as Record<string, number>, { shape: '1' })
const avisar = atom({ plugin: 'ypanel-mod-view-monitor', key: 'avisar' } as const, true as boolean, { shape: '1' })
const mostrarLeitura = atom({ plugin: 'ypanel-mod-view-monitor', key: 'mostrarLeitura' } as const, true as boolean, { shape: '1' })
const soAbertos = atom({ plugin: 'ypanel-mod-view-monitor', key: 'soAbertos' } as const, false as boolean, { shape: '1' })
const pausado = atom({ plugin: 'ypanel-mod-view-monitor', key: 'pausado' } as const, false as boolean, { shape: '1' })
const busca = atom({ plugin: 'ypanel-mod-view-monitor', key: 'busca' } as const, '' as string, { shape: '1' })
const periodo = atom({ plugin: 'ypanel-mod-view-monitor', key: 'periodo' } as const, 'recentes' as string, { shape: '1' })
const controles = atom({ plugin: 'ypanel-mod-view-monitor', key: 'controles' } as const, false as boolean, { shape: '1' })
const compacto = atom({ plugin: 'ypanel-mod-view-monitor', key: 'compacto' } as const, true as boolean, { shape: '1' })
const gruposFechados = atom({ plugin: 'ypanel-mod-view-monitor', key: 'gruposFechados' } as const, [] as string[], { shape: '1' })
const historicoEm = atom({ plugin: 'ypanel-mod-view-monitor', key: 'historicoEm' } as const, 0 as number, { shape: '1' })
const aberto = atom({ plugin: 'ypanel-mod-view-monitor', key: 'aberto' } as const, null as Aberto, { shape: '1' })
const prompts = atom({ plugin: 'ypanel-mod-view-monitor', key: 'prompts' } as const, { pasta: '', erro: '', itens: [], historico: [], lendo: null } as Prompts, { shape: '2' })
const pedirPermissao = atom({ plugin: 'ypanel-mod-view-monitor', key: 'pedirPermissao' } as const, true as boolean, { shape: '1' })
const avisosCards = atom({ plugin: 'ypanel-mod-view-monitor', key: 'avisosCards' } as const, true as boolean, { shape: '1' })
const voz = atom({ plugin: 'ypanel-mod-view-monitor', key: 'voz' } as const, true as boolean, { shape: '1' })
const automatico = atom({ plugin: 'ypanel-mod-view-monitor', key: 'automatico' } as const, null as Automatico, { shape: '1' })
const contagem = atom({ plugin: 'ypanel-mod-view-monitor', key: 'contagem' } as const, null as Contagem, { shape: '1' })
const confirmando = atom({ plugin: 'ypanel-mod-view-monitor', key: 'confirmando' } as const, '' as string, { shape: '1' })
// Nunca liga sozinha: padrão desligada, e ilegível conta como desligada.
const filaPrompts = atom({ plugin: 'ypanel-mod-view-monitor', key: 'filaPrompts' } as const, false as boolean, { shape: '1' })
// Padrão ligada; ilegível conta como ligada: sem a escolha do usuário nada é enviado.
const confirmarAntes = atom({ plugin: 'ypanel-mod-view-monitor', key: 'confirmarAntes' } as const, true as boolean, { shape: '1' })
const desligandoConfirma = atom({ plugin: 'ypanel-mod-view-monitor', key: 'desligandoConfirma' } as const, false as boolean, { shape: '1' })
const umAUm = atom({ plugin: 'ypanel-mod-view-monitor', key: 'umAUm' } as const, null as UmAUm, { shape: '1' })
const pergunta = atom({ plugin: 'ypanel-mod-view-monitor', key: 'pergunta' } as const, null as Pergunta, { shape: '1' })
const pulso = atom({ plugin: 'ypanel-mod-view-monitor', key: 'pulso' } as const, 0 as number, { shape: '1' })
const loteAtual = atom({ plugin: 'ypanel-mod-view-monitor', key: 'lote' } as const, null as Lote, { shape: '1' })
const confirmaFila = atom({ plugin: 'ypanel-mod-view-monitor', key: 'confirmaFila' } as const, [] as Prompt[], { shape: '1' })
const avisoFila = atom({ plugin: 'ypanel-mod-view-monitor', key: 'avisoFila' } as const, '' as string, { shape: '1' })
const adiados = atom({ plugin: 'ypanel-mod-view-monitor', key: 'adiados' } as const, [] as string[], { shape: '1' })
const ligando = atom({ plugin: 'ypanel-mod-view-monitor', key: 'ligando' } as const, false as boolean, { shape: '1' })
const semEnvio = atom({ plugin: 'ypanel-mod-view-monitor', key: 'semEnvio' } as const, '' as string, { shape: '1' })
const brilho = atom({ plugin: 'ypanel-mod-view-monitor', key: 'brilho' } as const, 2 as number, { shape: '1' })
const mostrarVscode = atom({ plugin: 'ypanel-mod-view-monitor', key: 'mostrarVscode' } as const, true as boolean, { shape: '1' })
const animacoes = atom({ plugin: 'ypanel-mod-view-monitor', key: 'animacoes' } as const, true as boolean, { shape: '1' })
const reduzido = atom({ plugin: 'ypanel-mod-view-monitor', key: 'reduzido' } as const, false as boolean, { shape: '1' })
const concluidas = atom({ plugin: 'ypanel-mod-view-monitor', key: 'concluidas' } as const, {} as Record<string, number>, { shape: '1' })
const versao = atom({ plugin: 'ypanel-mod-view-monitor', key: 'versao' } as const, '' as string, { shape: '1' })
const exibindo = atom({ plugin: 'ypanel-mod-view-monitor', key: 'exibindo' } as const, {} as Record<string, number>, { shape: '1' })
const leitorAuto = atom({ plugin: 'ypanel-mod-view-monitor', key: 'leitorAuto' } as const, '' as '' | 'aqui' | 'outro', { shape: '1' })
const pedidas = atom({ plugin: 'ypanel-mod-view-monitor', key: 'pedidas' } as const, {} as Pedidas, { shape: '1' })

const chave = (pasta: string, nome: string) => `${pasta}|${nome}`
const data = (ms: number, opcoes: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', ...opcoes })
const diaDe = (ms: number) => data(ms, { dateStyle: 'short' })
// shortcut: ontem = agora menos 24 h, certo enquanto São Paulo não tiver horário de verão.
const PERIODOS = [
  { value: 'recentes', label: 'Hoje e ontem', dias: 2 },
  { value: 'hoje', label: 'Só hoje', dias: 1 },
  { value: '7', label: 'Últimos 7 dias', dias: 7 },
  { value: '30', label: 'Últimos 30 dias', dias: 30 },
  { value: 'todas', label: 'Todas as datas', dias: 0 },
]
// Um valor fora da lista é um dia, como "24/12/2026".
const noPeriodo = (qual: string, agora: number) => {
  if (qual === 'todas') return () => true
  const quantos = PERIODOS.find(p => p.value === qual)?.dias
  const dias = quantos ? Array.from({ length: quantos }, (_, i) => diaDe(agora - i * DIA)) : [qual]
  return (ms: number) => dias.includes(diaDe(ms))
}
const recentes = (projetos: Projeto[], agora: number) => {
  const vale = noPeriodo('recentes', agora)
  return projetos.map(p => ({ ...p, itens: p.itens.filter(i => vale(i.quando)) }))
}
// "173", "v173" e "173 adendo 2" acham pelo começo de cada palavra do título.
const palavras = (texto: string) =>
  texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean).map(t => t.replace(/^v(?=\d|$)/, '')).filter(Boolean)
const combina = (procura: string) => {
  const termos = palavras(procura)
  return (titulo: string) => {
    const partes = palavras(titulo)
    return termos.every(t => partes.some(p => p.startsWith(t)))
  }
}
const emAberto = (i: Item) => i.leitura === null
const reaberto = (i: Item) => i.leitura?.ciclo === 'reaberto ✗'
// O recém-fechado fica mais um pouco, para dar tempo de ver "leitura gravada ✓".
const pendentes = (projetos: Projeto[], agora: number) =>
  projetos.map(p => ({ ...p, itens: p.itens.filter(i => !i.leitura || reaberto(i) || (agora >= i.leitura.mtimeMs && agora - i.leitura.mtimeMs < LEITURA_BREVE)) }))
const contarCiclo = (itens: Item[]) => {
  const reabertos = itens.filter(reaberto).length
  return { abertos: itens.filter(emAberto).length, reabertos, textoReabertos: `${reabertos} ${reabertos === 1 ? 'reaberto' : 'reabertos'}` }
}
const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e))

const leitor = ($: EngineInterface): Leitor => ({
  read: ((caminho: string, opcoes: FsReadTextOptions) => $.fs.read(caminho, opcoes)) as Leitor['read'],
  list: caminho => $.fs.list(caminho),
  stat: (caminho, opcoes) => $.fs.stat(caminho, opcoes),
})

const semSufixo = (pasta: string) => pasta.replace(/[\\/]relatorios_execucoes[\\/]?$/i, '')
const nomeDaPasta = (pasta: string) => semSufixo(pasta).split(/[\\/]/).filter(Boolean).at(-1) ?? ''
const leiturasDe = (pasta: string) => (leiturasComuns ? `${leiturasComuns}\\${nomeDaPasta(pasta)}` : `${pasta}\\leituras`)

// Só o projeto deste chat, para não misturar os relatórios; vazio fora de um projeto.
const lerConfig = async ($: EngineInterface) => {
  // Onde o chat foi aberto; um comando que mude de pasta não altera.
  const chat = await $.session.root()
  const texto = await $.fs.read(`${$.plugin.root}/pastas.json`).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return null
    throw e
  })
  // Sem pastas.json, o projeto é a pasta em que o chat foi aberto.
  if (texto === null) {
    leiturasComuns = ''
    const projeto = semSufixo(chat).replace(/[\\/]$/, '')
    return [{ rotulo: nomeDaPasta(projeto), pasta: `${projeto}\\relatorios_execucoes` }]
  }
  const lista: unknown = JSON.parse(texto)
  if (!Array.isArray(lista)) throw new Error('esperada uma lista')
  const pastas: { rotulo: string; pasta: string; leituras?: unknown }[] = []
  for (const p of lista) {
    if (typeof p?.raiz === 'string') {
      const achado = projetoEm(p.raiz, chat)
      if (achado) pastas.push({ ...achado, leituras: p.leituras })
    } else if (typeof p?.rotulo === 'string' && typeof p?.pasta === 'string') {
      if (dentroDe(chat, semSufixo(p.pasta))) pastas.push(p)
    } else throw new Error('cada item precisa de "raiz", ou de "rotulo" e "pasta"')
  }
  // O item escrito à mão vem antes do descoberto e vale no lugar dele.
  const [projeto] = pastas
  leiturasComuns = typeof projeto?.leituras === 'string' ? projeto.leituras.replace(/[\\/]$/, '') : ''
  return projeto ? [projeto] : []
}

const abrir = async ($: EngineInterface) => {
  const [projeto] = await lerConfig($).catch(() => [])
  await $.ui.open({ id: PANE, title: `YPanel · ${projeto?.rotulo ?? 'sem projeto'}` })
}

const examinar = async ($: EngineInterface, rotulo: string, pasta: string, antes?: Projeto): Promise<Projeto> => {
  const base = { rotulo, pasta, detalhe: '', verificadoEm: await $.clock.now(), leituras: antes?.leituras ?? null }
  try {
    const raiz = await raizDaPasta(leitor($), pasta)
    if (!raiz) return { ...base, situacao: 'ausente', itens: [] }
    const itens = await listar(leitor($), raiz)
    if (!(await read($, mostrarLeitura))) return { ...base, situacao: 'ok', itens, leituras: null }
    const velhos = antes?.itens ?? []
    return await comLeituras(leitor($), leiturasDe(pasta), itens, velhos).then(
      lidos => ({ ...base, situacao: 'ok' as const, itens: lidos, leituras: '' }),
      // Falha só nas leituras: os relatórios continuam na tela, com o último ciclo conhecido.
      e => ({
        ...base,
        situacao: 'ok' as const,
        itens: itens.map(i => ({ ...i, leitura: velhos.find(v => v.nome === i.nome)?.leitura || undefined })),
        leituras: motivo(e),
      }),
    )
  } catch (e) {
    return { ...base, situacao: 'erro', detalhe: motivo(e), itens: antes?.itens ?? [] }
  }
}

const mostrarLendo = async ($: EngineInterface, nomes: string[]) => {
  const ate = (await $.clock.now()) + LENDO_MINIMO
  await update($, exibindo, () => Object.fromEntries(nomes.map(n => [n, ate])))
  await $.clock.sleep(LENDO_MINIMO)
  await update($, exibindo, atual => Object.fromEntries(Object.entries(atual).filter(([, fim]) => fim > ate)))
}

// ---- Voz ----
let filaDaVoz: Promise<unknown> = Promise.resolve()
let vozFalhou = false
const dizer = ($: EngineInterface, texto: string) => {
  filaDaVoz = filaDaVoz.then(async () => {
    const { exitCode } = await $.process.run(COMANDO_VOZ, { env: { YPANEL_VOZ: texto }, timeoutMs: 90_000 })
    if (exitCode !== 0) throw new Error(`código ${exitCode}`)
    vozFalhou = false
  }).catch(e => {
    if (!vozFalhou) $.ui.toast(`Avisos por voz indisponíveis: ${motivo(e)}`)
    vozFalhou = true
  })
}
// O primeiro chat que registra a etapa é o que fala; os outros se calam.
const falar = async ($: EngineInterface, falas: Fala[]) => {
  if (falas.length === 0 || !(await lerEscolha($, 'voz', true))) return
  const agora = await $.clock.now()
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { value, version } = await $.store.get('falas', { isVersioned: true })
    const ditas = Object.fromEntries(Object.entries((value ?? {}) as Record<string, number>).filter(([, hora]) => agora - hora < DIA))
    const minhas = falas.filter(f => !(f.id in ditas))
    if (minhas.length === 0) return
    const { isSet } = await $.store.set('falas', { ...ditas, ...Object.fromEntries(minhas.map(f => [f.id, agora])) }, { ifVersion: version })
    if (isSet) return dizer($, frase(minhas))
  }
}

const verificar = async ($: EngineInterface) => {
  const lidos = ((await $.store.get('vistos').catch(() => undefined)) ?? {}) as Record<string, number>
  // Outra sessão pode ter aberto relatórios: o registro de vistos é comum a todas.
  if (JSON.stringify(lidos) !== JSON.stringify(await read($, vistos))) await update($, vistos, () => lidos)

  const atual = await read($, painel)
  let config
  try {
    config = await lerConfig($)
  } catch (e) {
    await update($, painel, p => ({ ...p, erro: `pastas.json inválido: ${motivo(e)}` }))
    return
  }
  const agora = await $.clock.now()
  const avisos: string[] = []
  const projetos: Projeto[] = []
  const lidosAgora: string[] = []
  const falas: Fala[] = []
  // Com uma leitura em andamento, confere a cada passo: "lendo…" só sai quando a leitura aparece.
  const emLeitura = !!(await read($, prompts)).lendo || Object.values(await read($, pedidas)).some(p => agora - p.hora <= LEITURA_ANTIGA)
  for (const { rotulo, pasta } of config) {
    const antes = atual.projetos.find(p => p.pasta === pasta)
    const espera = antes?.situacao === 'ausente' ? INTERVALO_AUSENTE : INTERVALO
    const acabouDeLigar = antes?.situacao === 'ok' && antes.leituras === null && (await read($, mostrarLeitura))
    if (antes && !acabouDeLigar && !emLeitura && agora - antes.verificadoEm < espera) {
      projetos.push({ ...antes, rotulo })
      continue
    }
    const depois = await examinar($, rotulo, pasta, antes)
    projetos.push(depois)
    const chegaram = depois.itens.filter(
      i =>
        lidos[chave(pasta, i.nome)] !== i.mtimeMs &&
        !antes?.itens.some(a => a.nome === i.nome && a.mtimeMs === i.mtimeMs),
    )
    // Na primeira verificação da sessão tudo parece novo: só o selo avisa.
    if (atual.projetos.length > 0 && chegaram.length > 0)
      avisos.push(`${rotulo}: relatório novo (${chegaram.slice(0, 3).map(i => i.titulo).join(', ')}${chegaram.length > 3 ? '…' : ''})`)
    // Ligar a chave ou voltar de uma falha não conta como leitura nova.
    if (antes?.leituras !== '' || depois.leituras !== '') continue
    const mudaram = depois.itens.flatMap(i => {
      const velha = antes.itens.find(a => a.nome === i.nome)?.leitura
      if (!i.leitura || velha?.mtimeMs === i.leitura.mtimeMs) return []
      if (velha === null) lidosAgora.push(i.nome)
      falas.push(falaDaLeitura(i.nome, i.leitura.mtimeMs, i.leitura.ciclo))
      return velha?.ciclo === i.leitura.ciclo ? `leitura do ${i.titulo} atualizada` : `${i.titulo} ${i.leitura.ciclo}`
    })
    if (mudaram.length > 0) avisos.push(`${rotulo}: ${mudaram.slice(0, 3).join(', ')}${mudaram.length > 3 ? '…' : ''}`)
  }
  if (lidosAgora.length > 0) mostrarLendo($, lidosAgora).catch(() => undefined)
  await update($, painel, () => ({ erro: '', projetos }))
  if (avisos.length > 0 && (await read($, avisar))) $.ui.toast(avisos.join(' · '))
  falar($, falas).catch(() => undefined)
}

const verificarSessoes = async ($: EngineInterface) => {
  const antes = await read($, sessoes)
  const casa = await $.env.get('USERPROFILE')
  const [projeto] = await lerConfig($).catch(() => [])
  const chat = await $.session.root()
  // Fora de um projeto, só as sessões abertas na mesma pasta.
  const deste = (cwd: string) =>
    projeto ? dentroDe(cwd, semSufixo(projeto.pasta)) : dentroDe(cwd, chat) && dentroDe(chat, cwd)
  const depois = await lerSessoes(leitor($), `${casa}\\.claude\\sessions`, deste).catch(() => null)
  if (JSON.stringify(antes) === JSON.stringify(depois)) return
  await update($, sessoes, () => depois)
  if (!antes || !depois) return
  const terminaram = depois.filter(s => s.situacao === 'parada' && antes.find(a => a.id === s.id)?.situacao === 'trabalhando')
  if (terminaram.length > 0) {
    const fim = await $.clock.now()
    await update($, concluidas, () => Object.fromEntries(terminaram.map(s => [s.id, fim])))
  }
  if (!(await read($, avisar))) return
  // A própria sessão não avisa: quem está nela já vê que terminou.
  const propria = await $.session.id()
  for (const s of depois) {
    const trabalhava = antes.find(a => a.id === s.id)?.situacao === 'trabalhando'
    if (!trabalhava || s.id === propria) continue
    if (s.situacao === 'parada') $.ui.toast(`${s.projeto} (${s.programa}): terminou`)
    if (s.situacao === 'esperando você') $.ui.toast(`${s.projeto} (${s.programa}): esperando você`)
  }
}

const marcar = async ($: EngineInterface, itens: { pasta: string; item: Item }[]) => {
  const novos = Object.fromEntries(itens.map(({ pasta, item }) => [chave(pasta, item.nome), item.mtimeMs]))
  await update($, vistos, v => ({ ...v, ...novos }))
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { value, version } = await $.store.get('vistos', { isVersioned: true })
    const { isSet } = await $.store.set('vistos', { ...(value as object | undefined), ...novos }, { ifVersion: version })
    if (isSet) return true
  }
  return false
}

const marcarTudo = async ($: EngineInterface, itens: { pasta: string; item: Item }[]) => {
  const gravou = await marcar($, itens).catch(() => false)
  const quantos = itens.length === 1 ? '1 relatório marcado como visto' : `${itens.length} relatórios marcados como vistos`
  $.ui.toast(gravou ? quantos : 'Não foi possível gravar os vistos. Tente de novo.')
}

const gravarEscolha = ($: EngineInterface, qual: string, valor: boolean) =>
  $.store.set(qual, valor).catch(() => $.ui.toast('Não foi possível gravar a escolha.'))

const ligarAviso = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, PREFERENCIA, valor)
  await update($, avisar, () => valor)
}
const ligarLeitura = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'mostrarLeitura', valor)
  await update($, mostrarLeitura, () => valor)
}
const ligarFiltro = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'soAbertos', valor)
  await update($, soAbertos, () => valor)
}

const ligarPermissao = async ($: EngineInterface, valor: boolean) => {
  if (!valor) {
    await update($, contagem, () => null)
    await update($, loteAtual, () => null)
  }
  await gravarEscolha($, 'pedirPermissao', valor)
  await update($, pedirPermissao, () => valor)
}
const ligarAvisosCards = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'avisosCards', valor)
  await update($, avisosCards, () => valor)
}

const ligarVoz = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'voz', valor)
  await update($, voz, () => valor)
  if (valor) dizer($, 'Avisos por voz ligados.')
}

const ligarVscode = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'mostrarVscode', valor)
  await update($, mostrarVscode, () => valor)
}
const ligarAnimacoes = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'animacoes', valor)
  await update($, animacoes, () => valor)
}

const ligarFila = async ($: EngineInterface, valor: boolean) => {
  // Qualquer troca interrompe o que ainda não foi enviado.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, avisoFila, () => '')
  await gravarEscolha($, 'filaPrompts', valor)
  await update($, filaPrompts, () => valor)
}
const ligarConfirmar = async ($: EngineInterface, valor: boolean) => {
  // Qualquer troca interrompe a contagem, a fila e o um a um.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, confirmando, () => '')
  await update($, umAUm, () => null)
  await update($, pergunta, () => null)
  await update($, desligandoConfirma, () => false)
  await gravarEscolha($, 'confirmarAntes', valor)
  await update($, confirmarAntes, () => valor)
}
const ligarCompacto = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'compacto', valor)
  await update($, compacto, () => valor)
}

const abrirControles = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'controles', valor)
  await update($, controles, () => valor)
}

// A escolha gravada; `senao` quando não há uma, ou quando a gravação está ilegível.
const lerEscolha = async ($: EngineInterface, qual: string, senao: boolean) => {
  const valor = await $.store.get(qual).catch(() => undefined)
  return typeof valor === 'boolean' ? valor : senao
}

const lerPreferencias = async ($: EngineInterface, abrindo: boolean) => {
  const [a, m, f] = [await read($, avisar), await read($, mostrarLeitura), await read($, soAbertos)]
  const aviso = await lerEscolha($, PREFERENCIA, abrindo || a)
  const mostra = await lerEscolha($, 'mostrarLeitura', abrindo || m)
  const filtra = await lerEscolha($, 'soAbertos', !abrindo && f)
  if (aviso !== a) await update($, avisar, () => aviso)
  if (mostra !== m) await update($, mostrarLeitura, () => mostra)
  if (filtra !== f) await update($, soAbertos, () => filtra)
  const pp = await read($, pedirPermissao)
  const ac = await read($, avisosCards)
  const pede = await lerEscolha($, 'pedirPermissao', abrindo || pp)
  const cards = await lerEscolha($, 'avisosCards', abrindo || ac)
  if (pede !== pp) await update($, pedirPermissao, () => pede)
  if (cards !== ac) await update($, avisosCards, () => cards)
  const vs = await read($, mostrarVscode)
  const an = await read($, animacoes)
  const execucao = await lerEscolha($, 'mostrarVscode', abrindo || vs)
  const anima = await lerEscolha($, 'animacoes', abrindo || an)
  if (execucao !== vs) await update($, mostrarVscode, () => execucao)
  if (anima !== an) await update($, animacoes, () => anima)
  const cp = await read($, compacto)
  const compacta = await lerEscolha($, 'compacto', abrindo || cp)
  if (compacta !== cp) await update($, compacto, () => compacta)
  const fl = await read($, filaPrompts)
  const enfileira = await lerEscolha($, 'filaPrompts', false)
  if (enfileira !== fl) await update($, filaPrompts, () => enfileira)
  const cf = await read($, confirmarAntes)
  const confirmar = await lerEscolha($, 'confirmarAntes', true)
  if (confirmar !== cf) await update($, confirmarAntes, () => confirmar)
  const vz = await read($, voz)
  const fala = await lerEscolha($, 'voz', true)
  if (fala !== vz) await update($, voz, () => fala)
  const ct = await read($, controles)
  const abertosJa = await lerEscolha($, 'controles', !abrindo && ct)
  if (abertosJa !== ct) await update($, controles, () => abertosJa)
  const [projeto] = await lerConfig($).catch(() => [])
  // Modo ilegível conta como manual.
  const modo = projeto ? await lerAutomatico($, projeto.pasta).catch(() => null) : null
  if (JSON.stringify(modo) !== JSON.stringify(await read($, automatico))) await update($, automatico, () => modo)
}

// Relê a configuração: um relatório de pasta retirada da lista deixa de abrir.
const carregar = async ($: EngineInterface, { pasta, nome }: NonNullable<Aberto>) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  const raiz = await raizDaPasta(leitor($), pasta)
  if (!raiz) throw new Error('a pasta não existe mais')
  const { texto, cortado } = await lerArquivo(leitor($), raiz, nome)
  return { texto: mascarar(texto), cortado }
}

const carregarLeitura = async ($: EngineInterface, { pasta, nome }: NonNullable<Aberto>) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  return abrirLeitura(leitor($), leiturasDe(pasta), nome)
}

const contarNovos = (projetos: Projeto[], lidos: Record<string, number>) =>
  projetos.flatMap(({ pasta, itens }) =>
    itens.filter(i => lidos[chave(pasta, i.nome)] !== i.mtimeMs).map(item => ({ pasta, item })),
  )

// ---- Prompts: descoberta, decisão, envio e modo automático ----

const raizPermitida = async ($: EngineInterface, pasta: string) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  const raiz = await raizDaPasta(leitor($), pasta)
  if (!raiz) throw new Error('a pasta não existe mais')
  return raiz
}
const escritor = ($: EngineInterface): Escritor => ({
  write: ((caminho: string, texto: string, opcoes: { ifVersion: number }) => $.fs.write(caminho, texto, opcoes)) as Escritor['write'],
})
const agoraISO = async ($: EngineInterface) => new Date(await $.clock.now()).toISOString()

// O automático vale por projeto e só no chat em que foi ligado: os outros nunca disparam.
const lerAutomatico = async ($: EngineInterface, pasta: string): Promise<Automatico> => {
  const todos = (await $.store.get('automatico')) as Record<string, { sessao?: unknown; pausado?: unknown }> | undefined
  const deste = todos?.[pasta]
  if (typeof deste?.sessao !== 'string') return null
  return { aqui: deste.sessao === (await $.session.id()), pausado: deste.pausado !== false }
}
const gravarAutomatico = async ($: EngineInterface, pasta: string, valor: { sessao: string; pausado: boolean } | null) => {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { value, version } = await $.store.get('automatico', { isVersioned: true })
    const { [pasta]: _, ...outros } = (value ?? {}) as Record<string, unknown>
    const { isSet } = await $.store.set('automatico', valor ? { ...outros, [pasta]: valor } : outros, { ifVersion: version })
    if (isSet) return
  }
  throw new Error('não foi possível gravar o modo de execução')
}
const mudarModo = async ($: EngineInterface, pasta: string, valor: 'manual' | 'ligar' | 'pausar' | 'retomar') => {
  // Qualquer troca de modo interrompe a contagem e a fila na hora.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, umAUm, () => null)
  await update($, pergunta, () => null)
  await update($, ligando, () => false)
  try {
    const atual = (await $.store.get('automatico')) as Record<string, { sessao: string }> | undefined
    const sessao = valor === 'ligar' ? await $.session.id() : atual?.[pasta]?.sessao
    await gravarAutomatico($, pasta, valor === 'manual' || !sessao ? null : { sessao, pausado: valor === 'pausar' })
  } catch (e) {
    $.ui.toast(motivo(e))
  }
  const agora = await lerAutomatico($, pasta).catch(() => null)
  await update($, automatico, () => agora)
}

// Relido do disco na hora: outra sessão pode ter pausado ou desligado.
const automaticoVale = async ($: EngineInterface, pasta: string) => {
  if ((await read($, pausado)) || (await read($, semEnvio)) !== '') return false
  if (!(await lerEscolha($, 'pedirPermissao', true)) || (await lerEscolha($, 'confirmarAntes', true))) return false
  const modo = await lerAutomatico($, pasta).catch(() => null)
  return !!modo?.aqui && !modo.pausado
}

const historiar = async ($: EngineInterface, raiz: string, p: Prompt, modo: string, resultado: string) =>
  anotar(leitor($), escritor($), raiz, { hora: await agoraISO($), versao: p.titulo, hash: p.sha.slice(0, 8), modo, resultado })
    .catch(e => $.ui.toast(motivo(e)))

// Relê o prompt no disco e grava a decisão só se ele for o mesmo da tela e ninguém tiver decidido antes.
const decidir = async (
  $: EngineInterface, pasta: string, alvo: Prompt, registro: Omit<Registro, 'hora' | 'hash'>,
  aceita: (p: Prompt, todos: Prompt[], agora: number) => string,
) => {
  const raiz = await raizPermitida($, pasta)
  const versao = await versaoDoRegistro(leitor($), raiz, alvo.nome)
  const agora = await $.clock.now()
  const { itens } = await lerPrompts(leitor($), raiz, [alvo], agora, true)
  const p = itens.find(i => i.nome === alvo.nome)
  if (!p || p.sha !== alvo.sha || p.existe !== alvo.existe) throw new Error(`o arquivo da ${alvo.titulo} mudou: confira de novo`)
  const recusa = aceita(p, itens, agora)
  if (recusa) throw new Error(`${alvo.titulo} não foi alterada: ${recusa}`)
  const hash = p.existe ? p.sha.slice(0, 8) : p.registro?.hash ?? ''
  const gravou = await gravarRegistro(leitor($), escritor($), raiz, p.nome, versao, { ...registro, hora: await agoraISO($), hash })
  if (!gravou) throw new Error(`a ${alvo.titulo} já foi decidida em outra sessão`)
  return { raiz, p, seguinte: await versaoDoRegistro(leitor($), raiz, p.nome) }
}

const modoDaEscolha = (escolha: Escolha, fila: string) => (escolha === 'todos' ? `todos · fila ${fila}` : `um a um · ${fila}`)

// vez: a posição na fila, quando o envio faz parte de um lote. Devolve o motivo se o envio falhou.
const executar = async ($: EngineInterface, pasta: string, alvo: Prompt, modo: 'manual' | 'automático', vez?: { lote: string; fila: string }, escolha?: Escolha) => {
  if (!(await lerEscolha($, 'pedirPermissao', true))) throw new Error('a permissão para executar está desligada')
  // Relida do disco a cada envio: vale para todos os caminhos, inclusive os do automático.
  if (!escolha && (await lerEscolha($, 'confirmarAntes', true))) throw new Error('falta a sua escolha no painel')
  // O lote começa no clique: é a hora da escolha.
  const decisao = escolha && { escolha, escolhida: vez!.lote }
  const auto = modo === 'automático'
  // Primeiro a decisão no disco: dois chats nunca enviam o mesmo prompt.
  const { raiz, p, seguinte } = await decidir($, pasta, alvo, { estado: auto ? 'executando automaticamente' : escolha ? `aprovado (${escolha})` : 'aprovado', ...vez, ...decisao },
    (p, todos, agora) => (auto ? trava(p, todos, agora, vez?.lote) : (vez && !(escolha === 'um a um' && vez.fila === '1/1') ? p.estado === 'gerado' : podeExecutar(p)) ? '' : `estado: ${p.estado}`))
  const text = comandoDe(raiz, p)
  // Vai só o comando com o hash, nunca o texto do prompt. O consentimento só existe quando houve o clique, e um clique vale para um envio: a fila vai sem ele.
  const envio = $.prompt
    .submit(auto || (vez && escolha !== 'um a um') ? { text } : { text, consent: `Clicou em "${escolha ? 'Executar' : 'Só esta'}" no painel: ${p.titulo}` })
    .then(r => r.drop ?? '', motivo)
  // A confirmação pode nunca voltar, quando o aplicativo junta o pedido a outra mensagem.
  // O relatório no INDEX, ou o cancelamento da fila, também encerra a espera.
  let voltou = false
  const semVolta = async () => {
    while (!voltou) {
      await $.clock.sleep(PASSO)
      if (voltou) break
      if (vez && (await read($, loteAtual))?.id !== vez.lote) break
      const { itens } = await lerPrompts(leitor($), raiz, [], await $.clock.now()).catch(() => ({ itens: [] as Prompt[] }))
      if (itens.some(i => i.nome === p.nome && i.estado === 'executado')) break
    }
    return ''
  }
  const falha = await Promise.race([envio, semVolta()]).finally(() => { voltou = true })
  await update($, semEnvio, () => falha)
  const regravar = async (registro: Omit<Registro, 'hora' | 'hash'>) =>
    gravarRegistro(leitor($), escritor($), raiz, p.nome, seguinte, { ...registro, hora: await agoraISO($), hash: p.sha.slice(0, 8) })
  if (falha) {
    // Sem envio, o automático devolve o prompt ao card; o manual fica aprovado, com o comando para copiar.
    if (auto) await regravar({ estado: 'gerado', manual: true })
    falar($, [{ id: `falha|${p.nome}|${await $.clock.now()}`, texto: `Atenção: o envio da ${falado(p.nome)} falhou` }]).catch(() => undefined)
    $.ui.toast(`Não foi possível enviar a ${p.titulo} a este chat${auto ? '' : ': use "Copiar comando"'}`)
  } else if (!auto) await regravar({ estado: 'executando', ...vez, ...decisao })
  await historiar($, raiz, p, escolha ? modoDaEscolha(escolha, vez!.fila) : vez ? `${modo} · fila ${vez.fila}` : modo, falha ? 'não enviado' : 'enviado ao chat')
  return falha
}

const tentar = async ($: EngineInterface, acao: () => Promise<unknown>) => {
  try {
    await acao()
  } catch (e) {
    $.ui.toast(motivo(e))
  }
  await update($, confirmando, () => '')
  await verificarPrompts($).catch(() => undefined)
}

const descartar = ($: EngineInterface, pasta: string, alvo: Prompt) =>
  tentar($, async () => {
    const { raiz, p } = await decidir($, pasta, alvo, { estado: 'descartado' }, p =>
      esperaDecisao({ ...p, estavel: true }) || emExecucao(p) ? '' : `estado: ${p.estado}`)
    await historiar($, raiz, p, 'manual', 'descartado')
  })

const cancelarContagem = async ($: EngineInterface, pasta: string, alvo: Prompt) => {
  await update($, contagem, () => null)
  await tentar($, async () => {
    try {
      const { raiz, p } = await decidir($, pasta, alvo, { estado: 'gerado', manual: true }, p => (podeExecutar(p) ? '' : `estado: ${p.estado}`))
      await historiar($, raiz, p, 'automático', 'cancelado')
    } catch (e) {
      // Sem registrar o cancelamento, a contagem voltaria sozinha: melhor pausar.
      await mudarModo($, pasta, 'pausar')
      throw e
    }
  })
}

const copiarComando = async ($: EngineInterface, pasta: string, alvo: Prompt, surface: Parameters<EngineInterface['ui']['copy']>[0]['surface']) => {
  try {
    const raiz = await raizPermitida($, pasta)
    const { isCopied } = await $.ui.copy({ text: comandoDe(raiz, alvo), surface })
    $.ui.toast(isCopied ? 'Comando copiado' : 'Não foi possível copiar')
  } catch (e) {
    $.ui.toast(`Não foi possível copiar: ${motivo(e)}`)
  }
}

let contando = false
const contar = async ($: EngineInterface, pasta: string, alvo: Prompt) => {
  if (contando) return
  contando = true
  try {
    await update($, contagem, () => ({ nome: alvo.nome, sha: alvo.sha, falta: SEGUNDOS }))
    for (let falta = SEGUNDOS - 1; falta >= 0; falta--) {
      await $.clock.sleep(1_000)
      // Cancelar, pausar ou trocar de modo apaga a contagem; nada aqui a recria.
      if ((await read($, contagem))?.sha !== alvo.sha || !(await automaticoVale($, pasta))) return
      await update($, contagem, c => c && { ...c, falta })
    }
    if (!(await read($, contagem))) return
    await executar($, pasta, alvo, 'automático')
  } catch (e) {
    $.ui.toast(motivo(e))
  } finally {
    contando = false
    await update($, contagem, () => null)
    await verificarPrompts($).catch(() => undefined)
  }
}

// Envia os prompts da fila em ordem, cada um como mensagem própria; a sessão ocupada os enfileira.
// Apagar ou trocar o lote (Cancelar, Pausar, troca de modo) impede o próximo envio.
const enfileirar = async ($: EngineInterface, pasta: string, itens: Prompt[], auto: boolean, escolha?: 'todos') => {
  if (contando) return
  contando = true
  const id = await agoraISO($)
  const segue = async () =>
    (await read($, loteAtual))?.id === id && !(await read($, pausado)) && (!!escolha || (await lerEscolha($, 'filaPrompts', false))) &&
    (auto ? await automaticoVale($, pasta) : await lerEscolha($, 'pedirPermissao', true))
  const pulados: string[] = []
  try {
    await update($, avisoFila, () => '')
    await update($, loteAtual, () => ({ id, auto, itens, falta: auto ? SEGUNDOS : 0 }))
    for (let falta = SEGUNDOS - 1; auto && falta >= 0; falta--) {
      await $.clock.sleep(1_000)
      if (!(await segue())) return
      await update($, loteAtual, l => l && { ...l, falta })
    }
    for (const [i, alvo] of itens.entries()) {
      // Um por segundo: mantém a ordem e dá tempo de cancelar.
      if (i > 0) await $.clock.sleep(1_000)
      if (!(await segue())) return
      const vez = { lote: id, fila: `${i + 1}/${itens.length}` }
      try {
        const falha = await executar($, pasta, alvo, auto ? 'automático' : 'manual', vez, escolha)
        if (falha) {
          await update($, avisoFila, () => `Fila parada na ${alvo.titulo}: o envio falhou. As seguintes não foram enviadas.`)
          return
        }
      } catch (e) {
        // Mudou, sumiu ou já foi decidido: pula só este.
        pulados.push(alvo.titulo)
        await historiar($, await raizPermitida($, pasta), alvo, escolha ? modoDaEscolha(escolha, vez.fila) : `${auto ? 'automático' : 'manual'} · fila ${vez.fila}`, `pulado: ${motivo(e)}`)
      }
      await verificarPrompts($).catch(() => undefined)
    }
  } catch (e) {
    $.ui.toast(motivo(e))
  } finally {
    contando = false
    if (pulados.length > 0) await update($, avisoFila, a => [`Fila: ${pulados.join(', ')} não foi enviada, porque mudou ou já foi decidida.`, a].filter(Boolean).join(' '))
    await update($, loteAtual, l => (l?.id === id ? null : l))
    await verificarPrompts($).catch(() => undefined)
  }
}

// ---- Escolha do usuário, com a confirmação ligada ----

const executarTodos = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, pergunta, () => null)
  await enfileirar($, pasta, itens, false, 'todos')
}
const executarUnico = ($: EngineInterface, pasta: string, alvo: Prompt) =>
  tentar($, async () => executar($, pasta, alvo, 'manual', { lote: await agoraISO($), fila: '1/1' }, 'um a um'))

const conferirUm = async ($: EngineInterface, itens: Prompt[]) => {
  const antes = await read($, umAUm)
  if (!antes) return
  const { u, pulados } = avancarUm(antes, itens)
  if (u?.pos === antes.pos && u.envio === antes.envio) return
  if (pulados.length > 0) await update($, avisoFila, () => `Um a um: ${pulados.join(', ')} ficou de fora, porque mudou ou já foi decidida.`)
  const proximo = u && u.pos !== antes.pos ? u.itens[u.pos] : undefined
  if (proximo) falar($, [{ id: `um|${u!.id}|${u!.pos}`, texto: `Próxima: ${falado(proximo.nome)}. Aguardando a sua confirmação` }]).catch(() => undefined)
  await update($, umAUm, atual => (atual?.id === antes.id && atual.pos === antes.pos && atual.envio === antes.envio ? u : atual))
}
const executarUm = async ($: EngineInterface, pasta: string) => {
  const u = await read($, umAUm)
  const alvo = u?.itens[u.pos]
  if (!u || !alvo || u.envio) return
  const passar = (envio: 'indo' | 'sim' | '', pos = u.pos) => update($, umAUm, a => (a?.id === u.id && a.pos === u.pos ? { ...a, pos, envio } : a))
  await passar('indo')
  await update($, avisoFila, () => '')
  try {
    const falha = await executar($, pasta, alvo, 'manual', { lote: u.id, fila: `${u.pos + 1}/${u.itens.length}` }, 'um a um')
    if (falha) await update($, avisoFila, () => `Um a um: o envio da ${alvo.titulo} falhou.`)
    await passar(falha ? '' : 'sim', falha ? u.pos + 1 : u.pos)
  } catch (e) {
    // Mudou ou já foi decidido: não envia e passa ao próximo, que também espera a confirmação.
    await update($, avisoFila, () => `Um a um: ${motivo(e)}`)
    await passar('', u.pos + 1)
  }
  await verificarPrompts($).catch(() => undefined)
}
const pularUm = async ($: EngineInterface) => {
  await update($, umAUm, u => (!u || u.envio ? u : u.pos + 1 < u.itens.length ? { ...u, pos: u.pos + 1 } : null))
  await verificarPrompts($).catch(() => undefined)
}
const descartarTodos = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, pergunta, () => null)
  for (const p of itens) await descartar($, pasta, p)
}

// "Todas": envia as pendentes e liga o automático neste chat, para as próximas não perguntarem.
const executarTodas = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, confirmando, () => '')
  await ligarFila($, true)
  await mudarModo($, pasta, 'ligar')
  await enfileirar($, pasta, itens, false)
}

const cancelarFila = async ($: EngineInterface, pasta: string) => {
  const lote = await read($, loteAtual)
  await update($, loteAtual, () => null)
  if (!lote?.auto) return
  // Sem registrar, o automático contaria de novo os que não foram enviados.
  try {
    const { itens } = await lerPrompts(leitor($), await raizPermitida($, pasta), [], await $.clock.now())
    for (const alvo of lote.itens.filter(l => itens.some(p => p.nome === l.nome && p.sha === l.sha && p.estado === 'gerado'))) {
      const { raiz, p } = await decidir($, pasta, alvo, { estado: 'gerado', manual: true }, p => (podeExecutar(p) ? '' : `estado: ${p.estado}`))
      await historiar($, raiz, p, 'automático · fila', 'cancelado')
    }
  } catch (e) {
    await mudarModo($, pasta, 'pausar')
    $.ui.toast(motivo(e))
  }
  await verificarPrompts($).catch(() => undefined)
}

// Entrada discreta do card: três tons de borda, uma vez só.
const acender = async ($: EngineInterface) => {
  for (const nivel of [0, 1, 2]) {
    await update($, brilho, () => nivel)
    await $.clock.sleep(140)
  }
}

const verificarPrompts = async ($: EngineInterface) => {
  const antes = await read($, prompts)
  const [projeto] = await lerConfig($).catch(() => [])
  if (!projeto) return
  const { pasta, rotulo } = projeto
  const pede = await read($, pedirPermissao)
  let depois: Prompts
  const agora = await $.clock.now()
  try {
    const raiz = await raizDaPasta(leitor($), pasta)
    const { itens, historico, lendo } = raiz ? await lerPrompts(leitor($), raiz, antes.itens, agora) : { itens: [], historico: [], lendo: null }
    for (const p of itens) {
      // Sem o registro da descoberta, um arquivo apagado sumiria sem deixar rastro.
      if (!raiz || p.registro || !p.estavel || !['gerado', 'antigo'].includes(p.estado)) continue
      const registro: Registro = { estado: 'gerado', hora: await agoraISO($), hash: p.sha.slice(0, 8) }
      if (await gravarRegistro(leitor($), escritor($), raiz, p.nome, 0, registro).catch(() => false)) p.registro = registro
    }
    depois = { pasta, erro: '', itens, historico, lendo }
  } catch (e) {
    depois = { ...antes, pasta, erro: motivo(e) }
  }
  // Com algo no termômetro, redesenha a cada passo.
  if (filaNoDisco(depois.itens, agora) || filaNoDisco(antes.itens, agora - PASSO)) await update($, pulso, () => agora)
  if (JSON.stringify(antes) !== JSON.stringify(depois)) await update($, prompts, () => depois)
  if (!depois.erro) await conferirUm($, depois.itens)
  // Na primeira verificação tudo parece novo: não fala.
  if (!depois.erro && antes.pasta === pasta) {
    const trabalhando = !!(await read($, sessoes))?.some(s => s.situacao === 'trabalhando')
    falar($, falasDosPrompts(antes, depois, agora, trabalhando).filter(f => pede || !f.novo)).catch(() => undefined)
  }
  if (depois.erro || !pede) return
  const chegaram = depois.itens.filter(
    p => esperaDecisao(p) && !antes.itens.some(a => a.nome === p.nome && a.sha === p.sha && a.estado === p.estado),
  )
  const primeira = antes.pasta !== pasta
  if (chegaram.length > 0) {
    // "Depois" vale até o próximo aviso.
    await update($, adiados, () => [])
    acender($).catch(() => undefined)
    if (!primeira && (await read($, avisar)) && (await read($, avisosCards)))
      $.ui.toast(`${rotulo}: ${chegaram.slice(0, 3).map(p => p.titulo).join(', ')} aguardando sua decisão`)
  }
  if (contando || !(await automaticoVale($, pasta))) return
  if (await lerEscolha($, 'filaPrompts', false)) {
    // Espera quem ainda está sendo gravado, para ir tudo no mesmo lote.
    if (depois.itens.some(p => p.estado === 'gerado' && !p.estavel)) return
    const prontos = depois.itens.filter(p => trava(p, depois.itens, agora) === '').slice(0, LIMITE_LOTE)
    if (prontos.length > 0) enfileirar($, pasta, prontos, true).catch(() => undefined)
    return
  }
  const pronto = depois.itens.find(p => trava(p, depois.itens, agora) === '')
  if (pronto) contar($, pasta, pronto).catch(() => undefined)
}

// ---- Leitura pedida a este chat: por clique ou, com a chave ligada aqui, ao chegar um relatório ----

const pedirLeitura = async ($: EngineInterface, pasta: string, item: Item, clique: boolean) => {
  try {
    if (!podePedirLeitura(item.nome)) throw new Error('nome de arquivo fora do padrão')
    const raiz = await raizPermitida($, pasta)
    const hora = await $.clock.now()
    const antes = ((await $.store.get('leiturasPedidas')) ?? {}) as Pedidas
    const depois = { ...Object.fromEntries(Object.entries(antes).filter(([, p]) => hora - p.hora < 2 * DIA)), [chave(pasta, item.nome)]: { mtimeMs: item.mtimeMs, hora } }
    // Primeiro o registro: sem ele, o mesmo pedido se repetiria a cada verificação.
    await $.store.set('leiturasPedidas', depois)
    await update($, pedidas, () => depois)
    const text = pedidoDeLeitura(raiz, leiturasDe(pasta), item.nome)
    const falha = await $.prompt
      .submit(clique ? { text, consent: `Clicou em "Ler agora" no painel: ${item.titulo}` } : { text })
      .then(r => r.drop ?? '', motivo)
    if (falha) $.ui.toast(`Não foi possível pedir a leitura da ${item.titulo}: ${falha}`)
  } catch (e) {
    $.ui.toast(`Não foi possível pedir a leitura: ${motivo(e)}`)
  }
}

const lerLeitor = async ($: EngineInterface, pasta: string) => {
  const sessao = ((await $.store.get('leitor')) as Record<string, unknown> | undefined)?.[pasta]
  return typeof sessao !== 'string' ? '' : sessao === (await $.session.id()) ? 'aqui' : 'outro'
}
const mudarLeitor = async ($: EngineInterface, pasta: string, ligar: boolean) => {
  try {
    const { [pasta]: _, ...outros } = ((await $.store.get('leitor')) ?? {}) as Record<string, unknown>
    await $.store.set('leitor', ligar ? { ...outros, [pasta]: await $.session.id() } : outros)
  } catch (e) {
    $.ui.toast(motivo(e))
  }
  await verificarLeitor($)
}

const verificarLeitor = async ($: EngineInterface) => {
  const [config] = await lerConfig($).catch(() => [])
  if (!config) return
  // Escolha ilegível conta como desligada.
  const onde = await lerLeitor($, config.pasta).catch(() => '' as const)
  if (onde !== (await read($, leitorAuto))) await update($, leitorAuto, () => onde)
  const feitas = (await $.store.get('leiturasPedidas').catch(() => undefined)) as Pedidas | undefined
  if (JSON.stringify(feitas ?? {}) !== JSON.stringify(await read($, pedidas))) await update($, pedidas, () => feitas ?? {})
  if (onde !== 'aqui' || !(await read($, mostrarLeitura))) return
  const agora = await $.clock.now()
  const { lendo } = await read($, prompts)
  if (lendo && agora - lendo.mtimeMs <= LEITURA_ANTIGA) return
  const abertos = recentes((await read($, painel)).projetos.filter(p => p.pasta === config.pasta && p.leituras === ''), agora)
    .flatMap(p => p.itens).filter(i => emAberto(i) && podePedirLeitura(i.nome))
  const pedida = (i: Item) => {
    const p = feitas?.[chave(config.pasta, i.nome)]
    return p?.mtimeMs === i.mtimeMs ? p : undefined
  }
  // Com a execução neste chat, a leitura espera: juntos, os dois pedidos chegam numa mensagem só.
  const executando = ((await read($, automatico))?.aqui || (await read($, umAUm))?.envio) && (await read($, prompts)).itens.some(p => emExecucao(p) && agora - Date.parse(p.registro?.hora ?? '') <= LEITURA_ANTIGA)
  if (contando || executando) return
  // Uma leitura por vez, e cada versão do arquivo é pedida uma vez só.
  if (abertos.some(i => agora - (pedida(i)?.hora ?? 0) <= LEITURA_ANTIGA)) return
  const proximo = abertos.filter(i => !pedida(i) && agora - i.mtimeMs >= 10_000).sort((a, b) => a.quando - b.quando)[0]
  if (proximo) pedirLeitura($, config.pasta, proximo, false).catch(() => undefined)
}

let ocupado = false
let iniciado = false

const rodada = async ($: EngineInterface) => {
  if (ocupado || (await read($, pausado))) return
  ocupado = true
  try {
    // A escolha é uma só: outra sessão pode ter ligado ou desligado.
    await lerPreferencias($, false)
    await verificarSessoes($)
    await verificar($)
    await verificarPrompts($)
    await verificarLeitor($)
  } finally {
    ocupado = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if (!iniciado) {
      iniciado = true
      for (const name of COMANDOS)
        // Um nome já usado por outro plugin não pode impedir o painel de abrir.
        await $.command.register({ name, description: 'Abrir o painel de relatórios de execução' }).catch(() => undefined)
      // Lida só ao carregar: é a versão que está rodando neste chat, não a que está no disco.
      const manifesto = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).then(t => JSON.parse(t) as { version?: unknown }, () => null)
      await update($, versao, () => (typeof manifesto?.version === 'string' ? manifesto.version : ''))
      // Ao recarregar, quem contava ou enviava não existe mais: a fila guardada ficaria presa na tela.
      await update($, contagem, () => null)
      await update($, loteAtual, () => null)
      await update($, umAUm, u => (u?.envio === 'indo' ? { ...u, envio: 'sim' as const } : u))
      await lerPreferencias($, true)
      await rodada($)
      $.clock.every(PASSO, () => rodada($))
      void abrir($)
    }
    return next(e)
  })

  for (const command of COMANDOS)
    on('command.run', { command }, async $ => {
      await abrir($)
      const { erro, projetos: todos } = await read($, painel)
      const projetos = recentes(todos, await $.clock.now())
      const novos = contarNovos(projetos, await read($, vistos)).length
      const mostra = await read($, mostrarLeitura)
      const resumo = projetos.map(p => {
        const { abertos, textoReabertos } = contarCiclo(p.itens)
        const ciclo = !mostra ? '' : p.leituras ? `, leituras: ${p.leituras}` : `, ${abertos} em aberto, ${textoReabertos}`
        return `${p.rotulo}: ${p.situacao}, ${p.itens.length} relatórios de hoje e ontem${ciclo}`
      })
      const agora = ((await read($, sessoes)) ?? []).map(s => `${s.projeto} (${s.programa}): ${s.situacao}`)
      const avisos = `Avisos na tela: ${(await read($, avisar)) ? 'ligados' : 'desligados'}`
      const v = await read($, versao)
      return { text: [erro, v && `Versão do mod: ${v}`, ...resumo, `${novos} não vistos`, avisos, 'Sessões agora:', ...agora].filter(Boolean).join('\n') }
    })

  // O sensor do Claude Desktop conta se a pessoa pediu menos movimento.
  on('ui.message', { element: 'sensor' }, async ($, e, next) => {
    const valor = (e.data as { reduzido?: unknown } | null)?.reduzido === true
    if (valor !== (await read($, reduzido))) await update($, reduzido, () => valor)
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const tabela = $.ui.resolve(e)
    const { Box, Text } = tabela
    // No Claude Desktop o botão nativo segue o tema do aplicativo e some no fundo escuro: aqui ele é uma pílula desenhada.
    // O terminal não desenha SVG, embora a tabela dele traga o nome.
    const Desenho = e.surface !== 'terminal' && 'Svg' in tabela ? tabela.Svg : null
    const Svg = e.surface === 'desktop' ? Desenho : null
    const Button = ({ tom, ...props }: ButtonProps & { tom?: Tom; children?: unknown }) => {
      const texto = [props.children].flat(9).filter(c => typeof c === 'string' || typeof c === 'number').join('') || props.label
      if (!Svg || props.plain || !texto) return tabela.Button(props as never)
      return tabela.Button({
        ...props,
        plain: true,
        label: props.label ?? texto,
        children: <Svg {...pilula(texto, tom ?? (props.variant === 'primary' ? 'principal' : 'neutro'))} alt={texto} />,
      } as never)
    }
    // O VS Code e o celular desenham só o rótulo do botão, sem o que há dentro dele.
    const soRotulo = e.surface === 'vscode' || e.surface === 'mobile'
    const mostra = await read($, mostrarLeitura)
    const escolhido = await read($, aberto)

    const compacta = await read($, compacto)
    // Peças comuns às duas telas.
    const tela = (conteudo: RenderChildren) => compacta
      ? <Box flexDirection="column" gap={RENTE} backgroundColor={TEMA.fundo} paddingX={0.5} paddingY={RENTE}>{conteudo}</Box>
      : <Box flexDirection="column" gap={1} backgroundColor={TEMA.fundo} padding={1}>{conteudo}</Box>
    // Sem paddingY, a borda acrescenta o preenchimento padrão do aplicativo em cima e embaixo.
    const cartao = (borda: string, conteudo: RenderChildren, fundo = TEMA.cartao) => compacta
      ? <Box flexDirection="column" borderStyle="round" borderColor={borda} backgroundColor={fundo} paddingX={0.75} paddingY={0}>{conteudo}</Box>
      : <Box flexDirection="column" borderStyle="round" borderColor={borda} backgroundColor={TEMA.cartao} paddingX={1}>{conteudo}</Box>
    // Texto longo ao passar o mouse. O VS Code não tem esse recurso: lá fica só o texto curto (o longo está no README).
    const dica = (key: string, curto: RenderChildren, longo: string) => (
      <Box key={`dica-${key}`} position="relative" flexShrink={1} minWidth={0}>
        {curto}
        <Box position="absolute" top={1.4} left={0} width={44} display="none" hover={{ display: 'flex' }} borderStyle="round" borderColor={AZUL.borda} backgroundColor={TEMA.cartao} paddingX={1} paddingY={RENTE}>
          <Text color={TEMA.texto} size="caption">{longo}</Text>
        </Box>
      </Box>
    )
    const etiqueta = (fundo: string, texto: string) => (
      <Box backgroundColor={fundo} paddingX={1} flexShrink={0}>
        <Text color="#FFFFFF" size="caption" weight="semibold">{texto}</Text>
      </Box>
    )
    const titulo = (texto: string) => <Text color={TEMA.suave} size="caption" weight="semibold">{texto}</Text>
    // prompt → execução → leitura → fechado, com o passo atual realçado.
    const ciclo = ({ atual, reaberto }: PassoDoCiclo) => (
      <Box columnGap={1} rowGap={compacta ? 0 : 1} flexWrap={compacta ? 'nowrap' : 'wrap'} flexShrink={compacta ? 0 : 1} alignItems="center">
        {PASSOS.map((nome, i) => {
          const cor = nome === 'Leitura' ? LARANJA : nome === 'Fechado' ? VERDE : AZUL
          if (i === atual) return etiqueta(reaberto ? VERMELHO.faixa : cor.faixa, `${i === 3 ? '✓' : reaberto ? '✗' : '●'} ${nome}`)
          // O VS Code ignora o tamanho da letra: no compacto, só o passo atual leva o nome, para caber na linha.
          return <Text size="caption" color={i < atual ? cor.texto : TEMA.suave}>{`${i < atual ? '✓' : '○'}${compacta && soRotulo ? '' : ` ${nome}`}`}</Text>
        })}
      </Box>
    )

    const { pasta, erro: erroPrompts, itens: gerados, historico, lendo } = await read($, prompts)
    await read($, pulso)
    const agora = await $.clock.now()
    const anima = (await read($, animacoes)) && !(await read($, reduzido))
    // O terminal não desenha SVG: lá fica só o texto ao lado.
    const icone = (qual: typeof CUBO, vivo: boolean, lado: number, alt: string) =>
      Desenho && (
        <Box flexShrink={0}><Desenho source={vivo && anima ? qual.animado : qual.parado} alt={alt} width={lado} height={lado} /></Box>
      )
    const decorrido = (desde: number) => {
      const min = Math.floor((agora - desde) / 60_000)
      return min < 1 ? (compacta ? '<1 min' : 'menos de 1 min') : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`
    }
    const emExibicao = await read($, exibindo)
    const exibe = (nome: string) => (emExibicao[nome] ?? 0) > agora
    // Durante o tempo mínimo de "lendo…", a leitura recém-gravada ainda conta como aberta.
    const { erro, projetos: gravados } = await read($, painel)
    const todos = gravados.map(p => ({ ...p, itens: p.itens.map(i => (exibe(i.nome) ? { ...i, leitura: null } : i)) }))
    const jaPedidas = await read($, pedidas)
    const olhar = (jaVisto: boolean) => (
      <Box gap="xs" flexWrap="nowrap" flexShrink={0} alignItems="center">
        {Desenho && <Desenho source={jaVisto ? OLHO.aberto : OLHO.fechado} alt={jaVisto ? 'Olho aberto' : 'Olho fechado'} width={compacta ? 16 : 18} height={compacta ? 16 : 18} />}
        <Text color={jaVisto ? TEMA.suave : AMARELO} weight={jaVisto ? 'regular' : 'semibold'} size="caption">{jaVisto ? 'visto' : 'não visto'}</Text>
      </Box>
    )
    const abrirRelatorio = async (pasta: string, item: Item) => {
      const alvo = { pasta, nome: item.nome }
      await update($, aberto, () => alvo)
      // Só conta como visto o que abriu de fato.
      const abriu = await carregar($, alvo).then(() => true, () => false)
      if (abriu) await marcar($, [{ pasta, item }])
    }
    const abertos = todos.flatMap(p => p.itens).filter(emAberto)
    const pedidaDe = (i: Item) => todos.flatMap(p => {
      const p1 = p.itens.includes(i) ? jaPedidas[chave(p.pasta, i.nome)] : undefined
      return p1?.mtimeMs === i.mtimeMs && agora - p1.hora <= LEITURA_ANTIGA ? [p1.hora] : []
    })[0]
    const leitorTrabalha = ((await read($, sessoes)) ?? []).some(s => s.programa === 'Claude Desktop' && s.situacao === 'trabalhando')
    const sendoLido = lendo && abertos.find(i => versaoDe(i.nome) === lendo.versao)
    // Uma animação de leitura por vez: a do relatório sendo lido ou a do aberto mais recente.
    const leituraViva = sendoLido ?? abertos[0]
    const situacaoDaLeitura = (i: Item) => {
      if (i.leitura) {
        const idade = agora - i.leitura.mtimeMs
        return idade >= 0 && idade < LEITURA_BREVE ? { texto: 'leitura gravada ✓', vivo: false } : null
      }
      if (exibe(i.nome)) return { texto: 'Claude Desktop lendo…', vivo: true }
      const pedida = pedidaDe(i)
      if (i !== sendoLido && pedida !== undefined)
        return leitorTrabalha ? { texto: `Claude Desktop lendo… · ${decorrido(pedida)}`, vivo: true } : { texto: 'leitura pedida', vivo: false }
      if (i !== sendoLido && i.nome !== sendoLido?.nome) return { texto: 'aguardando leitura', vivo: !sendoLido && i.nome === leituraViva?.nome }
      if (agora - lendo!.mtimeMs > LEITURA_ANTIGA) return { texto: 'leitura pendente', vivo: false }
      return { texto: `Claude Desktop lendo… · ${decorrido(lendo!.inicio)}`, vivo: true }
    }

    if (escolhido) {
      const lido = await carregar($, escolhido).catch(e => ({ falha: motivo(e) }))
      const item = todos
        .find(p => p.pasta === escolhido.pasta)?.itens.find(i => i.nome === escolhido.nome)
      const leitura = mostra && !exibe(escolhido.nome) ? await carregarLeitura($, escolhido).catch(e => ({ falha: motivo(e) })) : null
      const textoLeitura = leitura && 'texto' in leitura ? leitura.texto.slice(0, LIMITE_TELA_LEITURA) : ''
      const espaco = LIMITE_TELA - textoLeitura.length
      const passo = mostra && item ? passoDoItem(item) : null
      const hora = (ms: number) => data(ms, { timeStyle: 'short' })
      const horaDaLeitura = (ms: number) => {
        if (!ms) return 'leitura sem horário'
        const outroDia = item && diaDe(ms) !== diaDe(item.quando)
        return `leitura ${outroDia ? `em ${data(ms, { day: '2-digit', month: '2-digit' })} ` : ''}às ${hora(ms)}`
      }
      const copiar = async (surface: typeof e.surface, qual: 'Relatório copiado' | 'Leitura copiada') => {
        try {
          const lido = await (qual === 'Relatório copiado' ? carregar($, escolhido) : carregarLeitura($, escolhido))
          if (!lido) throw new Error('a leitura não existe mais')
          const { isCopied } = await $.ui.copy({ text: lido.texto, surface })
          $.ui.toast(!isCopied ? 'Não foi possível copiar' : lido.cortado ? `${qual}, só o começo: o arquivo é grande demais` : qual)
        } catch (falha) {
          $.ui.toast(`Não foi possível copiar: ${motivo(falha)}`)
        }
      }
      return tela([
        <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
          <Button key="voltar" onPress={() => update($, aberto, () => null)}>← Voltar</Button>
          <Box gap={1} flexWrap="nowrap">
            {textoLeitura !== '' && <Button key="copiar-leitura" onPress={p => copiar(p.surface, 'Leitura copiada')}>Copiar leitura</Button>}
            <Button key="copiar" variant="primary" onPress={p => copiar(p.surface, 'Relatório copiado')}>Copiar relatório</Button>
          </Box>
        </Box>,
        cartao(TEMA.linha, [
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Text color={TEMA.texto} weight="semibold">{item?.titulo ?? escolhido.nome}</Text>
            {item && (
              <Text color={TEMA.suave} tabular size="footnote">
                <Text color={COR[item.selo]}>{CURTO[item.selo]}</Text>
                <Text color={TEMA.suave}>{` · ${data(item.quando, { dateStyle: 'short', timeStyle: 'short' })}`}</Text>
              </Text>
            )}
          </Box>,
          passo && ciclo(passo),
          item && (item.commits || item.detalhe) && (
            <Text color={TEMA.suave} size="caption">{[item.commits, item.detalhe].filter(Boolean).join(' · ')}</Text>
          ),
          mostra && item && !(leitura && 'falha' in leitura) && (
            <Text color={TEMA.suave} size="caption">
              <Text color={TEMA.suave}>{`Ciclo: execução gravada às ${hora(item.quando)} · ${leitura ? horaDaLeitura(leitura.quando) : 'aguardando leitura'} · `}</Text>
              <Text weight="semibold" color={leitura ? COR_CICLO[leitura.ciclo] : TEMA.texto}>{leitura ? CICLO_LONGO[leitura.ciclo] : 'ABERTO'}</Text>
            </Text>
          ),
        ]),
        passo && item && !leitura && item.leitura === null && cartao(LARANJA.borda, (
          <Box gap={1} flexWrap="nowrap" alignItems="center">
            {icone(LIVRO, situacaoDaLeitura(item)!.vivo, compacta ? 20 : 44, 'Livro com lupa')}
            <Box flexGrow={1}><Text color={LARANJA.texto} size="footnote" weight="semibold">{situacaoDaLeitura(item)!.texto}</Text></Box>
            {!situacaoDaLeitura(item)!.texto.includes('lendo') && podePedirLeitura(item.nome) && (
              pedidaDe(item) !== undefined
                ? <Text color={TEMA.suave} size="caption">{`às ${hora(pedidaDe(item)!)}`}</Text>
                : <Button key="ler-agora" variant="primary" onPress={() => pedirLeitura($, escolhido.pasta, item, true)}>Ler agora</Button>
            )}
          </Box>
        )),
        leitura && cartao(LARANJA.borda, [
          <Box backgroundColor={LARANJA.faixa} paddingX={1} marginBottom={compacta ? RENTE : 1}>
            <Text color="#FFFFFF" size="footnote" weight="semibold">Leitura do Claude Desktop</Text>
          </Box>,
          'falha' in leitura ? (
            <Text color={VERMELHO.texto} size="footnote">Não foi possível abrir a leitura: {leitura.falha}</Text>
          ) : (
            <Box flexDirection="column">
              {(leitura.cortado || leitura.texto.length > LIMITE_TELA_LEITURA) && <Text color={AMARELO} size="footnote">Leitura grande: a tela mostra só o começo.</Text>}
              <Text color={TEMA.texto} size="footnote">{textoLeitura}</Text>
            </Box>
          ),
        ]),
        'falha' in lido ? (
          <Text color={VERMELHO.texto}>Não foi possível abrir: {lido.falha}</Text>
        ) : cartao(AZUL.borda, [
          <Box backgroundColor={AZUL.faixa} paddingX={1} marginBottom={compacta ? RENTE : 1}>
            <Text color="#FFFFFF" size="footnote" weight="semibold">{`Relatório da execução · ${item?.titulo ?? escolhido.nome}`}</Text>
          </Box>,
          (lido.cortado || lido.texto.length > espaco) && <Text color={AMARELO} size="footnote">Relatório grande: a tela mostra só o começo.</Text>,
          <Text color={TEMA.texto} mono size="footnote">{lido.texto.slice(0, espaco) || '(arquivo vazio)'}</Text>,
        ]),
      ])
    }

    const abertas = await read($, sessoes)
    const lidos = await read($, vistos)
    const avisa = await read($, avisar)
    const parado = await read($, pausado)
    const procura = await read($, busca)
    const escolhaPeriodo = await read($, periodo)
    // Pesquisa ou outra data: procura em tudo, fechados inclusive.
    const padrao = escolhaPeriodo === 'recentes' && procura.trim() === ''
    const vale = noPeriodo(!padrao && escolhaPeriodo === 'recentes' ? 'todas' : escolhaPeriodo, agora)
    const bate = combina(procura)
    const filtra = mostra && (await read($, soAbertos))
    // Os contadores valem para o período na tela, com ou sem o filtro.
    const doPeriodo = todos.map(p => ({ ...p, itens: p.itens.filter(i => vale(i.quando) && bate(i.titulo)) }))
    const projetos = padrao && filtra ? pendentes(doPeriodo, agora) : doPeriodo
    const total = (lista: Projeto[]) => lista.reduce((n, p) => n + p.itens.length, 0)
    const novos = contarNovos(projetos, lidos)
    const verificado = Math.max(0, ...todos.map(p => p.verificadoEm))
    const mudarLeitura = async (novo: boolean) => {
      await ligarLeitura($, novo)
      await rodada($)
    }
    const restaurar = async () => {
      await ligarFiltro($, false)
      await mudarLeitura(true)
    }
    const quando = (ms: number) => {
      const hora = data(ms, { timeStyle: 'short' })
      if (diaDe(ms) === diaDe(agora)) return hora
      return diaDe(ms) === diaDe(agora - DIA) ? `ontem ${hora}` : `${data(ms, { day: '2-digit', month: '2-digit' })} ${hora}`
    }

    // ---- Prompts ----
    const mostraVs = await read($, mostrarVscode)
    const animaLigada = await read($, animacoes)
    const verControles = await read($, controles)
    const versaoMod = await read($, versao)
    const leAqui = await read($, leitorAuto)
    const terminadas = await read($, concluidas)
    const trabalhando = abertas?.filter(s => s.situacao === 'trabalhando') ?? []
    const executor = trabalhando.find(s => s.programa === 'VS Code') ?? trabalhando[0]
    const pede = await read($, pedirPermissao)
    const avisaCards = await read($, avisosCards)
    const falaAlto = await read($, voz)
    const modo = await read($, automatico)
    const conta = await read($, contagem)
    const confirma = await read($, confirmando)
    const depois = await read($, adiados)
    const falhaEnvio = await read($, semEnvio)
    const nivel = await read($, brilho)
    const abrindoAuto = await read($, ligando)
    const chaveDe = (p: Prompt) => `${p.nome}|${p.sha}|${p.estado}`
    const fila = pede ? gerados.filter(p => esperaDecisao(p) && !depois.includes(chaveDe(p))) : []
    const comFila = await read($, filaPrompts)
    const lote = await read($, loteAtual)
    const aConfirmar = await read($, confirmaFila)
    const confirmaAntes = await read($, confirmarAntes)
    const desligaConfirma = await read($, desligandoConfirma)
    const um = await read($, umAUm)
    const questao = await read($, pergunta)
    const avisoDaFila = await read($, avisoFila)
    const pendentesAptos = fila.filter(cabeNaFila)
    const aptos = comFila && !confirmaAntes ? pendentesAptos : []
    const programa = e.surface === 'vscode' ? 'VS Code' : e.surface === 'desktop' ? 'Claude Desktop' : 'este chat'
    const deFora = comFila && !confirmaAntes ? fila.filter(p => !cabeNaFila(p)) : []
    // Durante a contagem, o card é o do prompt que está para executar.
    const daVez = fila.find(p => p.nome === conta?.nome && p.sha === conta.sha) ?? fila[0]
    const encerrados = gerados.filter(p => p.estado === 'executado' || p.estado === 'descartado')
    const naLista = gerados.filter(p => (padrao ? !encerrados.includes(p) : vale(p.mtimeMs) && bate(p.titulo)))
    const execucoes = padrao ? historico.slice(-3) : historico.filter(v => vale(Date.parse(v.hora)) && bate(v.versao))
    const antigos = total(todos) - total(projetos) + encerrados.length
    const achados = total(projetos) + naLista.length
    const dias = [...new Set([...todos.flatMap(p => p.itens.map(i => i.quando)), ...gerados.map(p => p.mtimeMs)].sort((x, y) => y - x).map(diaDe))]
    const nomePeriodo = PERIODOS.find(p => p.value === escolhaPeriodo)?.label ?? escolhaPeriodo
    // Tudo numa linha: a caixa de largura fixa encolhe o campo, que filtra enquanto se digita (sem botão).
    const filtros = (
      <Box gap={1} flexWrap={e.surface === 'terminal' ? 'wrap' : 'nowrap'} alignItems="center">
        {'Input' in tabela && (
          <Box width={16} flexShrink={1} minWidth={0} borderStyle="round" borderColor={TEMA.suave} padding={0} backgroundColor="inverseText">
            <tabela.Input key="busca" value={procura} placeholder="Versão"
              onInput={v => { update($, busca, () => v.slice(0, 60)) }} onSubmit={v => { update($, busca, () => v.slice(0, 60)) }} />
          </Box>
        )}
        {'Select' in tabela && (
          <Box flexShrink={0} borderStyle="round" borderColor={TEMA.suave} padding={0} backgroundColor="inverseText">
            <tabela.Select key="periodo" value={escolhaPeriodo} onSelect={v => { update($, periodo, () => v) }}
              options={[...PERIODOS.map(({ value, label }) => ({ value, label })), ...[...new Set([...dias.slice(0, 40), ...(PERIODOS.some(p => p.value === escolhaPeriodo) ? [] : [escolhaPeriodo])])].map(d => ({ value: d, label: d }))]} />
          </Box>
        )}
        {padrao ? antigos > 0 && <Button key="anteriores" onPress={() => update($, periodo, () => 'todas')}>{`Ver todos (+${antigos})`}</Button> : (
          <Button key="anteriores" label={soRotulo ? undefined : 'Limpar filtros'} onPress={async () => { await update($, busca, () => ''); await update($, periodo, () => 'recentes') }}>Limpar</Button>
        )}
      </Box>
    )
    const selo = (p: Prompt) => {
      const [fundo, texto] = SELO_PROMPT[p.estado]
      return etiqueta(fundo, compacta ? texto.split(' · ')[0]!.replace('executando automaticamente', 'automático') : texto)
    }
    const existe = (p: Prompt) => (
      <Text size="caption" color={p.existe ? VERDE.texto : VERMELHO.texto}>{p.existe ? 'arquivo existe ✓' : 'sumiu ✗'}</Text>
    )
    const idade = (p: Prompt) => {
      const min = Math.max(0, Math.floor((agora - p.mtimeMs) / 60_000))
      return min < 60 ? `há ${min} min` : min < 1440 ? `há ${Math.floor(min / 60)} h` : `há ${Math.floor(min / 1440)} d`
    }
    const dados = (p: Prompt) =>
      p.existe
        ? [quando(p.mtimeMs), idade(p), `${(p.tamanho / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`, p.sha && `${compacta ? '#' : 'hash '}${p.sha.slice(0, 8)}`].filter(Boolean).join(' · ')
        : `arquivo apagado · hash ${p.registro?.hash || 'não registrado'}`
    const motivoAuto = daVez && !confirmaAntes && modo?.aqui && !modo.pausado && !conta && !lote ? trava(daVez, gerados, agora) : ''
    const alerta = daVez && ['alterado', 'inválido', 'sumiu'].includes(daVez.estado)
    const bordaCard = alerta ? VERMELHO.borda : [TEMA.linha, AZUL.faixa, AZUL.borda][nivel] ?? AZUL.borda

    const avisosDoCard = daVez && [
      daVez.motivo !== '' && <Text color={VERMELHO.texto} size="footnote">{`Não pode executar: ${daVez.motivo}.`}</Text>,
      daVez.estado === 'alterado' && <Text color={VERMELHO.texto} size="footnote">O arquivo mudou depois de aprovado. Precisa de nova aprovação.</Text>,
      daVez.estado === 'antigo' && <Text color={AMARELO} size="footnote">Mais de 24 h sem decisão.</Text>,
      motivoAuto !== '' && <Text color={TEMA.suave} size="caption">{`O automático não vai executar: ${motivoAuto}.`}</Text>,
    ]
    const botoesDoCard = daVez && [
      podeExecutar(daVez) && <Button key="executar" variant="primary" onPress={() => update($, confirmando, () => chaveDe(daVez))}>Executar</Button>,
      <Button key="depois" onPress={() => update($, adiados, a => [...a, chaveDe(daVez)])}>Depois</Button>,
      <Button key="descartar" tom="perigo" onPress={() => descartar($, pasta, daVez)}>Descartar</Button>,
    ]
    const botoesDeConfirmar = daVez && (confirmaAntes ? [
      <Button key="confirmar" variant="primary" onPress={() => executarUnico($, pasta, daVez)}>Confirmar</Button>,
      <Button key="nao-confirmar" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
    ] : [
      <Button key="confirmar" variant="primary" onPress={() => tentar($, () => executar($, pasta, daVez, 'manual'))}>Só esta</Button>,
      cabeNaFila(daVez) && <Button key="executar-todas" onPress={() => { executarTodas($, pasta, pendentesAptos.slice(0, LIMITE_LOTE)).catch(e => $.ui.toast(motivo(e))) }}>Todas, sem perguntar</Button>,
      <Button key="nao-confirmar" onPress={() => update($, confirmando, () => '')}>Voltar</Button>,
    ])
    const cancelar = daVez && <Button key="cancelar-contagem" variant="primary" onPress={() => cancelarContagem($, pasta, daVez)}>Cancelar</Button>
    // Quebra só se faltar largura, sem linha vazia no meio.
    const fileira = (conteudo: RenderChildren) => (
      <Box columnGap={1} rowGap={0} flexWrap="wrap" justifyContent="space-between" alignItems="center">{conteudo}</Box>
    )
    const juntos = (conteudo: RenderChildren) => (
      <Box gap={1} flexWrap="nowrap" flexShrink={0} alignItems="center">{conteudo}</Box>
    )

    const card = daVez && (compacta ? cartao(bordaCard, [
      fileira([
        juntos([<Text color={TEMA.texto} weight="semibold">{daVez.titulo}</Text>, selo(daVez), existe(daVez)]),
        fila.length > 1 && <Text color={TEMA.suave} tabular size="caption">{`${fila.indexOf(daVez) + 1} de ${fila.length}`}</Text>,
      ]),
      <Text color={TEMA.suave} tabular size="caption" wrap="truncate-end">{[dados(daVez), daVez.projeto].filter(Boolean).join(' · ')}</Text>,
      avisosDoCard,
      conta?.nome === daVez.nome
        ? fileira([<Text color={VIOLETA.texto} weight="semibold" tabular size="footnote">{`Executando em ${conta.falta} s`}</Text>, cancelar])
        : confirma === chaveDe(daVez) && podeExecutar(daVez)
          ? [
            fileira([<Text color={TEMA.texto} weight="semibold" size="footnote">{confirmaAntes ? `Executar ${daVez.titulo} agora? · ${programa}` : `Executar em: ${programa}`}</Text>, juntos(botoesDeConfirmar)]),
            !confirmaAntes && cabeNaFila(daVez) && <Text color={TEMA.suave} size="caption">{`Só esta: ${daVez.titulo}. Todas: ${pendentesAptos.slice(0, LIMITE_LOTE).map(p => p.titulo).join(', ')} e as próximas, sem perguntar, até você pausar.`}</Text>,
          ]
          : fileira([ciclo({ atual: 0 }), juntos(botoesDoCard)]),
    ], nivel < 2 ? TEMA.cartao : alerta ? '#2A1220' : '#0F2347') : (
      <Box flexDirection="column" backgroundColor={nivel < 2 ? TEMA.fundo : alerta ? '#2A1220' : '#0F2347'} padding={1}>
        {cartao(bordaCard, [
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Box gap={1} flexWrap="nowrap" alignItems="center">
              <Text color={TEMA.texto} weight="semibold">{daVez.titulo}</Text>
              {selo(daVez)}
            </Box>
            {fila.length > 1 && <Text color={TEMA.suave} tabular size="caption">{`${fila.indexOf(daVez) + 1} de ${fila.length}`}</Text>}
          </Box>,
          daVez.projeto !== '' && <Text color={TEMA.texto} size="footnote" wrap="truncate-end">{daVez.projeto}</Text>,
          <Box gap={1} flexWrap="wrap" alignItems="center">
            <Text color={TEMA.suave} tabular size="caption">{dados(daVez)}</Text>
            {existe(daVez)}
          </Box>,
          ciclo({ atual: 0 }),
          avisosDoCard,
          conta?.nome === daVez.nome ? (
            <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center" marginTop={1}>
              <Text color={VIOLETA.texto} weight="semibold" tabular>{`Executando em ${conta.falta} s`}</Text>
              {cancelar}
            </Box>
          ) : confirma === chaveDe(daVez) && podeExecutar(daVez) ? (
            <Box flexDirection="column" marginTop={1}>
              <Text color={TEMA.texto} weight="semibold" size="footnote">{`Confirmar execução da ${daVez.titulo}?`}</Text>
              <Text color={TEMA.suave} size="caption">{confirmaAntes ? `O pedido vai para este chat (${programa}).` : `O pedido vai para este chat (${programa}). "Todas" envia as pendentes e as próximas sem perguntar, até você pausar.`}</Text>
              <Box gap={1} flexWrap="wrap">
                {botoesDeConfirmar}
              </Box>
            </Box>
          ) : (
            <Box gap={1} flexWrap="wrap" marginTop={1}>
              {botoesDoCard}
            </Box>
          ),
        ])}
      </Box>
    ))

    // Com a confirmação ligada, dois ou mais prompts viram um card só, que espera a escolha sem prazo.
    const noLote = pendentesAptos.slice(0, LIMITE_LOTE)
    const nomes = (lista: Prompt[]) => lista.map(p => p.titulo).join(', ')
    const cedo = noLote.filter(p => antigoParaFila(p, agora))
    const ficam = fila.filter(p => !cabeNaFila(p))
    const foraDoLote = [
      ...[...new Set(ficam.map(p => p.estado))].map(m => `${nomes(ficam.filter(p => p.estado === m))} (${m === 'gerado' ? 'em gravação' : m === 'antigo' ? 'mais de 24 h' : m})`),
      ...(pendentesAptos.length > LIMITE_LOTE ? [`${pendentesAptos.length - LIMITE_LOTE} além do limite de ${LIMITE_LOTE}`] : []),
    ]
    const frase = (texto: string) => <Text color={TEMA.texto} weight="semibold" size="footnote">{texto}</Text>
    const miudo = (texto: string, cor = TEMA.suave) => <Text color={cor} size="caption">{texto}</Text>
    const doUm = um?.itens[um.pos]
    const cardUm = pede && um && doUm && cartao(bordaCard, [
      fileira([juntos([frase(`Um a um · ${um.pos + 1} de ${um.itens.length}`), miudo(programa)]), miudo('arquivo existe ✓', VERDE.texto)]),
      um.envio ? fileira([
        <Text color={AZUL.texto} size="footnote">{`${doUm.titulo} em execução${um.pos + 1 < um.itens.length ? '. A próxima aparece com o relatório.' : ''}`}</Text>,
        <Button key="um-parar" tom="perigo" onPress={() => update($, umAUm, () => null)}>Parar</Button>,
      ]) : fileira([
        frase(um.pos === 0 ? `Executar ${doUm.titulo} agora?` : `Próximo: ${doUm.titulo}`),
        juntos([
          <Button key="um-executar" variant="primary" onPress={() => executarUm($, pasta)}>Executar</Button>,
          <Button key="um-pular" onPress={() => pularUm($)}>Pular</Button>,
          <Button key="um-parar" tom="perigo" onPress={() => update($, umAUm, () => null)}>Parar</Button>,
        ]),
      ]),
      avisoDaFila !== '' && miudo(avisoDaFila, AMARELO),
    ], '#0F2347')
    const cardDoLote = noLote.length > 1 && cartao(bordaCard, [
      fileira([frase(`${noLote.length} prompts novos: ${nomes(noLote)}`), miudo('arquivo existe ✓', VERDE.texto)]),
      cedo.length > 0 && miudo(`Antigo, com mais de 10 min: ${nomes(cedo)}`, AMARELO),
      foraDoLote.length > 0 && miudo(`Ignorados: ${foraDoLote.join(', ')}`),
      questao ? fileira([
        frase(`${questao.acao === 'todos' ? 'Enviar em fila' : 'Descartar'}: ${nomes(questao.itens)}?${questao.acao === 'todos' ? ` · ${programa}` : ''}`),
        juntos([
          questao.acao === 'todos'
            ? <Button key="confirmar-todos" variant="primary" onPress={() => { executarTodos($, pasta, questao.itens).catch(e => $.ui.toast(motivo(e))) }}>Confirmar</Button>
            : <Button key="confirmar-descartar" tom="perigo" onPress={() => descartarTodos($, pasta, questao.itens)}>Descartar</Button>,
          <Button key="cancelar-pergunta" onPress={() => update($, pergunta, () => null)}>Cancelar</Button>,
        ]),
      ]) : (
        <Box columnGap={1} rowGap={0} flexWrap="wrap" alignItems="center">
          <Button key="todos" variant="primary" onPress={() => update($, pergunta, () => ({ acao: 'todos' as const, itens: noLote }))}>Executar todos (fila)</Button>
          <Button key="um-a-um" onPress={async () => { const id = await agoraISO($); await update($, avisoFila, () => ''); await update($, umAUm, () => ({ id, itens: noLote, pos: 0, envio: '' as const })) }}>Um a um</Button>
          <Button key="depois-todos" onPress={() => update($, adiados, a => [...a, ...noLote.map(chaveDe)])}>Depois</Button>
          <Button key="descartar-todos" tom="perigo" onPress={() => update($, pergunta, () => ({ acao: 'descartar' as const, itens: noLote }))}>Descartar</Button>
        </Box>
      ),
      avisoDaFila !== '' && miudo(avisoDaFila, AMARELO),
    ], '#0F2347')
    const novosNaEspera = confirmaAntes && lote ? pendentesAptos.filter(p => !lote.itens.some(i => i.nome === p.nome)) : []
    // Enquanto um lote é enviado, os que chegam esperam o próximo card.
    const cardDaVez = !confirmaAntes ? card : lote ? null : cardUm || cardDoLote || card

    const noDisco = filaNoDisco(gerados, agora)
    const andamento = lote ? { id: lote.id, itens: lote.itens, total: lote.itens.length } : noDisco
    const estadosDaFila = (andamento?.itens ?? []).map(i => {
      const p = gerados.find(g => g.nome === i.nome) ?? i
      return { titulo: p.titulo, estado: (loteDe(p) ?? '') !== andamento!.id ? 'na fila' : p.estado === 'executado' ? 'executado' : emExecucao(p) ? 'enviado' : p.estado }
    })
    // A sessão executa em ordem: o primeiro enviado sem relatório é o que está em execução.
    const emCurso = estadosDaFila.findIndex(i => i.estado === 'enviado')
    if (emCurso >= 0) estadosDaFila[emCurso]!.estado = 'executando'
    const feitos = estadosDaFila.filter(i => i.estado === 'executado').length
    const emCursoAgora = emCurso >= 0 ? gerados.find(p => p.titulo === estadosDaFila[emCurso]!.titulo) : undefined
    const comum = emCursoAgora ? tempoComum(gerados) : 0
    const curso = emCursoAgora && andamentoDe(emCursoAgora, gerados, agora, comum)
    if (curso?.fase === 'finalizando') estadosDaFila[emCurso]!.estado = 'finalizando'
    const tempo = (ms: number) => (ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60_000)} min`)
    const termo: Termometro | null = andamento && {
      total: Math.min(1, (feitos + (curso?.parte ?? 0)) / andamento.total), feitos, quantos: andamento.total,
      atual: feitos === andamento.total ? null : {
        titulo: (estadosDaFila[emCurso] ?? estadosDaFila.find(i => i.estado !== 'executado'))?.titulo ?? 'próximo', parte: curso?.parte ?? 0, fase: curso?.fase ?? 'na fila',
        tempo: !curso ? '' : `há ${tempo(curso.passou)}${!comum ? '' : curso.passou > 3 * comum ? ' · além do comum' : ` · comum ${tempo(comum)}`}`,
      },
    }
    const contaMotivos = [...new Set(deFora.map(p => p.estado))].map(m => `${deFora.filter(p => p.estado === m).length} ${m === 'gerado' ? 'em gravação' : m}`)
    if (aptos.length > LIMITE_LOTE) contaMotivos.push(`${aptos.length - LIMITE_LOTE} além do limite de ${LIMITE_LOTE}`)
    const ignorados = deFora.length + Math.max(0, aptos.length - LIMITE_LOTE)
    const cartaoDaFila = pede && (andamento || (avisoDaFila !== '' && (confirmaAntes ? !cardUm && !cardDoLote : comFila)) || (comFila && aptos.length > 0)) && cartao(modo ? VIOLETA.borda : AZUL.borda, [
      lote && lote.falta > 0 ? fileira([
        <Text color={VIOLETA.texto} weight="semibold" tabular size="footnote">{`Enfileirando ${lote.itens.length} ${lote.itens.length === 1 ? 'prompt' : 'prompts'} em ${lote.falta} s`}</Text>,
        <Button key="cancelar-fila" variant="primary" onPress={() => cancelarFila($, pasta)}>Cancelar</Button>,
      ]) : andamento && [
        fileira([
          <Text color={AZUL.texto} weight="semibold" tabular size="footnote">{!termo!.atual ? (andamento.id ? 'Fila concluída ✓' : 'Execução concluída ✓') : `${andamento.id ? 'Fila' : 'Execução'} ${Math.max(emCurso, 0) + 1} de ${andamento.total} · ${termo!.atual.titulo}`}</Text>,
          lote && <Button key="cancelar-fila" tom="perigo" onPress={() => cancelarFila($, pasta)}>Cancelar fila</Button>,
        ]),
        Desenho ? <Desenho {...termometro(termo!, anima)} /> : <Text color={AZUL.texto} size="caption">{lerTermometro(termo!)}</Text>,
        <Box columnGap={1} rowGap={0} flexWrap="wrap">
          {estadosDaFila.map(i => <Text size="caption" color={i.estado === 'executado' || i.estado === 'finalizando' ? VERDE.texto : i.estado === 'executando' ? AZUL.texto : TEMA.suave}>{`${i.titulo} ${i.estado}`}</Text>)}
        </Box>,
      ],
      novosNaEspera.length > 0 && miudo(`Aguardando sua escolha depois desta fila: ${nomes(novosNaEspera)}`),
      !lote && !modo && (aConfirmar.length > 0 ? fileira([
        <Text color={TEMA.texto} weight="semibold" size="footnote">{`Enviar em fila: ${aConfirmar.map(p => p.titulo).join(', ')}?`}</Text>,
        juntos([
          <Button key="confirmar-fila" variant="primary" onPress={async () => { await update($, confirmaFila, () => []); enfileirar($, pasta, aConfirmar, false).catch(() => undefined) }}>Confirmar</Button>,
          <Button key="desistir-fila" onPress={() => update($, confirmaFila, () => [])}>Cancelar</Button>,
        ]),
      ]) : aptos.length > 0 && fileira([
        <Text color={TEMA.suave} size="caption">Na ordem das versões</Text>,
        <Button key="enfileirar" variant="primary" onPress={() => update($, confirmaFila, () => aptos.slice(0, LIMITE_LOTE))}>{`Enfileirar todos (${Math.min(aptos.length, LIMITE_LOTE)})`}</Button>,
      ])),
      ignorados > 0 && <Text color={TEMA.suave} size="caption">{`Fora da fila: ${ignorados} (${contaMotivos.join(', ')})`}</Text>,
      avisoDaFila !== '' && !(confirmaAntes && !lote && (cardUm || cardDoLote)) && <Text color={AMARELO} size="caption">{avisoDaFila}</Text>,
    ])

    const sensor = () => {
      if (e.surface !== 'desktop') return null
      const { Client } = $.ui.resolve(e)
      return <Client key="sensor" module="./sensor.tsx" props={null} width={1} height={1} />
    }
    // "esperando você" e "desconhecida" continuam escritas; o terminal também só escreve.
    const iconeDaSessao = (s: Sessao) =>
      s.situacao === 'trabalhando' ? icone(ENGRENAGEM, true, compacta ? 18 : 22, 'trabalhando') : s.situacao === 'parada' ? icone(PAUSA, true, compacta ? 18 : 22, 'parada') : null
    const execucaoDaSessao = (s: Sessao) => {
      if (!mostraVs || s.programa !== 'VS Code') return null
      if (s.situacao === 'trabalhando') return (
        <Box gap={1} flexWrap="nowrap" alignItems="center">
          {icone(CUBO, true, compacta ? 18 : 32, 'Cubo girando')}
          <Text color={AZUL.texto} size={compacta ? 'caption' : 'footnote'} weight="semibold">{`${compacta ? '' : 'VS Code '}processando… · ${decorrido(s.desde)}`}</Text>
        </Box>
      )
      const fim = terminadas[s.id]
      return s.situacao === 'parada' && fim !== undefined && agora - fim < BREVE && (
        <Text color={VERDE.texto} size="footnote" weight="semibold">{compacta ? 'concluído ✓' : 'VS Code: concluído ✓'}</Text>
      )
    }
    const execucaoDoPrompt = (p: Prompt) => {
      const enviado = p.estado === 'executando' || p.estado === 'executando automaticamente'
      if (!mostraVs || !enviado) return null
      const inicio = Date.parse(p.registro?.hora ?? '')
      return (
        <Box gap={1} flexWrap="nowrap" alignItems="center">
          {icone(CUBO, !!executor, compacta ? 18 : 44, 'Cubo de processamento')}
          <Text color={AZUL.texto} size={compacta ? 'caption' : 'footnote'} weight="semibold">
            {`${executor ? `${executor.programa}${compacta ? '' : ' processando…'}` : compacta ? 'sem relatório' : 'aguardando relatório'}${Number.isNaN(inicio) ? '' : ` · ${decorrido(inicio)}`}`}
          </Text>
        </Box>
      )
    }

    const acoesDaLista = (p: Prompt) => p.estado !== 'alterado' && p.existe && (
      <Box gap={1} flexWrap="wrap">
        <Button key={`copiar-comando|${p.nome}`} label={soRotulo ? undefined : `Copiar comando da ${p.titulo}`} onPress={a => copiarComando($, pasta, p, a.surface)}>{compacta && soRotulo ? 'Copiar' : 'Copiar comando'}</Button>
        <Button key={`encerrar|${p.nome}`} tom="perigo" label={soRotulo ? undefined : `Descartar a ${p.titulo}`} onPress={() => descartar($, pasta, p)}>Descartar</Button>
      </Box>
    )

    const autoIndisponivel = falhaEnvio !== ''
    const seloModo: [string, string] =
      !modo || autoIndisponivel ? [AZUL.faixa, 'MODO MANUAL'] : modo.pausado ? [VERMELHO.faixa, 'AUTOMÁTICO PAUSADO'] : compacta && !modo.aqui ? [CINZA, 'OUTRO CHAT'] : [VIOLETA.faixa, 'MODO AUTOMÁTICO']
    const seloCurto: [string, string] = [seloModo[0], seloModo[1].replace(/^MODO |^AUTOMÁTICO (?=PAUSADO)/, '')]
    const [modoCurto, modoLongo] =
      autoIndisponivel ? ['indisponível', `O mod não consegue entregar o prompt à sessão (${falhaEnvio}). Uma execução manual que der certo libera de novo.`]
      : !modo ? pede ? ['pede permissão', confirmaAntes ? 'Nada executa sem a sua escolha: Executar todos ou Um a um.' : 'Nada executa sem o seu clique em Executar e na escolha: Só esta ou Todas.'] : ['permissão desligada', 'Os prompts aparecem na lista, sem card e sem botão de executar.']
      : modo.pausado ? ['nada executa', 'Nenhum prompt executa sozinho até você retomar.']
      : !modo.aqui ? ['não executa aqui', 'O automático foi ligado em outro chat; este não executa.']
      : confirmaAntes ? ['espera você', 'Nenhum prompt novo é enviado antes da sua escolha. Escolhido "Executar todos", o lote anda sozinho.']
      : ['neste chat', 'Executa sozinho neste chat, 10 s depois de avisar.']
    const linha = (nome: string, direita: RenderChildren) => (
      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
        <Box flexShrink={1} minWidth={0}><Text color={TEMA.texto} size="footnote">{nome}</Text></Box>
        <Box gap={1} flexWrap="nowrap" flexShrink={0} alignItems="center">{direita}</Box>
      </Box>
    )
    type Controle = { key: string; nome: string; curto: string; ligado: boolean; estado: string; acao: string; aoApertar: () => unknown; padrao?: boolean }
    const controle = (c: Controle) => {
      const direita = [
      c.padrao === false && <Button key={`restaurar-${c.key}`} label={soRotulo ? undefined : `Restaurar o padrão: ${c.nome}`} onPress={c.aoApertar}>Padrão</Button>,
      <Text color={c.ligado ? VERDE.texto : VERMELHO.texto} size="caption" weight="semibold">{c.estado}</Text>,
      Svg ? (
        <tabela.Button key={c.key} plain label={`${c.acao}: ${c.nome}`} onPress={c.aoApertar as () => void}>
          <Svg source={c.ligado ? CHAVE.ligada : CHAVE.desligada} alt={c.estado} width={36} height={20} />
        </tabela.Button>
      ) : <Button key={c.key} label={soRotulo ? undefined : `${c.acao}: ${c.nome}`} onPress={c.aoApertar as () => void}>{c.acao}</Button>,
      ]
      if (!compacta) return linha(c.nome, direita)
      // Duas por linha quando cabem 30 caracteres para cada uma.
      return (
        <Box gap={1} flexWrap="nowrap" flexGrow={1} minWidth={30} justifyContent="space-between" alignItems="center">
          {dica(c.key, <Text color={TEMA.texto} size="caption">{c.curto}</Text>, c.nome)}
          <Box gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center">{direita}</Box>
        </Box>
      )
    }
    const fechados = await read($, gruposFechados)
    const grupo = (nome: string, cor: string, chaves: Controle[], resto?: RenderChildren) => {
      if (!compacta) return [<Text color={cor} size="caption">{nome}</Text>, ...chaves.map(controle), resto]
      const fechado = fechados.includes(nome)
      const rotulo = `${fechado ? '▸' : '▾'} ${nome}`
      return [
        <Box flexWrap="nowrap">
          <Button key={`grupo|${nome}`} plain label={soRotulo ? rotulo : `${fechado ? 'Abrir' : 'Recolher'} ${nome}`} onPress={() => update($, gruposFechados, g => (g.includes(nome) ? g.filter(x => x !== nome) : [...g, nome]))}>
            <Text color={cor} size="caption" weight="semibold">{rotulo}</Text>
          </Button>
        </Box>,
        !fechado && <Box columnGap={2} rowGap={soRotulo ? 0 : RENTE} flexWrap="wrap">{chaves.map(controle)}</Box>,
        !fechado && resto,
      ]
    }
    const passada = execucoes.length > HISTORICO_POR_VEZ ? Math.min(await read($, historicoEm), Math.floor((execucoes.length - 1) / HISTORICO_POR_VEZ) * HISTORICO_POR_VEZ) : 0
    const naTela = [...execucoes].reverse().slice(...(compacta ? [passada, passada + HISTORICO_POR_VEZ] : [0]))
    // Selos, versão e Pausar na mesma altura; a bolinha pisca só no que está valendo.
    const marca = topo(versaoMod)
    const escala = compacta ? 30 / marca.height : 1
    const medida = (d: { width: number; height: number }) => ({ width: Math.round(d.width * escala), height: Math.round(d.height * escala) })
    const selosDoModo = ([cor, texto]: [string, string]) => {
      const selos: [string, string, boolean][] = [[cor, texto, !!modo?.aqui && !modo.pausado && !autoIndisponivel]]
      if (comFila) selos.unshift([VERDE.faixa, 'FILA', true])
      if (confirmaAntes) selos.unshift([PETROLEO, 'CONFIRMA', false])
      return (
        <Box gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center">
          {selos.map(([fundo, nome, valendo]) => {
            const desenho = seloRedondo(fundo, nome, valendo && anima ? 'pisca' : 'fixo')
            return Desenho ? <Desenho {...desenho} {...medida(desenho)} /> : etiqueta(fundo, nome)
          })}
        </Box>
      )
    }
    const nomeDoMod = Desenho
      ? <Desenho {...marca} {...medida(marca)} />
      : <Text color={TEMA.texto} weight="semibold">{`${NOME}${versaoMod && ` · v${versaoMod}`}`}</Text>
    const acaoPausar = modo?.pausado ? 'Retomar' : 'Pausar'
    const desenhoPausar = seloRedondo('#2B3D5E', acaoPausar, modo?.pausado ? 'retomar' : 'pausar')
    const aoPausar = () => mudarModo($, pasta, modo?.pausado ? 'retomar' : 'pausar')
    const botaoPausar = modo && !autoIndisponivel && (Svg
      ? <tabela.Button key="pausar-automatico" plain label={`${acaoPausar} automático`} onPress={aoPausar}><Svg {...desenhoPausar} {...medida(desenhoPausar)} /></tabela.Button>
      : <Button key="pausar-automatico" onPress={aoPausar}>{acaoPausar}</Button>
    )

    return tela([
      compacta ? cartao(TEMA.linha, [
        <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
          <Box flexWrap="nowrap" alignItems="center">{nomeDoMod}{e.surface === 'desktop' && sensor()}</Box>
          {pasta !== '' && dica('modo', <Text color={autoIndisponivel ? AMARELO : !modo ? AZUL.texto : modo.pausado ? VERMELHO.texto : VIOLETA.texto} size="caption">{modoCurto}</Text>, modoLongo!)}
        </Box>,
        pasta !== '' && (
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            {selosDoModo(seloCurto)}
            {botaoPausar}
          </Box>
        ),
      ]) : cartao(TEMA.linha,
        <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Box flexWrap="nowrap" alignItems="center">
            {nomeDoMod}
            {e.surface === 'desktop' && sensor()}
          </Box>
          {pasta !== '' && juntos([selosDoModo(seloModo), botaoPausar])}
        </Box>,
      ),
      erro !== '' && <Text color={VERMELHO.texto} size="footnote">{erro}</Text>,
      erroPrompts !== '' && <Text color={VERMELHO.texto} size="footnote">{`Prompts: ${erroPrompts}`}</Text>,

      !compacta && modo && !autoIndisponivel && (
        <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Text color={modo.pausado ? VERMELHO.texto : VIOLETA.texto} size="footnote">
            {modo.pausado ? 'Automático pausado' : modo.aqui && confirmaAntes ? 'Espera a sua escolha antes de enviar qualquer prompt novo.' : modo.aqui ? 'Executa sozinho neste chat, 10 s depois de avisar.' : 'O automático foi ligado em outro chat; este não executa.'}
          </Text>
        </Box>
      ),
      cartaoDaFila,
      cardDaVez,

      cartao(TEMA.linha, <Box flexDirection="column" gap={compacta ? 0 : 'xs'}>
        {titulo('SESSÕES')}
        {abertas === null && <Text color={VERMELHO.texto} size="footnote">Não foi possível ler as sessões.</Text>}
        {abertas?.length === 0 && <Text color={TEMA.suave} size="footnote">Nenhuma sessão aberta.</Text>}
        {abertas?.map(s => compacta ? (
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Box gap={1} flexWrap="nowrap" flexShrink={1} minWidth={0} alignItems="center">
              <Box flexShrink={0}><Text color={AZUL.texto} size="caption" weight="semibold">{s.programa}</Text></Box>
              <Box flexShrink={1} minWidth={0}><Text color={TEMA.texto} size="caption" wrap="truncate-end">{s.titulo || s.projeto}</Text></Box>
            </Box>
            {juntos([
              execucaoDaSessao(s),
              iconeDaSessao(s),
              <Text tabular size="caption" color={COR_SESSAO[s.situacao]}>{iconeDaSessao(s) ? quando(s.desde) : `● ${s.situacao} ${quando(s.desde)}`}</Text>,
            ])}
          </Box>
        ) : (
          <Box flexDirection="column">
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              <Box flexShrink={1} minWidth={0}>
                <Text color={TEMA.texto} size="footnote" wrap="truncate-end">
                  <Text color={TEMA.texto} weight="semibold">{s.projeto}</Text>
                  <Text color={AZUL.texto}>{` · ${s.programa}`}</Text>
                </Text>
              </Box>
              <Box gap="xs" flexShrink={0} flexWrap="nowrap" alignItems="center">
                {iconeDaSessao(s)}
                <Text tabular size="footnote" color={COR_SESSAO[s.situacao]}>{iconeDaSessao(s) ? quando(s.desde) : `● ${s.situacao} ${quando(s.desde)}`}</Text>
              </Box>
            </Box>
            {s.titulo && <Text color={TEMA.suave} size="footnote">{s.titulo}</Text>}
            {execucaoDaSessao(s)}
          </Box>
        ))}
      </Box>),

      todos.length + gerados.length > 0 && filtros,

      naLista.length > 0 && (
        <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
          {titulo('PROMPTS')}
          {naLista.map(p => compacta ? (encerrados.includes(p) ? (
            <Box gap={1} flexWrap="nowrap" alignItems="center">
              <Text color={AZUL.texto} size="caption" weight="semibold">{p.titulo}</Text>
              {selo(p)}
              <Box flexShrink={1} minWidth={0}><Text color={TEMA.suave} tabular size="caption" wrap="truncate-end">{dados(p)}</Text></Box>
            </Box>
          ) : cartao(TEMA.linha, [
            fileira([juntos([<Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text>, selo(p)]), existe(p)]),
            fileira([<Text color={TEMA.suave} tabular size="caption">{dados(p)}</Text>, execucaoDoPrompt(p)]),
            pede && emExecucao(p) && fileira([ciclo({ atual: 1 }), acoesDaLista(p)]),
          ])) : cartao(TEMA.linha, [
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              <Box gap={1} flexWrap="nowrap" alignItems="center">
                <Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text>
                {selo(p)}
              </Box>
              {existe(p)}
            </Box>,
            <Text color={TEMA.suave} tabular size="caption">{dados(p)}</Text>,
            pede && emExecucao(p) && ciclo({ atual: 1 }),
            execucaoDoPrompt(p),
            pede && emExecucao(p) && acoesDaLista(p),
          ]))}
        </Box>
      ),

      <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
        <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
          {titulo(compacta && padrao ? 'RELATÓRIOS' : `RELATÓRIOS · ${(!padrao && escolhaPeriodo === 'recentes' ? 'Todas as datas' : nomePeriodo).toUpperCase()}`)}
          {!padrao && <Text color={achados ? VERDE.texto : AMARELO} size="caption">{achados === 0 ? 'nada encontrado' : achados === 1 ? '1 encontrado' : `${achados} encontrados`}</Text>}
          {novos.length > 0 && <Button key="marcar-tudo" label={soRotulo ? undefined : 'Marcar tudo como visto'} onPress={() => marcarTudo($, novos)}>{`Marcar ${novos.length} como ${novos.length === 1 ? 'visto' : 'vistos'}`}</Button>}
          {parado ? (
            <Text color={AMARELO} size="caption">pausado</Text>
          ) : (
            verificado > 0 && <Text color={TEMA.suave} tabular size="caption">{`${compacta ? 'às' : 'verificado'} ${data(verificado, { timeStyle: 'short' })}`}</Text>
          )}
        </Box>
        {erro === '' && todos.length === 0 && verificado === 0 && (
          <Text color={TEMA.suave} size="footnote">Este chat não está na pasta de um projeto.</Text>
        )}
        {projetos.map(p => {
          const inteiro = doPeriodo.filter(d => d.pasta === p.pasta)
          const novosDele = contarNovos(inteiro, lidos).length
          const { abertos, reabertos, textoReabertos } = contarCiclo(inteiro.flatMap(d => d.itens))
          return (
            <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
              <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                <Text color={TEMA.texto} weight="semibold" wrap="truncate-end">{p.rotulo}</Text>
                {p.situacao === 'ausente' && <Text color={TEMA.suave} size="footnote">sem a pasta relatorios_execucoes</Text>}
                <Box gap={1} flexWrap="nowrap" flexShrink={0}>
                  {p.situacao === 'ok' && p.itens.length === 0 && <Text color={TEMA.suave} size="footnote">{!padrao ? 'nenhum relatório' : filtra ? 'nada em aberto nem reaberto' : 'nada hoje nem ontem'}</Text>}
                  {novosDele > 0 && <Text color={AMARELO} weight="semibold" size="footnote">{novosDele === 1 ? '1 não visto' : `${novosDele} não vistos`}</Text>}
                  {novosDele === 0 && p.itens.length > 0 && <Text color={TEMA.suave} size="footnote">todos vistos</Text>}
                  {mostra && abertos > 0 && <Text color={LARANJA.texto} size="footnote">{`${abertos} em aberto`}</Text>}
                  {mostra && reabertos > 0 && <Text color={VERMELHO.texto} weight="semibold" size="footnote">{textoReabertos}</Text>}
                </Box>
              </Box>
              {mostra && p.leituras && <Text color={VERMELHO.texto} size="footnote">{`Leituras: ${p.leituras}`}</Text>}
              {p.situacao === 'erro' && <Text color={VERMELHO.texto} size="footnote">{p.detalhe}</Text>}
              {p.itens.map(item => {
                const novo = lidos[chave(p.pasta, item.nome)] !== item.mtimeMs
                const abrirItem = () => abrirRelatorio(p.pasta, item)
                const { leitura } = item
                const passo = mostra ? passoDoItem(item) : null
                const andamento = passo && situacaoDaLeitura(item)
                const situacao = !passo ? '' : leitura ? leitura.ciclo : `aberto · ${andamento!.texto}`
                const estado = olhar(!novo)
                const resultado = (
                  <Text color={TEMA.suave} tabular size="footnote">
                    <Text color={COR[item.selo]}>{CURTO[item.selo]}</Text>
                    <Text color={TEMA.suave}>{` · ${quando(item.quando)}`}</Text>
                  </Text>
                )
                const linhaCiclo = passo && (compacta ? fileira([
                  ciclo(passo),
                  <Box gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center">
                    {icone(LIVRO, !!andamento?.vivo, 18, 'Livro com lupa')}
                    <Text size="caption" color={leitura ? COR_CICLO[leitura.ciclo] : LARANJA.texto} weight={passo.reaberto ? 'semibold' : 'regular'}>
                      {leitura ? RESUMO_LEITURA[leitura.ciclo] : andamento!.texto.replace('Claude Desktop ', '')}
                    </Text>
                  </Box>,
                ]) : (
                  <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
                    {ciclo(passo)}
                    <Box gap={1} flexWrap="nowrap" alignItems="center">
                      {andamento && icone(LIVRO, andamento.vivo, 32, 'Livro com lupa')}
                      {leitura && andamento && <Text size="caption" color={LARANJA.texto}>{andamento.texto}</Text>}
                      <Text size="caption" color={leitura ? COR_CICLO[leitura.ciclo] : LARANJA.texto} weight={passo.reaberto ? 'semibold' : 'regular'}>{situacao}</Text>
                    </Box>
                  </Box>
                ))
                if (soRotulo) return cartao(novo ? AZUL.borda : TEMA.linha, [
                  <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                    <Box gap={1} flexWrap="nowrap" alignItems="center">
                      <Button key={chave(p.pasta, item.nome)} label={`${novo ? '• ' : ''}${item.titulo}`} onPress={abrirItem} />
                      {estado}
                    </Box>
                    {resultado}
                  </Box>,
                  linhaCiclo,
                ])
                return cartao(novo ? AZUL.borda : TEMA.linha,
                  <Button
                    key={chave(p.pasta, item.nome)}
                    plain
                    label={`${item.titulo}${novo ? ' (não visto)' : ' (visto)'} · ${item.selo} · ${situacao && `${situacao} · `}${quando(item.quando)}`}
                    onPress={abrirItem}
                  >
                    <Box flexDirection="column" width="100%">
                      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                        <Box gap={1} flexWrap="nowrap" alignItems="center">
                          <Box backgroundColor={novo ? AZUL.faixa : TEMA.linha} paddingX={1}>
                            <Text color="#FFFFFF" size="footnote" weight="semibold">{`${novo ? '• ' : ''}${item.titulo}`}</Text>
                          </Box>
                          {estado}
                        </Box>
                        {resultado}
                      </Box>
                      {linhaCiclo}
                    </Box>
                  </Button>,
                )
              })}
            </Box>
          )
        })}
      </Box>,

      execucoes.length > 0 && (
        cartao(TEMA.linha, <Box flexDirection="column" gap={compacta ? 0 : 'sm'}>
          {compacta && execucoes.length > HISTORICO_POR_VEZ ? (
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              {titulo(`HISTÓRICO · ${passada + 1} a ${passada + naTela.length} de ${execucoes.length}`)}
              {juntos([
                passada > 0 && <Button key="historico-novos" label={soRotulo ? undefined : 'Mais novos'} onPress={() => update($, historicoEm, () => passada - HISTORICO_POR_VEZ)}>▴</Button>,
                passada + HISTORICO_POR_VEZ < execucoes.length && <Button key="historico-antigos" label={soRotulo ? undefined : 'Mais antigos'} onPress={() => update($, historicoEm, () => passada + HISTORICO_POR_VEZ)}>▾</Button>,
              ])}
            </Box>
          ) : titulo('HISTÓRICO DE EXECUÇÕES')}
          {naTela.map((vez, i) => {
            const ms = Date.parse(vez.hora)
            const relatorio = todos.find(p => p.pasta === pasta)?.itens.find(r => versaoDe(r.nome) === versaoDe(vez.versao))
            const jaVisto = !!relatorio && lidos[chave(pasta, relatorio.nome)] === relatorio.mtimeMs
            return (
              <Box gap={1} flexWrap="nowrap" alignItems="center">
                {relatorio
                  ? <Button key={`historico|${i}`} {...(compacta && !soRotulo && { plain: true as const })} tom={jaVisto ? 'neutro' : 'principal'} label={soRotulo ? undefined : `Abrir o relatório da ${vez.versao} (${jaVisto ? 'visto' : 'não visto'})`} onPress={() => abrirRelatorio(pasta, relatorio)}>{compacta && !soRotulo ? <Text color={AZUL.texto} size="caption" weight="semibold">{vez.versao}</Text> : vez.versao}</Button>
                  : <Text color={AZUL.texto} size="caption">{vez.versao}</Text>}
                {relatorio ? olhar(jaVisto) : <Box flexShrink={0}><Text color={TEMA.suave} size="caption">sem relatório</Text></Box>}
                <Text color={TEMA.suave} tabular size="caption" wrap="truncate-end">
                  {`${Number.isNaN(ms) ? 'sem hora' : quando(ms)} · ${vez.hash} · ${vez.modo} · ${vez.resultado}`}
                </Text>
              </Box>
            )
          })}
        </Box>)
      ),

      cartao(TEMA.linha, [<Box flexWrap="nowrap" justifyContent="space-between" alignItems="center">
        {titulo('CONTROLES')}
        {Svg ? (
          <tabela.Button key="controles" plain label={verControles ? 'Fechar os controles' : 'Abrir os controles'} onPress={() => abrirControles($, !verControles)}>
            <Svg source={verControles ? SETA.fechar : SETA.abrir} alt={verControles ? 'Fechar' : 'Abrir'} width={22} height={22} />
          </tabela.Button>
        ) : <Button key="controles" label={soRotulo ? undefined : verControles ? 'Fechar os controles' : 'Abrir os controles'} onPress={() => abrirControles($, !verControles)}>{verControles ? '▴' : '▾'}</Button>}
      </Box>,
      verControles && <Box flexDirection="column" gap="xs">
        {grupo('Execução', AZUL.texto, [
          { key: 'pedir-permissao', curto: 'Permissão', nome: 'Pedir permissão para executar', ligado: pede, estado: pede ? 'LIGADA' : 'DESLIGADA', acao: pede ? 'Desligar' : 'Ligar', aoApertar: () => ligarPermissao($, !pede), padrao: pede },
          { key: 'confirmar-antes', curto: 'Confirmar antes', nome: 'Confirmar antes de executar', ligado: confirmaAntes, estado: confirmaAntes ? 'LIGADO' : 'DESLIGADO', acao: confirmaAntes ? 'Desligar' : 'Ligar', aoApertar: () => (confirmaAntes ? update($, desligandoConfirma, () => true) : ligarConfirmar($, true)), padrao: confirmaAntes },
          { key: 'fila-prompts', curto: 'Fila de prompts', nome: 'Fila de prompts', ligado: comFila, estado: comFila ? 'LIGADA' : 'DESLIGADA', acao: comFila ? 'Desligar' : 'Ligar', aoApertar: () => ligarFila($, !comFila), padrao: !comFila },
          { key: 'mostrar-vscode', curto: 'Execução VS Code', nome: 'Mostrar a execução do VS Code', ligado: mostraVs, estado: mostraVs ? 'LIGADA' : 'DESLIGADA', acao: mostraVs ? 'Desligar' : 'Ligar', aoApertar: () => ligarVscode($, !mostraVs), padrao: mostraVs },
        ], [
        confirmaAntes && desligaConfirma && cartao(AMARELO, [
          frase('Sem confirmação, o automático envia sozinho após 10 s. Desligar?'),
          <Box gap={1} flexWrap="wrap">
            <Button key="desligar-confirma" tom="perigo" onPress={() => ligarConfirmar($, false)}>Desligar</Button>
            <Button key="manter-confirma" variant="primary" onPress={() => update($, desligandoConfirma, () => false)}>Manter ligada</Button>
          </Box>,
        ]),
        pasta !== '' && (
          linha('Modo de execução', [
            <Text color={modo && !autoIndisponivel ? VIOLETA.texto : AZUL.texto} size="caption" weight="semibold">{modo && !autoIndisponivel ? 'AUTOMÁTICO' : 'MANUAL'}</Text>,
            modo ? (
              <Button key="modo-manual" label={soRotulo ? undefined : 'Restaurar o padrão: modo manual'} onPress={() => mudarModo($, pasta, 'manual')}>Voltar ao manual</Button>
            ) : autoIndisponivel || !pede ? (
              <Text color={TEMA.suave} size="caption">{autoIndisponivel ? 'Automático INDISPONÍVEL' : 'Automático depende da permissão ligada'}</Text>
            ) : (
              !abrindoAuto && <Button key="ligar-automatico" onPress={() => update($, ligando, () => true)}>Mudar para automático</Button>
            ),
          ])
        ),
        autoIndisponivel && !compacta && <Text color={AMARELO} size="caption">{`Automático indisponível: o mod não consegue entregar o prompt à sessão (${falhaEnvio}). Uma execução manual que der certo libera de novo.`}</Text>,
        abrindoAuto && !modo && cartao(VIOLETA.borda, [
          <Text color={TEMA.texto} weight="semibold" size="footnote">Ligar o modo automático?</Text>,
          <Text color={TEMA.texto} size="footnote">Todo prompt novo e válido gravado em relatorios_execucoes\prompts deste projeto {confirmaAntes ? 'espera a sua escolha no painel; com "Confirmar antes de executar" desligada, vai executar sozinho neste chat, depois de 10 s de contagem.' : 'vai executar sozinho neste chat, depois de 10 s de contagem.'} As aprovações de ferramentas do Claude Code continuam valendo.</Text>,
          <Text color={TEMA.suave} size="caption">Qualquer programa que grave nessa pasta pode iniciar uma execução. Para parar: "Pausar automático" no topo, ou "Voltar ao manual" aqui.</Text>,
          <Box gap={1} flexWrap="wrap" marginTop={1}>
            <Button key="confirmar-automatico" variant="primary" onPress={() => mudarModo($, pasta, 'ligar')}>Ligar automático</Button>
            <Button key="desistir-automatico" onPress={() => update($, ligando, () => false)}>Continuar no manual</Button>
          </Box>,
        ]),
        ])}
        {grupo('Leitura', LARANJA.texto, [
          { key: 'mostrar-leitura', curto: 'Leitura', nome: 'Mostrar a leitura do Claude Desktop', ligado: mostra, estado: mostra ? 'LIGADA' : 'DESLIGADA', acao: mostra ? 'Desligar' : 'Ligar', aoApertar: () => mudarLeitura(!mostra) },
          ...(mostra ? [{ key: 'so-abertos', curto: 'Só em aberto', nome: 'Mostrar só os em aberto e reabertos', ligado: filtra, estado: filtra ? 'LIGADO' : 'DESLIGADO', acao: filtra ? 'Desligar' : 'Ligar', aoApertar: () => ligarFiltro($, !filtra) }] : []),
          ...(mostra && pasta !== '' ? [{
          key: 'leitor-auto', curto: 'Leitura automática', nome: 'Leitura automática neste chat', ligado: leAqui === 'aqui',
          estado: leAqui === 'aqui' ? 'LIGADA' : leAqui === 'outro' ? 'EM OUTRO CHAT' : 'DESLIGADA',
          acao: leAqui === 'aqui' ? 'Desligar' : 'Ligar', aoApertar: () => mudarLeitor($, pasta, leAqui !== 'aqui'),
          }] : []),
        ], [
        !compacta && mostra && pasta !== '' && <Text color={TEMA.suave} size="caption">Ligada, cada relatório novo é lido e conferido por este chat, um por vez.</Text>,
        (!mostra || filtra) && (
          <Box justifyContent="flex-end">
            <Button key="restaurar" label={soRotulo ? undefined : 'Restaurar o padrão das leituras'} onPress={restaurar}>Padrão das leituras</Button>
          </Box>
        ),
        ])}
        {grupo('Avisos e tela', TEMA.suave, [
          { key: 'compacto', curto: 'Layout compacto', nome: 'Layout compacto', ligado: compacta, estado: compacta ? 'LIGADO' : 'DESLIGADO', acao: compacta ? 'Desligar' : 'Ligar', aoApertar: () => ligarCompacto($, !compacta), padrao: compacta },
          { key: 'avisar', curto: 'Avisos na tela', nome: 'Avisos na tela', ligado: avisa, estado: avisa ? 'LIGADOS' : 'DESLIGADOS', acao: avisa ? 'Desligar' : 'Ligar', aoApertar: () => ligarAviso($, !avisa) },
          { key: 'avisos-cards', curto: 'Avisos dos cards', nome: 'Avisos dos cards de permissão', ligado: avisaCards && avisa, estado: !avisaCards ? 'DESLIGADOS' : avisa ? 'LIGADOS' : 'DESLIGADOS (Avisos na tela)', acao: avisaCards ? 'Desligar' : 'Ligar', aoApertar: () => ligarAvisosCards($, !avisaCards), padrao: avisaCards },
          { key: 'voz', curto: 'Avisos por voz', nome: 'Avisos por voz', ligado: falaAlto, estado: falaAlto ? 'LIGADOS' : 'DESLIGADOS', acao: falaAlto ? 'Desligar' : 'Ligar', aoApertar: () => ligarVoz($, !falaAlto), padrao: falaAlto },
          { key: 'animacoes', curto: 'Animações', nome: 'Animações dos ícones', ligado: animaLigada, estado: animaLigada ? 'LIGADAS' : 'DESLIGADAS', acao: animaLigada ? 'Desligar' : 'Ligar', aoApertar: () => ligarAnimacoes($, !animaLigada), padrao: animaLigada },
          { key: 'pausar', curto: 'Atualização', nome: 'Atualização', ligado: !parado, estado: parado ? 'PAUSADA' : 'ATIVA', acao: parado ? 'Retomar' : 'Pausar', aoApertar: () => update($, pausado, v => !v) },
        ])}
      </Box>]),
    ])
  })
}
