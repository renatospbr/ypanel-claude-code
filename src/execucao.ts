// Envio dos prompts à conversa. Nada é enviado sem o "Confirmar" da pessoa no painel, a não ser com o automático que ela mesma ligou nele.
import type { Guardadas } from './escolhas.ts'
import { raizDaPasta, versaoDe } from './leitura.ts'
import {
  ESPERA_DA_RESERVA, LIMITE_LOTE, SemVez, acaoDaTrava, andamentoDe, anotar, anotarBloqueio, cabeNaFila, chatAberto, comandoDe, comNomeProtegido, conferirColado, corrigirNomes, emExecucao, envioFalhou, esperaDecisao, falaDoBloqueio, filaNoDisco, foiEnviada, gravarRegistro, lerPrompts, lerTrava, loteDe, mudarTrava,
  pareceColado, parouNoMeio, passoDaTrava, perdeuEste, podeDescartar, podeExecutar, podeRecomecar, rastroDe, registroDaVersao, repeticaoDe, reservar, sairDaTrava, temVez, tempoComum, textoDaRecusa, textoDoBloqueio, trava, versaoDoRegistro,
} from './prompts.ts'
import { foraDaEtapa, lerRevezamento, mudarRevezamento } from './prompts.ts'
import type { AcaoDaTrava, Eu, Recusa } from './prompts.ts'
import { lerFavoritos } from './favoritos.ts'
import type { Ref, Troca } from './troca.ts'
import { falado } from './voz.ts'
import type { Escolha, Escritor, Execucao, Fala, Leitor, Prompt, Prompts, Registro, Sessao, Termometro, Trava } from './tipos.ts'

// O pedaço de ctx.session que o painel usa. O envio é o mesmo da caixa de mensagem: as aprovações do OpenCode continuam valendo.
export type Sessoes = {
  get(entrada: { sessionID: string }): Promise<{ parentID?: string; title?: string; location: { directory: string }; model?: Ref }>
  // Ausente num OpenCode antigo.
  switchModel?(entrada: { sessionID: string; model: Ref }): Promise<unknown>
  prompt(entrada: { sessionID: string; text: string; delivery: 'queue'; metadata?: Record<string, unknown> }): Promise<unknown>
  wait(entrada: { sessionID: string }): Promise<unknown>
  context(entrada: { sessionID: string }): Promise<readonly {
    type: string; metadata?: Record<string, unknown>; content?: readonly { type: string; text?: string }[]
    model?: { id: string; providerID: string }; error?: { message?: string }
  }[]>
}
// direto: o clique em Executar, sem passar pela pergunta. nome e ligar: a chave dos Controles que mudou.
type Pedido = { acao: string; pausado?: boolean; escolha?: string; sessao?: string; itens?: { nome: string; sha: string }[]; direto?: boolean; semConfirmacao?: number; desde?: number; nome?: string; ligar?: boolean }
// andando: a versão da vez já foi enviada. Um a um, andando = false é a espera pela confirmação da próxima.
type Fila = { id: string; sessao: string; escolha: Escolha; auto: boolean; itens: Pick<Prompt, 'nome' | 'titulo' | 'sha'>[]; pos: number; andando: boolean; enviada?: boolean; recomeco?: boolean; igual?: boolean }
type Contagem = { sessao: string; itens: Fila['itens']; ate: number; relogio: ReturnType<typeof setTimeout> }

// desde: a hora em que foi ligado. semConfirmacao: a hora em que "Processar sem confirmação" foi ligada; ausente, desligada.
type Automatico = { pausado: boolean; desde: number; semConfirmacao?: number }
const ACOES_DA_TRAVA: string[] = ['ligar', 'desligar', 'liberar', 'liberar daqui', 'assumir'] satisfies AcaoDaTrava[]
export const relogio = { agora: () => Date.now(), dormir: (ms: number) => new Promise(r => setTimeout(r, ms)) }

// Execução e leitura usam a mesma conversa: uma de cada vez, na ordem em que chegaram.
export const umPorVez = () => {
  let fim: Promise<unknown> = Promise.resolve()
  return <T>(f: () => Promise<T>) => {
    const vez = fim.then(f)
    fim = vez.catch(() => undefined)
    return vez
  }
}
export type Turno = ReturnType<typeof umPorVez>

const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e))
const agoraISO = () => new Date().toISOString()
const igual = (a: string, b: string) => a.replaceAll('/', '\\').replace(/\\$/, '').toLowerCase() === b.replaceAll('/', '\\').replace(/\\$/, '').toLowerCase()

// A conversa principal deste projeto; nunca a de um subagente nem a de outra pasta.
export const conversaCerta = async (sessoes: Sessoes, chat: string, sessao: unknown) => {
  if (typeof sessao !== 'string' || !/^ses_[A-Za-z0-9_-]{1,80}$/.test(sessao)) throw new Error('abra uma conversa deste projeto antes de executar')
  const { location, parentID } = await sessoes.get({ sessionID: sessao })
  if (parentID || !igual(location.directory, chat)) throw new Error('esta conversa não é a principal deste projeto')
  return sessao
}

