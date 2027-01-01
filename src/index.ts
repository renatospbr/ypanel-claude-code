// Parte do servidor: lê os relatórios, envia o que a pessoa confirmou no painel e guarda o histórico local. Sem rede própria: a leitura é um pedido à conversa, pelo OpenCode.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { abrir, calar, escritor, fotografar, idiomaDoWindows, leitor as fs, nomesDe, rodarGit, rodarVoz } from './disco.ts'
import { anotarAutores, arquivosCitados, etiquetasDe, lerAutores, montador, quemFez } from './completos.ts'
import { abertaNoVizinho, decidirNoDisco, lerDecisoes, lerRespondidas, raizesDosProjetos, respondidaAntes, respostaAoChat, respostaNoChat, textoDaRespondida, textoDoVizinho } from './dejavu.ts'
import type { AcaoDaDecisao, Decisao, Respondida } from './dejavu.ts'
import { escolhasDe } from './escolhas.ts'
import type { Trocas } from './escolhas.ts'
import { conversaCerta, execucaoDe, umPorVez } from './execucao.ts'
import type { Sessoes } from './execucao.ts'
import { escolherDispositivo, lerBackup, lerFavoritos, lerModelos, publicarModelos, removerFavorito, salvarFavorito } from './favoritos.ts'
import { historicoDe } from './historico.ts'
import { SO_LEITURA, leitorDe, nomeDoModelo, pedidoEmLeitura } from './leitor.ts'
import type { Contexto as Pergunta, Modelos } from './leitor.ts'
import { abrirLeitura, abrirPrompt, comLeituras, dentroDe, lerArquivo, lerSessoes, listar, mascarar, projetoEm, raizDaPasta, versaoDe } from './leitura.ts'
import { LEITURA_ANTIGA, LEITORES, claudeFechado, comPrompts, emExecucao, etiquetaNaoCombina, fasesDe, foraDaEtapa, lerQuemLe, lerRevezamento, registroDaVersao } from './prompts.ts'
import { comandoGit, preparar, projetoValido, regraDosRelatorios } from './preparo.ts'
import { hashDaVersao } from './salvar.ts'
import { trocaDe } from './troca.ts'
import type { Fala, Item, Projeto, Prompts, Revezamento, Sessao } from './tipos.ts'
import { audioDe, COMANDO_CONFIGURAR, COMANDO_VIDEO, COMANDO_IDIOMA, COMANDO_VOZ, FALTA_VOZ, falaDaLeitura, falado, falasDosPrompts, frase, paradasDe, pedidosDe, SEM_VOZ, SO_GRAVADA, sonsDe, variaveisDaVoz } from './voz.ts'
import type { Abrir } from './voz.ts'

const semSufixo = (pasta: string) => pasta.replace(/[\\/]relatorios_execucoes[\\/]?$/i, '').replace(/[\\/]$/, '')
const nomeDaPasta = (pasta: string) => semSufixo(pasta).split(/[\\/]/).filter(Boolean).at(-1) ?? ''
const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e))

type Alvo = { rotulo: string; pasta: string; leituras: string }

// Mesmo pastas.json do YPanel do Claude Code. Sem ele, ou fora do que ele lista, o projeto é a pasta em que o chat foi aberto.
// null: dentro da raiz, mas não num projeto (a própria raiz e as pastas de apoio, como _backup).
export const alvoDe = (texto: string | null, chat: string): Alvo | null => {
  const aqui = chat.replaceAll('/', '\\')
  const pronto = (rotulo: string, pasta: string, comum?: unknown) => ({
    rotulo, pasta, leituras: typeof comum === 'string' ? `${comum.replace(/[\\/]$/, '')}\\${nomeDaPasta(pasta)}` : `${pasta}\\leituras`,
  })
  const daqui = pronto(nomeDaPasta(aqui), `${semSufixo(aqui)}\\relatorios_execucoes`)
  if (texto === null) return daqui
  const lista: unknown = JSON.parse(texto)
  if (!Array.isArray(lista)) throw new Error('esperada uma lista')
  // O item escrito à mão vem antes do descoberto e vale no lugar dele.
  const achados = lista.flatMap(p => {
    if (typeof p?.raiz === 'string') {
      const achado = projetoEm(p.raiz, aqui)
      return achado ? [pronto(achado.rotulo, achado.pasta, p.leituras)] : []
    }
    if (typeof p?.rotulo === 'string' && typeof p?.pasta === 'string')
      return dentroDe(aqui, semSufixo(p.pasta)) ? [pronto(p.rotulo, p.pasta, p.leituras)] : []
    throw new Error('cada item precisa de "raiz", ou de "rotulo" e "pasta"')
  })
  return achados[0] ?? (lista.some(p => typeof p.raiz === 'string' && dentroDe(aqui, p.raiz)) ? null : daqui)
}

const PARADO = 60_000
const DOIS_DIAS = 48 * 60 * 60_000
// Perguntado ao Windows uma vez por abertura do OpenCode.
let windows: Promise<string> | null = null

