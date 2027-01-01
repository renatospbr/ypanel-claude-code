// As escolhas de cada chat, pelo identificador dele. Ficam no armazenamento do mod, nunca na pasta do projeto: arquivo de projeto não liga nada.
// As chaves da 0.48.0 (automatico, leitor, confirmarAntes…) só são lidas, para um chat antigo partir delas; nunca são alteradas.
import type { EngineInterface } from 'claude-code'

const LIMITE_CHATS = 200
const CHATS = 'chats'
const GIT = 'commitPorProjeto'
export const DO_CHAT = ['avisosLigados', 'mostrarLeitura', 'soAbertos', 'pedirPermissao', 'avisosCards', 'mostrarVscode', 'animacoes', 'compacto', 'filaPrompts', 'confirmarAntes']
// Como nasce todo chat novo. A última escolha feita em outro chat (ultimasEscolhas), que valia até a 0.52.0, fica gravada, sem uso.
const PADRAO: Record<string, boolean> = Object.fromEntries(DO_CHAT.map(chave => [chave, chave !== 'soAbertos' && chave !== 'filaPrompts']))

type AutomaticoDoChat = { desde: number; pausado: boolean; semConfirmacao?: number }
// criar: o modelo que a pessoa mandou usar neste chat para criar prompts, por pasta.
// automatico e leitor: por pasta de relatórios. leitor: a hora em que a leitura automática foi ligada.
export type EscolhasDoChat = { usado: number; chaves: Record<string, boolean>; automatico: Record<string, AutomaticoDoChat>; leitor: Record<string, number>; criar?: Record<string, string> }

const objeto = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v)
const completa = (c: unknown): c is EscolhasDoChat => objeto(c) && objeto(c.chaves) && objeto(c.automatico) && objeto(c.leitor)

// Dois chats podem gravar ao mesmo tempo: quem perde relê e refaz, e nenhuma escolha se perde.
async function regravar($: EngineInterface, chave: string, muda: (tudo: Record<string, any>) => Record<string, any> | Promise<Record<string, any>>) {
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const { value, version } = await $.store.get(chave, { isVersioned: true })
    if (value !== undefined && !objeto(value)) throw new Error('escolhas ilegíveis')
    const { isSet } = await $.store.set(chave, await muda(value ?? {}), { ifVersion: version })
    if (isSet) return
  }
  throw new Error('não foi possível gravar a escolha')
}

export async function todosOsChats($: EngineInterface): Promise<Record<string, EscolhasDoChat | undefined>> {
  const chats = await $.store.get(CHATS)
  if (chats !== undefined && !objeto(chats)) throw new Error('escolhas ilegíveis')
  return (chats ?? {}) as Record<string, EscolhasDoChat | undefined>
}

// Primeira vez deste chat na 0.49.0. O que já existia parte do que valia para todos; o novo, do padrão.
async function nascer($: EngineInterface, id: string): Promise<EscolhasDoChat> {
  const agora = await $.clock.now()
  const antigo = async (chave: string) => { const v = await $.store.get(chave); return objeto(v) ? v : {} }
  const desde = await antigo('leitorDesde')
  const automatico = Object.fromEntries(Object.entries(await antigo('automatico')).filter(([, a]) => a?.sessao === id).map(([pasta, a]) =>
    [pasta, { desde: agora, pausado: a.pausado !== false, ...(typeof a.semConfirmacao === 'number' && a.semConfirmacao > 0 && { semConfirmacao: a.semConfirmacao }) }]))
  const leitor = Object.fromEntries(Object.entries(await antigo('leitor')).filter(([, dono]) => dono === id).map(([pasta]) => [pasta, Number(desde[pasta]) || agora]))
  const existia = Object.keys(automatico).length + Object.keys(leitor).length > 0 || (await $.session.turns().catch(() => 0)) > 0
  if (!existia) return { usado: agora, chaves: { ...PADRAO }, automatico, leitor }
  const chaves: Record<string, boolean> = {}
  for (const chave of DO_CHAT) {
    const valor = await $.store.get(chave)
    if (typeof valor === 'boolean') chaves[chave] = valor
  }
  return { usado: agora, chaves, automatico, leitor }
}

// Lança quando está ilegível: quem chama fica com o valor seguro.
export async function lerChat($: EngineInterface): Promise<EscolhasDoChat> {
  const id = await $.session.id()
  const meu = (await todosOsChats($))[id]
  if (meu === undefined) return nascer($, id)
  if (!completa(meu)) throw new Error('escolhas ilegíveis')
  return meu
}
export async function mudarChat($: EngineInterface, muda: (c: EscolhasDoChat) => EscolhasDoChat = c => c) {
  const id = await $.session.id()
  const usado = await $.clock.now()
  await regravar($, CHATS, async todos => {
    const antes = completa(todos[id]) ? todos[id] : todos[id] === undefined ? await nascer($, id) : { usado, chaves: {}, automatico: {}, leitor: {} }
    const chats = { ...todos, [id]: { ...muda(antes), usado } }
    return Object.fromEntries(Object.entries(chats).sort(([, a], [, b]) => (Number(b?.usado) || 0) - (Number(a?.usado) || 0)).slice(0, LIMITE_CHATS))
  })
}
// Na abertura, e também quando a mesma janela começa outra conversa.
export async function guardarChat($: EngineInterface, abrindo: boolean) {
  if (!abrindo && (await todosOsChats($))[await $.session.id()] !== undefined) return
  // O registro ilegível deste chat não é trocado sozinho: só a próxima escolha da pessoa grava por cima.
  await lerChat($)
  await mudarChat($)
}

export async function gravarChave($: EngineInterface, chave: string, valor: boolean) {
  await mudarChat($, c => ({ ...c, chaves: { ...c.chaves, [chave]: valor } }))
}

// Uma por projeto, para todos os chats dele. Sem escolha própria, vale a que era de todos; ilegível, não salva.
export async function lerCommit($: EngineInterface, pasta: string) {
  try {
    const porProjeto = await $.store.get(GIT)
    if (porProjeto !== undefined && !objeto(porProjeto)) return false
    const daqui = porProjeto?.[pasta]
    return typeof daqui === 'boolean' ? daqui : (await $.store.get('commitAuto')) !== false
  } catch {
    return false
  }
}
export async function gravarCommit($: EngineInterface, pasta: string, valor: boolean) {
  await regravar($, GIT, p => ({ ...p, [pasta]: valor }))
}

// Os chats com a leitura automática ligada neste projeto. O dono antigo conta enquanto não abrir de novo.
export async function quemLeSozinho($: EngineInterface, pasta: string) {
  const chats = await todosOsChats($)
  const antigo = ((await $.store.get('leitor')) as Record<string, unknown> | undefined)?.[pasta]
  return [...Object.keys(chats).filter(id => chats[id]?.leitor?.[pasta]), ...(typeof antigo === 'string' && !chats[antigo] ? [antigo] : [])]
}