// As mesmas contas do termômetro do YPanel do Claude Code.
const termometroDe = (todos: Prompt[], agora: number, andando: boolean): Termometro | null => {
  const andamento = filaNoDisco(todos, agora)
  if (!andamento) return null
  const itens = andamento.itens.map(p => ({
    titulo: p.titulo,
    estado: (loteDe(p) ?? '') !== andamento.id ? 'na fila' : p.estado === 'executado' ? 'executado' : emExecucao(p) ? 'enviado' : p.estado as string,
  }))
  // A conversa executa em ordem: o primeiro enviado sem relatório é o que está em execução.
  const vez = itens.findIndex(i => i.estado === 'enviado')
  // Fila cancelada ou parada: nada está em execução, e o que faltava voltou a esperar a escolha da pessoa.
  if (vez < 0 && !andando && itens.filter(i => i.estado === 'executado').length < andamento.total) return null
  const p = andamento.itens[vez]
  const comum = p ? tempoComum(todos) : 0
  const curso = p && andamentoDe(p, todos, agora, comum)
  if (curso) itens[vez]!.estado = curso.fase
  const feitos = itens.filter(i => i.estado === 'executado').length
  return {
    fila: andamento.id !== '', total: Math.min(1, (feitos + (curso?.parte ?? 0)) / andamento.total), feitos, quantos: andamento.total, itens,
    atual: feitos === andamento.total ? null : {
      titulo: (itens[vez] ?? itens.find(i => i.estado !== 'executado'))?.titulo ?? 'próximo',
      parte: curso?.parte ?? 0, fase: curso?.fase ?? 'na fila', passou: curso?.passou ?? 0, comum,
    },
  }
}