export const servico = (chat: string, sessoes: Sessoes, config = new URL('../pastas.json', import.meta.url), registro = `${homedir()}\\.claude\\sessions`, contar?: number, modelos: Modelos = { list: async () => ({ data: [] }) }, intervalo?: number) => {
  let antes: Item[] = []
  const achar = async () => {
    const texto = await readFile(config, 'utf8').catch(e => {
      if (e.code === 'ENOENT') return null
      throw e
    })
    let alvo: Alvo | null
    try {
      alvo = alvoDe(texto, chat)
    } catch (e) {
      throw new Error(`pastas.json: ${motivo(e)}`)
    }
    if (!alvo) throw new Error('Este chat não está na pasta de um projeto.')
    return alvo
  }
  const examinar = async ({ rotulo, pasta, leituras }: Alvo): Promise<Projeto> => {
    const base = { rotulo, pasta, detalhe: '', leituras: '', itens: [] as Item[] }
    try {
      const raiz = await raizDaPasta(fs, pasta)
      if (!raiz) return { ...base, situacao: 'ausente' }
      const itens = await comPrompts(fs, raiz, await listar(fs, raiz))
      try {
        antes = await comLeituras(fs, leituras, itens, antes)
        return { ...base, situacao: 'ok', itens: antes }
      } catch (e) {
        // Falha só nas leituras: os relatórios continuam na tela, com o último ciclo conhecido.
        return {
          ...base, situacao: 'ok', leituras: motivo(e),
          itens: itens.map(i => {
            const leitura = antes.find(v => v.nome === i.nome)?.leitura
            return { ...i, ...(leitura && { leitura }) }
          }),
        }
      }
    } catch (e) {
      return { ...base, situacao: 'erro', detalhe: motivo(e) }
    }
  }
  // Sessões do Claude abertas neste projeto. Sem o Claude no computador, a lista é vazia; null é falha de leitura.
  const abertas = ({ pasta }: Alvo): Promise<Sessao[] | null> =>
    lerSessoes(fs, registro, cwd => dentroDe(cwd, semSufixo(pasta))).catch(e => (e.code === 'ENOENT' ? [] : null))
  // Lida uma vez: é a versão que está rodando, não a que está no disco.
  const versao = readFile(new URL('../package.json', import.meta.url), 'utf8').then(t => String(JSON.parse(t).version), () => '')
  const pastaDe = async () => (await achar()).pasta
  // Em ~\.ypanel, e não na pasta do plugin, que o OpenCode confere a cada mudança.
  const pessoal = registro.replace(/\.claude\\sessions$/, '.ypanel')
  const escolhas = escolhasDe(fs, escritor, pessoal, pastaDe,
    // Sem conseguir ler a conversa, ela conta como nova: tudo no seguro.
    async sessao => { try { return (await sessoes.context({ sessionID: sessao })).some(m => m.type === 'user') } catch { return false } },
    async () => {
      const raiz = await raizDaPasta(fs, await pastaDe())
      const { leitor, automatica, desde } = raiz ? await lerQuemLe(fs, raiz) : { leitor: '', automatica: false, desde: 0 }
      return leitor === 'opencode' && automatica ? desde : 0
    })
  const troca = trocaDe(sessoes, modelos, escolhas)
  const historico = historicoDe(fs, nomesDe, rodarGit, semSufixo(chat.replaceAll('/', '\\')), homedir(), pastaDe, escolhas.lerGit)
  const turno = umPorVez()
  const mexidos = new Map<string, { inicio: number; citados: Set<string> }>()
  const anotarModelos = async (sessao: string) => {
    const m = mexidos.get(sessao)
    mexidos.delete(sessao)
    if (!m || m.citados.size === 0) return
    const mensagens = await sessoes.context({ sessionID: sessao })
    const usados = mensagens.slice(mensagens.findLastIndex(x => x.type === 'user') + 1).flatMap(x => (x.type === 'assistant' && x.model ? [x.model] : []))
    const nomes = [...new Set(await Promise.all(usados.map(nomeDoModelo(modelos))))]
    const alvo = await achar()
    const raiz = await raizDaPasta(fs, alvo.pasta)
    if (raiz) await anotarAutores(fs, escritor, raiz, alvo.leituras, 'OpenCode', new Map([...m.citados].map(a => [a, nomes])), nomes, m.inicio)
  }
  const leitura = leitorDe(fs, escritor, rodarGit, sessoes, modelos, chat, semSufixo(chat.replaceAll('/', '\\')), achar, registro.replace(/sessions$/, 'plugins\\store'), turno, fotografar, escolhas, troca, intervalo)
  const execucao = execucaoDe(fs, escritor, sessoes, chat, pastaDe, historico.salvar, escolhas, contar, turno, nomeDoModelo(modelos), troca, pessoal)

  // Ao abrir a conversa: a volta que ficou pela metade quando o OpenCode fechou, e a lista de modelos para os programas do Claude.
  const abertasAqui = new Set<string>()
  let publicado = ''
  const aoVerConversa = async (sessao: string, livre: boolean) => {
    if (livre && !abertasAqui.has(sessao)) {
      abertasAqui.add(sessao)
      // Na mesma vez da execução e da leitura: nunca no meio de uma.
      void turno(() => troca.voltar(sessao, 'tarefa')).catch(() => undefined)
    }
    const { model } = await sessoes.get({ sessionID: sessao })
    const usado = model ? `${model.providerID}/${model.id}` : ''
    if (publicado === `|${usado}`) return
    const { data } = await modelos.list()
    if (data.length === 0) return
    await publicarModelos(fs, escritor, pessoal, data.map(m => ({ id: m.id, fornecedor: m.providerID, nome: m.name })), usado)
    publicado = `|${usado}`
  }
  // A lista de favoritos e a de modelos, a mesma nos três programas.
  const favoritos = async ({ acao, favorito }: { acao: string; favorito?: { id?: string; nome?: string } }) => {
    if (acao === 'salvar' && favorito) await salvarFavorito(fs, escritor, pessoal, { ...favorito, nome: favorito.nome ?? '' })
    else if (acao === 'remover' && favorito?.id) await removerFavorito(fs, escritor, pessoal, favorito.id)
    else if (acao === 'backup' && favorito?.id) await escolherDispositivo(fs, escritor, pessoal, favorito.id)
    else if (acao !== 'modelos' && acao !== 'ver-backup') throw new Error('pedido recusado')
    return { erro: '', ...(acao === 'ver-backup' && { backup: await lerBackup(fs, pessoal) }), ...(acao === 'modelos' && { modelos: await lerModelos(fs, pessoal) }) }
  }

  // Projeto de verdade: a pasta pessoal, as do sistema e as temporárias não ganham pasta nem regra.
  const projetoDe = async () => {
    const { pasta } = await achar()
    return projetoValido(semSufixo(pasta), homedir()) ? pasta : ''
  }
  // Visto na abertura: só a pasta que o painel criar nasce fora do git.
  // A folga cobre a hora do arquivo, que no Windows pode sair um pouco antes da do relógio.
  const abriu = Date.now() - 2_000
  const semPasta = projetoDe().then(async p => p !== '' && !(await raizDaPasta(fs, p))).catch(() => false)
  let preparo: Promise<unknown> | null = null
  let avisoPasta = ''
  const montar = montador()
  let avisoCompleto = ''
  // Não segura o painel: a primeira volta de um projeto grande lê todos os arquivos.
  const montarCompletos = async ({ pasta, leituras }: Alvo, itens: Item[]) => {
    const raiz = await raizDaPasta(fs, pasta)
    const falha = raiz ? await montar(fs, escritor, raiz, leituras, itens) : null
    if (falha !== null) avisoCompleto = falha && `Arquivo completo não montado: ${mascarar(falha)}. O painel tenta de novo sozinho.`
  }
  const preparado = (pasta: string) =>
    (preparo ??= semPasta.then(nova => preparar(fs, escritor, pasta, nome => readFile(new URL(`./modelos/${nome}`, import.meta.url), 'utf8'), nova)).then(
      () => { avisoPasta = '' },
      e => {
        preparo = null
        avisoPasta = `Pasta de relatórios não criada: ${motivo(e)}. O painel tenta de novo na próxima alteração de arquivo.`
      },
    ))

  // Sem conseguir ler os cliques, fica o que já estava na tela.
  let decisoes: Decisao[] = []
  let respondidas: Respondida[] = []
  const verDecisoes = async ({ pasta, leituras }: Alvo, itens: Item[]) => {
    const raiz = await raizDaPasta(fs, pasta).catch(() => undefined)
    if (raiz) decisoes = await lerDecisoes(fs, raiz, leituras, itens).catch(() => decisoes)
    if (raiz) respondidas = await lerRespondidas(fs, raiz, decisoes, Date.now()).catch(() => respondidas)
    return { decisoes, respondidas }
  }
  const decidir = async ({ acao, codigo, quando, opcao = '', sessao }: { acao: AcaoDaDecisao; codigo: string; quando: number; opcao?: string; sessao?: string }) => {
    const alvo = await achar()
    const raiz = await raizDaPasta(fs, alvo.pasta)
    if (!raiz) throw new Error('este projeto não tem a pasta relatorios_execucoes')
    const daqui = await conversaCerta(sessoes, chat, sessao)
    const { title } = await sessoes.get({ sessionID: daqui })
    // Relido na hora: outro chat pode ter acabado de resolver.
    const itens = await comLeituras(fs, alvo.leituras, await listar(fs, raiz), [])
    const { decisao, desfazer } = await decidirNoDisco(fs, escritor, raiz, alvo.leituras, itens, { codigo, quando }, acao, opcao, title ?? '', daqui, 'OpenCode')
    if (acao !== 'responder') return
    await sessoes.prompt({ sessionID: daqui, text: respostaAoChat(raiz, alvo.leituras, decisao, opcao), delivery: 'queue' }).catch(async e => {
      await desfazer().catch(() => false)
      throw new Error(`a resposta não chegou ao chat: ${motivo(e)}`)
    })
  }

  // Respondida digitando nesta conversa: gravada antes do envio, para duas nunca passarem juntas. A que já foi respondida em outro chat volta como recusa; '' passa.
  const conferirResposta = async (sessao: string, texto: string) => {
    if (texto.length > 80) return ''
    const id = await conversaCerta(sessoes, chat, sessao)
    const nome = (await sessoes.get({ sessionID: id })).title ?? ''
    const alvo = await achar().catch(() => null)
    const raiz = (alvo && (await raizDaPasta(fs, alvo.pasta).catch(() => ''))) || ''
    const ver = async () => {
      const itens = alvo && raiz ? await comLeituras(fs, alvo.leituras, await listar(fs, raiz), []) : []
      return { itens, lista: alvo && raiz ? await lerDecisoes(fs, raiz, alvo.leituras, itens) : [] }
    }
    const raizes = await raizesDosProjetos(fs, await readFile(config, 'utf8').catch(() => null), raiz)
    const barrar = async (lista: Decisao[]) => {
      const antes = await respondidaAntes(fs, raizes, texto, { id, nome }, Date.now(), lista)
      if (!antes) return ''
      execucao.avisar(id, antes.codigo, textoDaRespondida(antes, x => `\u2063${x}\u2063`))
      return textoDaRespondida(antes)
    }
    const { itens, lista } = await ver()
    const r = respostaNoChat(texto, lista)
    if (!r) {
      const barrada = await barrar(lista)
      const v = barrada ? null : await abertaNoVizinho(fs, raizes.filter(x => x !== raiz), texto, Date.now())
      if (!v) return barrada
      try {
        await decidirNoDisco(fs, escritor, v.raiz, '', v.itens, v.decisao, 'responder', v.opcao, nome, id, 'OpenCode', 'chat')
        execucao.avisar(id, v.decisao.codigo, textoDoVizinho(v.decisao.codigo, v.raiz, x => `\u2063${x}\u2063`))
        return ''
      } catch {
        return barrar(lista)
      }
    }
    try {
      await decidirNoDisco(fs, escritor, raiz, alvo!.leituras, itens, r.decisao, 'responder', r.opcao, nome, id, 'OpenCode', 'chat')
      return ''
    } catch {
      // Outro chat respondeu neste instante, ou o disco falhou: quem diz é o que ficou gravado.
      return barrar((await ver()).lista)
    }
  }

  // O que mudou desde a última verificação vira uma frase só. A primeira, ou a volta depois de um tempo parado, só guarda o estado.
  let ouvido: { prompts: Prompts; itens: Item[]; hora: number } | null = null
  const ditas = new Set<string>()
  const falar = (prompts: Prompts, itens: Item[], trabalhando: boolean, sozinho: boolean, avisos: Fala[]): { fala: string; sons: string[]; suave: boolean } => {
    const hora = Date.now()
    const velho = ouvido
    ouvido = { prompts, itens, hora }
    if (!velho || hora - velho.hora > PARADO) return { fala: '', sons: [], suave: false }
    const lidas = itens.flatMap((i): Fala[] => {
      const a = velho.itens.find(v => v.nome === i.nome)
      return i.leitura && a && a.leitura?.mtimeMs !== i.leitura.mtimeMs ? [falaDaLeitura(i.nome, i.leitura.mtimeMs, i.leitura.ciclo)] : []
    })
    const falas = [...falasDosPrompts(velho.prompts, prompts, hora, trabalhando), ...lidas, ...avisos]
      // No automático, o prompt novo não aguarda escolha, a não ser o que pede o Claude.
      .filter(f => !ditas.has(f.id) && !(sozinho && f.novo && prompts.itens.find(p => p.nome === f.texto)?.para !== 'claude'))
    for (const f of falas) ditas.add(f.id)
    return { fala: frase(falas), sons: sonsDe(falas), suave: falas.length > 0 && falas.every(f => f.suave) }
  }

  return {
    // A regra vai junto do plugin: o AGENTS.md da pessoa não é tocado e, sem o YPanel, ela deixa de valer.
    async regra() {
      const pasta = await projetoDe().catch(() => '')
      const raiz = pasta && (await raizDaPasta(fs, pasta).catch(() => undefined))
      return pasta && regraDosRelatorios(pasta, raiz ? await lerRevezamento(fs, raiz) : undefined, 'OpenCode')
    },
    // Só uma alteração dentro do projeto cria a pasta; abrir, ler ou mexer fora dele, não.
    async alterou(ferramenta: string, entrada: unknown) {
      const { path, patchText } = (entrada ?? {}) as { path?: unknown; patchText?: unknown }
      const arquivos = ferramenta === 'patch' ? [...String(patchText).matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)].map(m => m[1]!.trim())
        : (ferramenta === 'write' || ferramenta === 'edit') && typeof path === 'string' ? [path] : []
      if (preparo || arquivos.length === 0) return
      const pasta = await projetoDe().catch(() => '')
      if (pasta && arquivos.some(a => dentroDe(resolve(chat, a), semSufixo(pasta)))) await preparado(pasta)
    },
    // Antes da primeira ferramenta da resposta, e depois de cada uma: o que ela gravou ganha o modelo no fim.
    comecou(sessao?: string) {
      if (sessao && !mexidos.has(sessao)) mexidos.set(sessao, { inicio: Date.now() - 2_000, citados: new Set() })
    },
    citou(sessao: string | undefined, ferramenta: string, entrada: unknown) {
      const m = sessao && !SO_LEITURA.includes(ferramenta) ? mexidos.get(sessao) : undefined
      if (m) for (const a of arquivosCitados(entrada)) m.citados.add(a)
    },
    // O modelo também grava pelo terminal: se a conversa deixou relatório, o que falta na pasta é criado no fim da resposta.
    async terminou(sessao?: unknown) {
      if (typeof sessao === 'string') execucao.sinal(sessao)
      if (typeof sessao === 'string') await anotarModelos(sessao).catch(() => undefined)
      const pasta = preparo ? '' : await projetoDe().catch(() => '')
      const raiz = pasta && (await raizDaPasta(fs, pasta).catch(() => undefined))
      if (raiz && (await listar(fs, raiz).catch(() => [])).some(i => i.mtimeMs >= abriu)) await preparado(pasta)
      await historico.salvar()
      // Não segura o próximo aviso do OpenCode: a leitura pode levar minutos.
      void leitura.terminou(sessao)
    },
    salvar: historico.salvar,
    parar: execucao.parar,
    sinal: execucao.sinal,
    // Uma falha da conferência nunca segura a mensagem.
    conferir: (sessao: string, texto: string) => execucao.conferir(sessao, texto).catch(() => '').then(async r => r || (await conferirResposta(sessao, texto).catch(() => ''))),
    // As falhas voltam como texto: o OpenCode troca a mensagem de um erro lançado por "RPC call failed".
    async painel({ trabalhando = false, sessao: vista, repetir = true }: { trabalhando?: boolean; sessao?: string; repetir?: boolean } = {}) {
      windows ??= idiomaDoWindows(COMANDO_IDIOMA)
      const sessao = typeof vista === 'string' && /^ses_[A-Za-z0-9_-]{1,80}$/.test(vista) ? vista : undefined
      try {
        const alvo = await achar()
        const projeto = await examinar(alvo)
        const claude = await abertas(alvo)
        if (sessao) await aoVerConversa(sessao, !trabalhando).catch(() => undefined)
        if (trabalhando) execucao.sinal(sessao)
        // Escolha ilegível: a tela não mostra os botões da leitura, e ninguém lê sozinho.
        const raiz = projeto.situacao === 'ok' ? await raizDaPasta(fs, alvo.pasta).catch(() => undefined) : undefined
        const r: Revezamento = raiz ? await lerRevezamento(fs, raiz) : { ligado: false }
        const revezamento = raiz ? { ...r, foraExecutar: foraDaEtapa(r, 'executar', 'OpenCode'), naoCombinam: [] as string[], favoritos: await lerFavoritos(fs, pessoal), criando: sessao ? !!(await escolhas.trocas(sessao).catch(() => ({} as Trocas))).criar : false } : null
        const base = { erro: '', projeto, revezamento, backup: await lerBackup(fs, pessoal), leitura: await leitura.ver(claude, sessao).catch(() => null), git: avisoPasta || avisoCompleto ? { texto: avisoPasta || avisoCompleto, erro: true } : historico.aviso(), sessoes: claude, versao: await versao, idioma: await windows, escolhas: await escolhas.ler(sessao) }
        if (projeto.situacao !== 'ok') return { ...base, prompts: null, fala: '' }
        montarCompletos(alvo, projeto.itens).catch(() => undefined)
        const comDecisoes = { ...base, ...(await verDecisoes(alvo, projeto.itens)) }
        try {
          const { completo, tela, falas } = await execucao.ver(sessao, claude)
          // Com a conversa ou a fila trabalhando, a leitura fica para a próxima verificação.
          if (sessao && !trabalhando && !tela.fila) void leitura.procurar(sessao, projeto.itens)
          const agora = Date.now()
          const daqui = base.leitura?.lendo
          const deFora = completo.lendo && agora - completo.lendo.mtimeMs <= LEITURA_ANTIGA ? completo.lendo : null
          // Com alguém executando, o leitor pode só estar ocupado.
          const ocupado = !!daqui || !!deFora || completo.itens.some(emExecucao)
          const semClaude = claude !== null && claude.length === 0
          const leitorFechado = claudeFechado(r, 'ler', claude)
          const executorFechado = claudeFechado(r, 'executar', claude)
          const ler: Abrir | null = ocupado || base.leitura?.leitor !== 'claude' ? null
            : leitorFechado ? { quem: 'claude', desde: agora - DOIS_DIAS, programa: leitorFechado }
            : r.ligado && !base.leitura.fechado ? null
            : base.leitura.fechado ? { quem: 'chat', desde: agora - DOIS_DIAS } : semClaude ? { quem: 'claude', desde: agora - LEITURA_ANTIGA } : null
          const abrir = pedidosDe(projeto.itens, completo.itens, ler, !ocupado && (r.ligado ? executorFechado : semClaude) ? 'claude' : '', agora, repetir, executorFechado)
          const fases = fasesDe(completo.itens, projeto.itens, daqui ? { versao: versaoDe(daqui.nome), inicio: daqui.inicio, por: 'OpenCode' } : deFora, r.ligado ? r.ler! : LEITORES[base.leitura?.leitor ?? 'claude'], agora, abrir, r.ligado ? r.executar : undefined)
          const paradas = paradasDe(projeto.itens, agora)
          const { desistiu } = base.leitura ?? {}
          const avisos = [...[...paradas, ...abrir.filter(p => p.fala)].map(p => ({ id: p.id, texto: p.fala, som: p.som, suave: 'suave' in p && p.suave })), ...(desistiu ? [{ id: desistiu.id, texto: `Atenção: a leitura da ${falado(desistiu.nome)} falhou 3 vezes`, som: 'leitura-falhou' }] : []), ...falas]
          const naoCombinam = completo.itens.filter(p => p.existe && !emExecucao(p) && ['gerado', 'antigo', 'alterado'].includes(p.estado)).map(p => etiquetaNaoCombina(r, p)).filter(Boolean).slice(0, 3)
          return { ...comDecisoes, revezamento: revezamento && { ...revezamento, naoCombinam }, paradas: paradas.map(p => p.texto), prompts: { ...tela, fases, aviso: mascarar(tela.aviso) }, ...falar(completo, projeto.itens, trabalhando, !!tela.automatico?.aqui && !tela.automatico.pausado, avisos) }
        } catch (e) {
          // Falha só nos prompts: os relatórios continuam na tela.
          return { ...comDecisoes, prompts: { erro: `Prompts: ${motivo(e)}`, lista: [], pendentes: [], executando: [], bloqueios: [], fila: null, automatico: null, contagem: null, trava: null, aviso: '', historico: [], lendo: null, termometro: null, fases: [] }, fala: '' }
        }
      } catch (e) {
        return { erro: motivo(e), projeto: null, versao: await versao, idioma: await windows }
      }
    },
    async favoritos(pedido: Parameters<typeof favoritos>[0]) {
      try {
        return await favoritos(pedido)
      } catch (e) {
        return { erro: mascarar(motivo(e)) }
      }
    },
    async pedir(pedido: Parameters<typeof execucao.pedir>[0]) {
      try {
        await execucao.pedir(pedido)
        return { erro: '' }
      } catch (e) {
        return { erro: mascarar(motivo(e)) }
      }
    },
    // Só as decisões, para os botões acima da caixa de mensagem: vale também com o painel fechado, e não envia nem lê mais nada.
    async decisoes() {
      try {
        const alvo = await achar()
        const raiz = await raizDaPasta(fs, alvo.pasta)
        return { erro: '', ...(raiz ? await verDecisoes(alvo, await comLeituras(fs, alvo.leituras, await listar(fs, raiz), [])) : { decisoes: [], respondidas: [] }) }
      } catch (e) {
        return { erro: mascarar(motivo(e)), decisoes: [], respondidas: [] }
      }
    },
    async decidir(pedido: Parameters<typeof decidir>[0]) {
      try {
        await decidir(pedido)
        return { erro: '' }
      } catch (e) {
        return { erro: mascarar(motivo(e)) }
      }
    },
    async leitura(pedido: Parameters<typeof leitura.pedir>[0]) {
      try {
        await leitura.pedir(pedido)
        return { erro: '' }
      } catch (e) {
        return { erro: mascarar(motivo(e)) }
      }
    },
    // Recebe só o nome do arquivo: a pasta é sempre a do projeto deste chat.
    async abrir(nome: unknown) {
      try {
        const alvo = await achar()
        const raiz = await raizDaPasta(fs, alvo.pasta)
        if (!raiz || typeof nome !== 'string') throw new Error('relatório não encontrado')
        const { texto, cortado } = await lerArquivo(fs, raiz, nome)
        const prompt = await abrirPrompt(fs, raiz, nome).then(p => ({ prompt: p, falhaPrompt: '' }), e => ({ prompt: null, falhaPrompt: motivo(e) }))
        const registro = await registroDaVersao(fs, raiz, nome).catch(() => null)
        const autores = await lerAutores(fs, raiz, nome)
        const item = (await listar(fs, raiz)).find(i => i.nome === nome)
        const hash = item ? await hashDaVersao((...args) => rodarGit(comandoGit(semSufixo(chat.replaceAll('/', '\\')), ...args)), item).catch(() => '') : ''
        const lido = { erro: '', hash, texto: mascarar(texto), cortado, ...prompt, etiquetas: etiquetasDe(registro, null, prompt.prompt, autores) }
        try {
          const leitura = await abrirLeitura(fs, alvo.leituras, nome)
          return { ...lido, leitura, etiquetas: etiquetasDe(registro, leitura, prompt.prompt, autores), quem: quemFez(registro, leitura, prompt.prompt, autores), falhaLeitura: '' }
        } catch (e) {
          return { ...lido, leitura: null, falhaLeitura: motivo(e) }
        }
      } catch (e) {
        return { erro: motivo(e) }
      }
    },
  }
}

const VOZES = fileURLToPath(new URL('./vozes', import.meta.url))
const VIDEOS = fileURLToPath(new URL('../videos', import.meta.url))
// Só fala frases curtas, montadas pelo painel. falta: o Windows não tem voz no idioma; gravada: falou a gravação; calada: cortada no meio.
const voz = async ({ acao, video, texto, idioma, suave, sons, ...escolha }: { acao?: unknown; video?: unknown; texto?: unknown; idioma?: unknown; suave?: unknown; sons?: unknown }) => {
  if (acao === 'calar') calar()
  else if (acao === 'configurar') return abrir(COMANDO_CONFIGURAR, 'Não foi possível abrir as Configurações.').then(() => ({ erro: '' }), e => ({ erro: motivo(e) }))
  // Só o nome, sem barra nem ponto: o caminho é sempre o da pasta de vídeos do pacote.
  else if (acao === 'video') return (typeof video === 'string' && /^(pt|en|es)\/[a-z-]{1,40}$/.test(video) ? abrir(COMANDO_VIDEO, 'Não foi possível abrir o vídeo.', { YPANEL_VIDEO: resolve(VIDEOS, `${video}.mp4`) }) : Promise.reject(new Error('Não foi possível abrir o vídeo.'))).then(() => ({ erro: '' }), e => ({ erro: motivo(e) }))
  else if (typeof texto === 'string' && texto.trim()) {
    try {
      const fim = await rodarVoz(COMANDO_VOZ, variaveisDaVoz(texto.slice(0, 600), audioDe(escolha), idioma === 'en' || idioma === 'es' ? idioma : 'pt', suave === true, Array.isArray(sons) ? sons : [], VOZES))
      return { erro: fim === SEM_VOZ ? FALTA_VOZ : '', falta: fim === SEM_VOZ, gravada: fim === SO_GRAVADA, calada: fim === null }
    } catch (e) {
      return { erro: motivo(e) }
    }
  }
  return { erro: '' }
}