export const execucaoDe = (fs: Leitor, escritor: Escritor, sessoes: Sessoes, chat: string, pastaDe: () => Promise<string>, salvar: () => Promise<unknown>, escolhas: Guardadas, contar = 10_000 - ESPERA_DA_RESERVA, turno: Turno = umPorVez(), nomear = async (ref: { id: string; providerID: string }) => ref.id, { trocar, voltar }: Troca, pessoal: string) => {
  let fila: Fila | null = null
  let aviso = ''
  let antes: Prompts = { itens: [], lendo: null }
  let ultimoHistorico: Execucao[] = []
  // Só na memória: a tela guarda o último estado no aplicativo e o devolve ao abrir. Nenhum arquivo do projeto consegue ligá-lo.
  // Um por conversa. A fila e a contagem são uma por projeto: uma execução por vez.
  const automaticos = new Map<string, Automatico>()
  let contagem: Contagem | null = null
  // De uma conversa só, ou de todas ao sair.
  const pararContagem = (sessao?: string) => {
    if (sessao && contagem?.sessao !== sessao) return
    clearTimeout(contagem?.relogio)
    contagem = null
  }
  // O último sinal de cada conversa daqui, e as que estão respondendo a um envio do painel.
  // shortcut: o trabalho de um subagente não conta como sinal da conversa que o chamou; com o painel aberto nela, conta.
  const atividade = new Map<string, number>()
  const ocupadas = new Set<string>()
  const daqui = () => [...atividade].map(([id, desde]) => ({ id, desde, situacao: ocupadas.has(id) ? 'trabalhando' as const : 'parada' as const }))
  // O envio do próprio painel também passa pela conferência do que a pessoa cola: cada um é reconhecido uma única vez.
  const saindo = new Set<string>()
  // As tentativas bloqueadas de cada conversa, até o "Entendi".
  const bloqueios = new Map<string, { id: string; versao: string; texto: string; fala: Fala | null }[]>()
  // Quando cada versão terminou, para a tela mostrar "concluído" por uns segundos.
  const terminadas = new Map<string, number>()
  let doClaude: Sessao[] | null = null
  const vivos = () => [...(doClaude ?? []).map(s => s.id), ...automaticos.keys()]
  const paradaEm = (t: Trava | null) => (p: Prompt) =>
    parouNoMeio(p, Date.now(), [...(doClaude ?? []), ...daqui()], doClaude !== null, t)
  const seguram = (itens: Prompt[]) => itens.filter(p => emExecucao(p) && foiEnviada(p))
  const euDe = async (id: string) => ({ id, nome: await sessoes.get({ sessionID: id }).then(s => s.title ?? '', () => ''), programa: 'OpenCode', por: 'OpenCode' as const })

  const raizDe = async () => {
    const raiz = await raizDaPasta(fs, await pastaDe())
    if (!raiz) throw new Error('este projeto não tem a pasta relatorios_execucoes')
    return raiz
  }
  const ler = async (raiz: string) => {
    const { itens, lendo: lido, historico } = await lerPrompts(fs, raiz, antes.itens, Date.now())
    // A cópia com o nome certo aparece na próxima verificação.
    await corrigirNomes(fs, escritor, raiz, itens).catch(() => undefined)
    // O que ainda não abre fica como estava na tela.
    const lendo = lido?.ilegivel ? antes.lendo : lido
    for (const p of itens) if (p.estado === 'executado' && antes.itens.some(a => a.nome === p.nome && emExecucao(a))) terminadas.set(p.nome, Date.now())
    antes = { itens, lendo }
    ultimoHistorico = historico ?? ultimoHistorico
    return { itens, lendo, historico: ultimoHistorico }
  }

  // Relê o prompt no disco e grava a decisão só se ele for o mesmo da tela e ninguém tiver decidido antes.
  const decidir = async (raiz: string, { nome, sha }: { nome: string; sha: string }, registro: Omit<Registro, 'hora' | 'hash'>, aceita: (p: Prompt, todos: Prompt[]) => string | boolean) => {
    const conhecido = antes.itens.find(i => i.nome === nome)
    if (!conhecido) throw new Error('prompt não encontrado')
    const versao = await versaoDoRegistro(fs, raiz, nome)
    const { itens: todos } = await lerPrompts(fs, raiz, [conhecido], Date.now(), true)
    const p = todos.find(i => i.nome === nome)
    if (!p || p.sha !== sha) throw new Error(`o arquivo da ${conhecido.titulo} mudou: confira de novo`)
    const aceito = p.gravando ? 'registro em .estado ilegível' : aceita(p, todos)
    if (aceito !== true) throw new Error(`${p.titulo} não foi alterada: ${aceito || p.estado}`)
    const hash = p.existe ? p.sha.slice(0, 8) : p.registro?.hash ?? ''
    if (!(await gravarRegistro(fs, escritor, raiz, nome, versao, { ...registro, ...(registro.estado === 'descartado' && rastroDe(p)), hora: agoraISO(), hash })))
      throw new Error(`a ${p.titulo} já foi decidida em outra conversa`)
    return p
  }
  const historiar = (raiz: string, p: Pick<Prompt, 'titulo' | 'sha'>, modo: string, resultado: string) =>
    anotar(fs, escritor, raiz, { hora: agoraISO(), versao: p.titulo, hash: p.sha.slice(0, 8), modo, resultado }).catch(e => { aviso = motivo(e) })

  // Faixa na tela, fala e uma linha no histórico. Duas iguais em 10 segundos contam como uma.
  const alertar = async (raiz: string, r: Recusa, eu: Eu) => {
    const agora = Date.now()
    if (!(await anotarBloqueio(fs, escritor, raiz, r.versao, eu, !!r.repetida, agora).catch(() => true))) return
    const id = `bloqueio|${r.versao}|${agora}`
    const fala = r.repetida ? falaDoBloqueio(id, falado(r.versao)) : null
    bloqueios.set(eu.id, [...(bloqueios.get(eu.id) ?? []).filter(b => b.versao !== r.versao), { id, versao: r.versao, texto: textoDaRecusa(r, eu, x => `\u2063${x}\u2063`), fala }].slice(-5))
  }
  // Aviso na tela da conversa, sem fala: a resposta já dada em outro chat.
  const avisar = (sessao: string, versao: string, texto: string) => {
    bloqueios.set(sessao, [...(bloqueios.get(sessao) ?? []).filter(b => b.versao !== versao), { id: `bloqueio|${versao}|${Date.now()}`, versao, texto, fala: null }].slice(-5))
  }
  // Um pedido recusado só alerta quando a versão já foi executada ou está com um chat.
  const alertarRepetida = async (raiz: string, versao: string, sessao: string) => {
    const repetida = await repeticaoDe(fs, raiz, versao, Date.now(), sessao).catch(() => null)
    if (repetida) await alertar(raiz, { versao, motivo: '', repetida }, await euDe(sessao))
  }

  // Envia a da vez e espera a conversa terminar. true: terminou com o relatório no INDEX.md.
  const enviar = async (f: Fila, raiz: string) => {
    const alvo = f.itens[f.pos]!
    const vez = `${f.pos + 1}/${f.itens.length}`
    const modo = f.auto ? `automático · fila ${vez}` : f.escolha === 'todos' ? `todos · fila ${vez}` : `um a um · ${vez}`
    const registro = { por: 'OpenCode' as const, lote: f.id, fila: vez, ...(!f.auto && { escolha: f.escolha, escolhida: f.id }) }
    const enviado = f.auto ? 'executando automaticamente' as const : 'executando' as const
    let reservado: Awaited<ReturnType<typeof reservar>>
    try {
      const conhecido = antes.itens.find(i => i.nome === alvo.nome)
      if (!conhecido || conhecido.sha !== alvo.sha) throw new Error(`o arquivo da ${alvo.titulo} mudou: confira de novo`)
      const parou = paradaEm(await lerTrava(fs, raiz))
      // Primeiro a reserva no disco: dois chats nunca enviam o mesmo prompt, nem dois prompts ao mesmo tempo.
      reservado = await reservar(fs, escritor, raiz, conhecido, await euDe(f.sessao), { estado: f.auto ? enviado : `aprovado (${f.escolha})`, ...registro }, relogio, {
        aceita: (q, todos, agora) => f.recomeco ? (podeRecomecar(q, parou(q)) ? '' : `estado: ${q.estado}`)
          : f.auto ? trava(q, todos, agora, f.id, automaticos.get(f.sessao)?.semConfirmacao) : (f.itens.length > 1 ? q.estado === 'gerado' : podeExecutar(q)) ? '' : `estado: ${q.estado}`,
        barra: q => !q.bloqueio || (q.bloqueio.regra === 'copia' && !!f.igual) || (q.bloqueio.regra === 'parou' && !!f.recomeco) ? '' : textoDoBloqueio(q.bloqueio),
        parou, onde: 'outra conversa',
        ainda: async () => fila === f && (!f.auto || temVez(await lerTrava(fs, raiz), f.sessao, Date.now())),
      })
    } catch (e) {
      // O automático que só espera a vez não é tentativa de repetir, nem quem espera outra versão terminar.
      if (!f.auto && !(e instanceof SemVez && !perdeuEste(e, alvo.nome))) await alertarRepetida(raiz, alvo.titulo, f.sessao)
      if (e instanceof SemVez) {
        if (motivo(e)) aviso = motivo(e)
        // Só esta ficou com outro chat: segue para a próxima. Com outra em execução, todas esperam.
        return e.rival && !perdeuEste(e, alvo.nome) ? 'espera' : 'pulou'
      }
      aviso = `Não enviada: ${motivo(e)}`
      await historiar(raiz, alvo, modo, `pulado: ${motivo(e)}`)
      return 'pulou'
    }
    const { p, base, enviado: horaDoEnvio } = reservado
    const regravar = async (r: Omit<Registro, 'hora' | 'hash'>, hora = agoraISO()) => {
      const gravou = await gravarRegistro(fs, escritor, raiz, p.nome, await versaoDoRegistro(fs, raiz, p.nome), { ...r, hora, hash: p.sha.slice(0, 8) })
      if (!gravou) throw new Error(`não foi possível registrar a ${p.titulo}`)
    }
    const text = comandoDe(raiz, p)
    const escolhido = await lerRevezamento(fs, raiz).then(r => (r.ligado ? r.modelos?.executar : undefined))
    try {
      if (escolhido) await trocar(f.sessao, escolhido, 'tarefa')
      saindo.add(`${f.sessao}|${text}`)
      // Vai só o comando com o hash, nunca o texto do prompt.
      await sessoes.prompt({ sessionID: f.sessao, text, delivery: 'queue' }).finally(() => saindo.delete(`${f.sessao}|${text}`))
    } catch (e) {
      await voltar(f.sessao, 'tarefa').catch(() => undefined)
      // Sem o envio, a versão não conta como executada; a que recomeçava volta ao registro de antes.
      await regravar(foiEnviada(p) ? p.registro! : { estado: 'gerado', manual: true, falhou: true }, foiEnviada(p) ? p.registro!.hora : undefined)
      await historiar(raiz, p, modo, 'não enviado')
      aviso = `O envio da ${p.titulo} falhou: ${motivo(e)}`
      return 'falhou'
    }
    const hora = agoraISO()
    await regravar({ ...base, estado: enviado, enviado: horaDoEnvio }, hora)
    await historiar(raiz, p, modo, 'enviado ao chat')
    atividade.set(f.sessao, Date.now())
    ocupadas.add(f.sessao)
    await sessoes.wait({ sessionID: f.sessao }).finally(async () => {
      ocupadas.delete(f.sessao)
      atividade.set(f.sessao, Date.now())
      await voltar(f.sessao, 'tarefa').catch(e => { aviso = `O modelo da conversa não voltou ao de antes: ${motivo(e)}` })
    })
    // O modelo que respondeu de fato, não o da etiqueta. Só se ninguém decidiu outra coisa nesse meio tempo.
    await (async () => {
      const usado = (await sessoes.context({ sessionID: f.sessao })).findLast(m => m.type === 'assistant' && m.model)?.model
      const atual = usado && await registroDaVersao(fs, raiz, p.nome)
      if (atual && atual.estado === enviado && atual.hora === hora) await regravar({ ...base, estado: enviado, enviado: horaDoEnvio, modelo: await nomear(usado) }, hora)
    })().catch(() => undefined)
    // Antes da próxima: o commit de uma versão não leva arquivos da seguinte.
    await salvar()
    if ((await ler(raiz)).itens.some(i => i.nome === p.nome && i.estado === 'executado')) return 'terminou'
    aviso = `A ${p.titulo} parou sem a linha dela no INDEX.md: veja a conversa.`
    return 'sem relatório'
  }

  const pausar = (sessao: string, pausado = true) => {
    const a = automaticos.get(sessao)
    if (a) automaticos.set(sessao, { ...a, pausado })
  }
  // Sem este registro, o automático contaria de novo o que a pessoa cancelou. Sem conseguir registrar, ele pausa.
  const segurar = async (sessao: string, raiz: string, itens: Fila['itens']) => {
    try {
      for (const alvo of itens) {
        const p = await decidir(raiz, alvo, { estado: 'gerado', manual: true }, podeExecutar)
        await historiar(raiz, p, 'automático', 'cancelado')
      }
    } catch (e) {
      pausar(sessao)
      throw e
    }
  }

  // "Todos" segue sozinha só enquanto cada versão termina com relatório; "um a um" anda uma e espera a pessoa.
  const andar = async (f: Fila, raiz: string) => {
    f.andando = true
    try {
      for (;;) {
        f.enviada = false
        const fim = await turno(async () => {
          // Cancelada enquanto esperava uma leitura: nada é enviado.
          if (fila !== f) return 'pulou'
          f.enviada = true
          return enviar(f, raiz)
        })
        const emFila = (await escolhas.ler(f.sessao)).fila
        // Cancelada: quem já foi enviado termina, os outros continuam pendentes.
        if (fila !== f) return
        // Outro prompt está com outro chat: nada desta fila sai agora, sem pausar e sem contar como erro.
        if (fim === 'espera') {
          if (f.escolha === 'um a um' && f.itens.length > 1) return
          if (f.itens.length - f.pos > 1 && !f.auto) aviso = `${aviso}. As seguintes não foram enviadas.`
          break
        }
        f.pos++
        // Sem conseguir enviar, o automático não insiste sozinho.
        if (f.auto && fim === 'falhou') pausar(f.sessao)
        const faltam = f.itens.slice(f.pos).map(i => i.titulo)
        if (faltam.length === 0) break
        if (f.escolha === 'um a um') return
        if (!emFila) break
        if (fim === 'falhou' || fim === 'sem relatório') {
          aviso = `${aviso} Fila parada: ${faltam.join(', ')} não ${faltam.length === 1 ? 'foi enviada' : 'foram enviadas'}.`
          break
        }
      }
      fila = null
    } catch (e) {
      aviso = `Fila parada: ${motivo(e)}`
      if (fila === f) fila = null
      if (f.auto) pausar(f.sessao)
    } finally {
      f.andando = false
    }
  }

  // Um pedido de cada vez: dois toques seguidos não começam duas filas.
  let ocupado: Promise<unknown> = Promise.resolve()
  const comecarAutomatico = async (c: Contagem) => {
    if (contagem !== c) return
    contagem = null
    const auto = automaticos.get(c.sessao)
    if (fila || !auto || auto.pausado) return
    const sessao = await conversaCerta(sessoes, chat, c.sessao)
    const raiz = await raizDe()
    // Quem acabou de assumir espera o segundo da trava antes de valer.
    const { ativo } = await lerTrava(fs, raiz)
    await relogio.dormir(Math.max(0, (ativo?.assumiu ?? 0) + ESPERA_DA_RESERVA - Date.now()))
    if (contagem || !temVez(await lerTrava(fs, raiz), sessao, Date.now())) return
    const { itens: todos } = await ler(raiz)
    const { semConfirmacao } = auto
    const itens = c.itens.filter(i => todos.some(p => p.nome === i.nome && p.sha === i.sha && !trava(p, todos, Date.now(), undefined, semConfirmacao)))
    if (itens.length === 0) return
    fila = { id: agoraISO(), sessao, escolha: 'todos', auto: true, pos: 0, andando: false, itens }
    aviso = ''
    void andar(fila, raiz)
  }
  // Chamado a cada verificação do painel: com ele fechado, nada novo começa sozinho.
  const conferirAutomatico = async (raiz: string, todos: Prompt[], t: Trava) => {
    if (todos.some(p => p.gravando)) return
    // Com a trava desligada pode haver mais de uma conversa ativa: conta a que ligou primeiro.
    const daVez = () => (fila || contagem ? undefined : [...automaticos].filter(([id, a]) => !a.pausado && (!t.ligada || t.ativo?.id === id)).sort(([, a], [, b]) => a.desde - b.desde)[0])
    // Sem confirmação, a chegada é anotada também enquanto outra executa: é ela que deixa o prompt esperar a vez.
    if (!daVez() && ![...automaticos.values()].some(a => a.semConfirmacao)) return
    for (const p of todos) {
      // O hash da descoberta: o que mudar depois dela exige a pessoa.
      if (p.registro || !p.estavel || p.estado !== 'gerado' || fila?.itens.some(i => i.nome === p.nome)) continue
      const registro: Registro = { estado: 'gerado', hora: agoraISO(), hash: p.sha.slice(0, 8) }
      if (await gravarRegistro(fs, escritor, raiz, p.nome, 0, registro)) p.registro = registro
    }
    const [sessao, auto] = daVez() ?? []
    if (!sessao || !auto) return
    const limite = (await escolhas.ler(sessao)).fila ? LIMITE_LOTE : 1
    // Espera quem ainda está sendo gravado, para ir tudo no mesmo lote.
    if (daVez()?.[0] !== sessao || todos.some(p => p.estado === 'gerado' && !p.estavel && p.para === 'opencode')) return
    const itens = todos.filter(p => trava(p, todos, Date.now(), undefined, auto.semConfirmacao) === '').slice(0, limite).map(({ nome, titulo, sha }) => ({ nome, titulo, sha }))
    if (itens.length === 0) return
    const c: Contagem = {
      // O último segundo é o da reserva.
      sessao, itens, ate: Date.now() + contar + ESPERA_DA_RESERVA,
      relogio: setTimeout(() => {
        void (ocupado = ocupado.catch(() => undefined).then(() => comecarAutomatico(c))).catch(e => {
          aviso = `Automático pausado: ${motivo(e)}`
          pausar(c.sessao)
        })
      }, contar),
    }
    contagem = c
  }

  const agir = async ({ acao, escolha, sessao, pausado, itens = [], direto, semConfirmacao, desde, nome, ligar }: Pedido) => {
    // A tela sempre diz de que conversa é o pedido.
    const daConversa = sessao ?? [...automaticos.keys()][0] ?? fila?.sessao ?? ''
    if (acao === 'escolher') {
      await escolhas.mudar(nome === 'git' ? '' : await conversaCerta(sessoes, chat, sessao), nome, ligar)
      // Sem a fila, o que ainda não foi enviado volta a esperar; o que já foi termina.
      if (nome === 'fila' && !ligar) {
        pararContagem(daConversa)
        if (fila?.sessao === daConversa) fila = null
      }
      return
    }
    if (acao === 'entendi') {
      bloqueios.set(daConversa, (bloqueios.get(daConversa) ?? []).filter(b => b.id !== nome))
      return
    }
    if (acao === 'sem-confirmacao') {
      const a = automaticos.get(sessao ?? '')
      if (ligar && !a) throw new Error('ligue antes o Modo automático nesta conversa')
      if (a) automaticos.set(sessao!, { pausado: a.pausado, desde: a.desde, ...(ligar && { semConfirmacao: Date.now() }) })
      return
    }
    if (acao === 'cancelar') {
      const f = fila
      fila = null
      if (f?.auto) await segurar(f.sessao, await raizDe(), f.itens.slice(f.pos + (f.andando && !f.enviada ? 0 : 1)))
      return
    }
    // Trocar de modo segura a contagem e a fila na hora; o que já foi enviado termina.
    if (acao === 'pausar' || acao === 'manual') {
      pararContagem(daConversa)
      if (fila?.sessao === daConversa) fila = null
      if (acao === 'pausar') return pausar(daConversa)
      automaticos.delete(daConversa)
      await mudarTrava(fs, escritor, await raizDe(), t => sairDaTrava(t, daConversa)).catch(() => undefined)
      return
    }
    if (acao === 'retomar') {
      if (!automaticos.has(daConversa)) throw new Error('o automático está desligado')
      pausar(daConversa, false)
      return
    }
    const raiz = await raizDe()
    // nome: ligar, desligar ou refazer; outro valor é o código do favorito que a pessoa escolheu.
    if (acao === 'revezamento') {
      const geral = (['ligar', 'desligar', 'refazer'] as const).find(a => a === nome)
      return geral ? mudarRevezamento(fs, escritor, raiz, geral) : mudarRevezamento(fs, escritor, raiz, 'usar', (await lerFavoritos(fs, pessoal)).lista.find(x => x.id === nome))
    }
    if (acao === 'modelo-de-criar') {
      const daqui = await conversaCerta(sessoes, chat, sessao)
      if (ocupadas.has(daqui)) throw new Error('espere a execução terminar para trocar o modelo')
      if (!ligar) return voltar(daqui, 'criar')
      const r = await lerRevezamento(fs, raiz)
      if (!r.ligado || r.criar !== 'OpenCode' || !r.modelos?.criar) throw new Error('o modelo de criar não é deste programa')
      return trocar(daqui, r.modelos.criar, 'criar')
    }
    if (acao === 'ligar') {
      if (fila && fila.sessao === sessao) throw new Error('espere a fila terminar para ligar o automático')
      automaticos.set(await conversaCerta(sessoes, chat, sessao), { pausado: pausado === true, desde: typeof desde === 'number' && desde > 0 && desde <= Date.now() ? desde : Date.now(), ...(typeof semConfirmacao === 'number' && semConfirmacao > 0 && semConfirmacao <= Date.now() && { semConfirmacao }) })
      aviso = ''
      return
    }
    if (acao === 'cancelar-contagem') {
      const c = contagem?.sessao === daConversa ? contagem : null
      pararContagem(daConversa)
      if (c) await segurar(c.sessao, raiz, c.itens)
      return
    }
    if (acao === 'trava') {
      if (!ACOES_DA_TRAVA.includes(nome ?? '')) throw new Error('pedido recusado')
      const { id, nome: titulo, programa: onde } = await euDe(await conversaCerta(sessoes, chat, sessao))
      const parou = paradaEm(await lerTrava(fs, raiz))
      const emCurso = seguram((await ler(raiz)).itens)
      await mudarTrava(fs, escritor, raiz, t => acaoDaTrava(t, nome as AcaoDaTrava, { id, nome: titulo, programa: onde }, Date.now(), vivos(), emCurso.length > 0, emCurso.some(p => !parou(p))))
      return
    }
    if (acao === 'proxima' || acao === 'pular') {
      const f = fila
      if (!f || f.andando) throw new Error('não há versão esperando a sua confirmação')
      if (f.itens[f.pos]!.sha !== itens[0]?.sha) throw new Error('a versão da vez mudou: confira de novo')
      aviso = ''
      if (acao === 'proxima') void andar(f, raiz)
      else if (++f.pos >= f.itens.length) fila = null
      return
    }
    const { itens: todos } = await ler(raiz)
    const alvos = itens.map(i => {
      const p = todos.find(t => t.nome === i.nome)
      if (!p || p.sha !== i.sha) throw new Error(`${p?.titulo ?? 'um prompt'} mudou: confira de novo`)
      return p
    })
    if (alvos.length === 0 || alvos.length > LIMITE_LOTE || new Set(alvos).size !== alvos.length) throw new Error(`escolha de 1 a ${LIMITE_LOTE} prompts`)
    if (acao === 'descartar') {
      aviso = ''
      const parou = paradaEm(await lerTrava(fs, raiz))
      for (const alvo of alvos) {
        const p = await decidir(raiz, alvo, { estado: 'descartado' }, q => podeDescartar({ ...q, estavel: true }, parou(q)))
        await historiar(raiz, p, 'manual', 'descartado')
      }
      return
    }
    const recomeco = acao === 'recomecar'
    if (!recomeco && (acao !== 'executar' || (escolha !== 'todos' && escolha !== 'um a um'))) throw new Error('pedido recusado')
    const fora = foraDaEtapa(await lerRevezamento(fs, raiz), 'executar', 'OpenCode')
    if (fora) throw new Error(fora)
    if (fila) throw new Error('já existe uma fila neste projeto')
    if (recomeco && (direto || alvos.length !== 1 || alvos[0]!.bloqueio?.regra !== 'parou' || !podeRecomecar(alvos[0]!, paradaEm(await lerTrava(fs, raiz))(alvos[0]!)))) throw new Error('esta versão não está parada no meio: confira de novo')
    const barrado = !recomeco && alvos.find(p => p.bloqueio && p.bloqueio.regra !== 'copia')
    if (barrado) throw new Error(`${barrado.titulo}: ${textoDoBloqueio(barrado.bloqueio!)}`)
    if (!recomeco && !alvos.every(alvos.length > 1 ? cabeNaFila : podeExecutar)) throw new Error('um dos prompts não pode ser executado: confira de novo')
    // A trava fica aqui, e não só na tela.
    const nesta = await conversaCerta(sessoes, chat, sessao)
    const { confirmar, fila: emFila } = await escolhas.ler(nesta)
    if (direto && (confirmar || alvos.some(p => p.para !== 'opencode' || p.bloqueio))) throw new Error('falta a sua confirmação no painel')
    if (alvos.length > 1 && !emFila) throw new Error('a fila de prompts está desligada')
    pararContagem(nesta)
    fila = {
      id: agoraISO(), sessao: nesta, escolha: recomeco ? 'um a um' : escolha as Escolha, ...(recomeco && { recomeco }), ...(alvos.length === 1 && { igual: true }), auto: false, pos: 0, andando: false,
      itens: alvos.map(({ nome, titulo, sha }) => ({ nome, titulo, sha })),
    }
    aviso = ''
    void andar(fila, raiz)
  }

  return {
    pedir: (pedido: Pedido) => (ocupado = ocupado.catch(() => undefined).then(() => agir(pedido)).catch(async e => {
      if (pedido.sessao && ['executar', 'recomecar', 'proxima'].includes(pedido.acao)) {
        const raiz = await raizDe().catch(() => null)
        for (const { nome } of raiz ? pedido.itens ?? [] : []) await alertarRepetida(raiz!, versaoDe(nome), pedido.sessao)
      }
      throw e
    })),
    // Trabalho visto numa conversa: conta como sinal dela.
    sinal(sessao?: string) {
      if (sessao) atividade.set(sessao, Date.now())
    },
    // O que a pessoa vai enviar numa conversa. Devolve a recusa, ou '' para passar.
    async conferir(sessao: string, texto: string) {
      if (saindo.delete(`${sessao}|${texto}`) || !pareceColado(texto)) return ''
      const raiz = await raizDaPasta(fs, await pastaDe())
      if (!raiz) return ''
      const eu = await euDe(await conversaCerta(sessoes, chat, sessao))
      const r = await conferirColado(fs, escritor, raiz, texto, eu, relogio, paradaEm(await lerTrava(fs, raiz)))
      if (!r || !('recusa' in r)) return ''
      await alertar(raiz, r.recusa, eu)
      return textoDaRecusa(r.recusa, eu)
    },
    avisar,
    // Ao sair: a contagem não sobra correndo.
    parar() {
      pararContagem()
      automaticos.clear()
    },
    // sessao: a conversa à vista; sem ela, a primeira com o automático ligado. claude: as sessões do Claude abertas neste projeto.
    async ver(sessao?: string, claude: Sessao[] | null = null) {
      doClaude = claude
      const raiz = await raizDe()
      const { itens, lendo, historico } = await ler(raiz)
      const andando = seguram(itens)
      const fora = foraDaEtapa(await lerRevezamento(fs, raiz), 'executar', 'OpenCode')
      // O sinal de vida das conversas daqui, e a vez que passa quando pode. Sem conseguir gravar, nada assume.
      for (const [id, a] of automaticos) {
        const { nome, programa } = await euDe(id)
        await mudarTrava(fs, escritor, raiz, t => fora ? sairDaTrava(t, id) : passoDaTrava(t, { id, nome, programa, hora: a.desde }, Date.now(), vivos(), chat => andando.some(p => p.registro!.chat !== chat))).catch(() => undefined)
      }
      const t = await lerTrava(fs, raiz)
      // Fora do programa escolhido, as conversas daqui não seguram a vez nem enviam sozinhas.
      if (!fora) await conferirAutomatico(raiz, itens, t)
      const esta = sessao ?? [...automaticos.keys()][0] ?? ''
      const meu = automaticos.get(esta)
      const aqui = !fora && (!t.ligada || t.ativo?.id === esta || (!t.ilegivel && !t.ativo && t.espera.every(c => c.id === esta)))
      const conta = contagem && (!sessao || contagem.sessao === sessao) ? contagem : null
      const parou = paradaEm(t)
      const ligado = !!meu && aqui && !meu.pausado && !fila && !conta
      const naFila = new Set(fila?.itens.map(i => i.nome))
      const curto = (p: Prompt) => ({
        nome: p.nome, titulo: p.titulo, sha: p.sha, estado: p.estado, motivo: p.motivo, projeto: p.projeto, ...(p.para && { para: p.para }), existe: p.existe, tamanho: p.tamanho, mtimeMs: p.mtimeMs,
        travado: ligado && esperaDecisao(p) ? trava(p, itens, Date.now(), undefined, meu?.semConfirmacao) : '',
        // O nome do chat vai entre marcas: a tela não o traduz.
        ...(p.bloqueio && { bloqueio: { regra: p.bloqueio.regra, texto: textoDoBloqueio(p.bloqueio, x => `\u2063${x}\u2063`) } }), parada: p.bloqueio?.regra === 'parou' && podeRecomecar(p, parou(p)),
        espera: esperaDecisao(p) && !naFila.has(p.nome), pode: podeExecutar(p), cabe: cabeNaFila(p),
        // Só o comando com o hash, para copiar; o texto do prompt nunca sai do arquivo.
        ...(envioFalhou(p) && { comando: comandoDe(raiz, p) }), descarta: podeDescartar(p, parou(p)),
        ...(emExecucao(p) && { andando: true, desde: Date.parse(p.registro?.hora ?? '') || 0 }), ...(p.registro?.por && { por: p.registro.por, ...(p.registro.chat && { chat: p.registro.chat }) }), ...(terminadas.has(p.nome) && { fim: terminadas.get(p.nome) }),
      })
      const lista = itens.map(curto)
      const avisados = bloqueios.get(esta) ?? []
      return {
        completo: { itens, lendo },
        falas: avisados.flatMap(b => b.fala ?? []),
        tela: {
          lista,
          pendentes: lista.filter(p => p.espera),
          executando: lista.filter(p => p.andando),
          bloqueios: avisados.map(({ id, texto }) => ({ id, texto })),
          fila: fila && { sessao: fila.sessao, escolha: fila.escolha, pos: fila.pos, andando: fila.andando, auto: fila.auto, itens: fila.itens },
          automatico: meu ? { sessao: esta, ...meu, aqui } : null, contagem: conta && { itens: conta.itens, falta: Math.max(0, conta.ate - Date.now()) },
          trava: {
            ligada: t.ligada, ilegivel: !!t.ilegivel, passar: !!t.passar, soParadas: andando.length > 0 && andando.every(parou),
            ativo: t.ativo && { id: t.ativo.id, nome: t.ativo.nome, programa: t.ativo.programa, aberto: chatAberto(t.ativo, Date.now(), vivos()) },
            espera: t.espera.filter(c => c.id !== esta && chatAberto(c, Date.now(), vivos())).map(c => c.nome),
          },
          aviso, historico: historico.map(h => ({ ...h, resultado: comNomeProtegido(h.resultado, x => `\u2063${x}\u2063`) })), lendo, termometro: termometroDe(itens, Date.now(), fila !== null),
        },
      }
    },
  }
}