const SAIDA = { type: 'object' } as const
const RPC = {
  id: 'ypanel',
  methods: {
    painel: { input: { type: 'object', properties: { trabalhando: { type: 'boolean' }, sessao: { type: 'string' }, repetir: { type: 'boolean' } }, additionalProperties: false }, output: SAIDA },
    pedir: {
      input: {
        type: 'object',
        properties: {
          acao: { type: 'string', enum: ['executar', 'proxima', 'pular', 'cancelar', 'descartar', 'ligar', 'pausar', 'retomar', 'manual', 'cancelar-contagem', 'escolher', 'sem-confirmacao', 'trava', 'recomecar', 'entendi', 'revezamento', 'modelo-de-criar'] },
          pausado: { type: 'boolean' }, direto: { type: 'boolean' }, ligar: { type: 'boolean' }, nome: { type: 'string' }, semConfirmacao: { type: 'number' }, desde: { type: 'number' },
          escolha: { type: 'string', enum: ['todos', 'um a um'] },
          sessao: { type: 'string' },
          itens: {
            type: 'array',
            items: { type: 'object', properties: { nome: { type: 'string' }, sha: { type: 'string' } }, required: ['nome', 'sha'], additionalProperties: false },
          },
        },
        required: ['acao'],
        additionalProperties: false,
      },
      output: SAIDA,
    },
    leitura: {
      input: {
        type: 'object',
        properties: {
          acao: { type: 'string', enum: ['escolher', 'automatica', 'ler'] },
          leitor: { type: 'string' }, ligar: { type: 'boolean' }, nome: { type: 'string' }, sessao: { type: 'string' },
        },
        required: ['acao'],
        additionalProperties: false,
      },
      output: SAIDA,
    },
    decisoes: { input: { type: 'object', properties: {}, additionalProperties: false }, output: SAIDA },
    decidir: {
      input: {
        type: 'object',
        properties: { acao: { type: 'string', enum: ['responder', 'resolvida', 'vista', 'reabrir'] }, codigo: { type: 'string' }, quando: { type: 'number' }, opcao: { type: 'string' }, sessao: { type: 'string' } },
        required: ['acao', 'codigo', 'quando'],
        additionalProperties: false,
      },
      output: SAIDA,
    },
    favoritos: {
      input: {
        type: 'object',
        // O conteúdo do favorito é conferido campo a campo antes de gravar.
        properties: { acao: { type: 'string', enum: ['salvar', 'remover', 'modelos', 'backup', 'ver-backup'] }, favorito: { type: 'object' } },
        required: ['acao'],
        additionalProperties: false,
      },
      output: SAIDA,
    },
    voz: {
      input: {
        type: 'object',
        properties: { acao: { type: 'string', enum: ['falar', 'calar', 'configurar', 'video'] }, video: { type: 'string' }, texto: { type: 'string' }, sons: { type: 'array', items: { type: 'string' } }, quem: { type: 'string' }, ritmo: { type: 'string' }, idioma: { type: 'string' }, suave: { type: 'boolean' } },
        required: ['acao'],
        additionalProperties: false,
      },
      output: SAIDA,
    },
    abrir: {
      input: { type: 'object', properties: { nome: { type: 'string' } }, required: ['nome'], additionalProperties: false },
      output: SAIDA,
    },
  },
  events: {},
} as const

type Contexto = {
  location: { directory: string }
  model?: Modelos
  session: Sessoes & {
    hook(nome: 'context', f: (e: Pergunta & { sessionID?: string }) => Promise<void>): Promise<unknown>
    hook(nome: 'prompt', f: (e: { sessionID: string; prompt: { text: string } }) => Promise<void>): Promise<unknown>
  }
  tool: {
    hook(nome: 'execute.before', f: (e: { tool: string; sessionID?: string }) => Promise<void>): Promise<unknown>
    hook(nome: 'execute.after', f: (e: { tool: string; sessionID?: string; status: string; input: unknown }) => Promise<void>): Promise<unknown>
  }
  event: { subscribe(opcoes: { types: string[] }): AsyncIterable<{ data?: { sessionID?: string } }> }
  rpc: { register(definicao: typeof RPC, metodos: Record<keyof typeof RPC.methods, (entrada: any) => Promise<object>>): Promise<unknown> }
}

// Objeto simples, sem importar @opencode/plugin: Plugin.define só devolve o que recebe, e assim não há nada para baixar.
export default {
  id: 'ypanel',
  async setup(ctx: Contexto) {
    const { painel, abrir, pedir, favoritos, decidir, decisoes, leitura, regra, alterou, comecou, citou, terminou, parar, sinal, conferir } = servico(ctx.location.directory, ctx.session, undefined, undefined, undefined, ctx.model)
    // O OpenCode recusa a resposta inteira se um campo vier undefined: aqui ele sai antes.
    const json = <E, S>(f: (e: E) => Promise<S>) => async (e: E): Promise<S> => JSON.parse(JSON.stringify(await f(e)))
    await ctx.rpc.register(RPC, { painel: json(painel), pedir: json(pedir), favoritos: json(favoritos), decidir: json(decidir), decisoes: json(decisoes), leitura: json(leitura), voz: json(voz), abrir: json(({ nome }) => abrir(nome)) })
    // As conversas que estão respondendo a um pedido de leitura.
    const lendo = new Set<string | undefined>()
    // Antes de a mensagem entrar na conversa: o erro é o que impede o envio, e o motivo aparece no painel.
    await ctx.session.hook('prompt', async e => {
      const recusa = await conferir(e.sessionID, e.prompt.text)
      if (recusa) throw new Error(recusa)
    })
    await ctx.session.hook('context', async e => {
      sinal(e.sessionID)
      if (pedidoEmLeitura(e)) {
        lendo.add(e.sessionID)
        for (const nome of Object.keys(e.tools ?? {})) if (!SO_LEITURA.includes(nome)) delete e.tools![nome]
        return
      }
      lendo.delete(e.sessionID)
      const text = await regra()
      if (text) e.system.push({ type: 'text', text })
    })
    // Segunda trava: a ferramenta que o modelo chamar mesmo sem ela ter sido oferecida.
    await ctx.tool.hook('execute.before', async e => {
      sinal(e.sessionID)
      comecou(e.sessionID)
      if (lendo.has(e.sessionID) && !SO_LEITURA.includes(e.tool)) throw new Error('YPanel: a leitura não pode usar esta ferramenta')
    })
    await ctx.tool.hook('execute.after', async e => {
      citou(e.sessionID, e.tool, e.input)
      if (e.status === 'completed') await alterou(e.tool, e.input)
    })
    const fins = ctx.event.subscribe({ types: ['session.execution.succeeded'] })[Symbol.asyncIterator]()
    void (async () => {
      for (let fim = await fins.next(); !fim.done; fim = await fins.next()) await terminou(fim.value?.data?.sessionID)
    })().catch(() => undefined)
    return async () => {
      parar()
      await fins.return?.()
    }
  },
}
