// As chaves da tela que o serviço também obedece, até com o painel fechado. Ficam na pasta pessoal: arquivo de projeto não muda nenhuma.
// Confirmar, fila e leitura automática são de cada conversa, e a nova nasce no padrão; o git é do projeto. O opencode.json, da 0.48.0, só é lido, nunca alterado.
import { lerArquivo } from './leitura.ts'
import type { Escritor, Leitor } from './tipos.ts'
import type { Motivo, Ref } from './troca.ts'

const ANTIGO = 'opencode.json'
const ARQUIVO = 'conversas.json'
const LIMITE_CONVERSAS = 200
const HORA = 60 * 60_000
export type Escolhas = { confirmar: boolean; fila: boolean; git: boolean }
// leitura: por pasta de relatórios, a hora em que a automática foi ligada.
// existia: já tinha pedidos quando a 0.49.0 a viu pela primeira vez; a tela parte disto para as chaves dela.
// trocas: o modelo que estava na conversa antes de o painel trocar.
export type Trocas = Partial<Record<Motivo, { de?: Ref; para: Ref }>>
type Conversa = { usado: number; existia: boolean; confirmar: boolean; fila: boolean; leitura: Record<string, number>; trocas?: Trocas }
// ultimas: a última escolha feita, que até a 0.52.0 valia para a conversa nova. Fica no arquivo, sem uso.
type Tudo = { conversas: Record<string, Conversa>; ultimas: { fila?: boolean }; git: Record<string, boolean> }

const objeto = (v: any) => typeof v === 'object' && v !== null && !Array.isArray(v)
const falta = (e: unknown) => /ENOENT/.test(e instanceof Error ? e.message : '')

// existia: a conversa já tinha pedidos antes da 0.49.0. herdada: a hora da leitura automática que era de todas, ou 0.
export const escolhasDe = (fs: Leitor, escritor: Escritor, pasta: string, projetoDe: () => Promise<string>, existia: (sessao: string) => Promise<boolean>, herdada: () => Promise<number>) => {
  const antigas = async (): Promise<Escolhas> => {
    try {
      const r = JSON.parse((await lerArquivo(fs, pasta, ANTIGO, /^opencode\.json$/, 4096)).texto)
      return { confirmar: r?.confirmar !== false, fila: r?.fila === true, git: r?.git === true }
    } catch (e) {
      // Sem arquivo, vale o padrão. Ilegível, vale o mais seguro: confirma, um por vez e sem commit.
      return { confirmar: true, fila: falta(e), git: falta(e) }
    }
  }
  const abrir = async (): Promise<Tudo> => {
    try {
      const { texto, cortado } = await lerArquivo(fs, pasta, ARQUIVO, /^conversas\.json$/, 256 * 1024)
      const t = cortado ? null : JSON.parse(texto)
      if (!objeto(t) || ![t.conversas, t.ultimas, t.git].every(objeto)) throw new Error('escolhas ilegíveis')
      return t
    } catch (e) {
      if (falta(e)) return { conversas: {}, ultimas: {}, git: {} }
      throw e
    }
  }
  // Duas conversas ou dois programas ao mesmo tempo: quem perde relê e refaz, e nenhuma escolha se perde.
  let vez: Promise<unknown> = Promise.resolve()
  const regravar = (muda: (t: Tudo) => Promise<Tudo>) => {
    const feita = vez.then(async () => {
      for (let tentativa = 0; tentativa < 10; tentativa++) {
        const versao = await fs.stat(`${pasta}\\${ARQUIVO}`).then(i => i.version ?? 0, e => {
          if (falta(e)) return 0
          throw e
        })
        const t = await muda(await abrir())
        const conversas = Object.fromEntries(Object.entries(t.conversas).sort(([, a], [, b]) => b.usado - a.usado).slice(0, LIMITE_CONVERSAS))
        if ((await escritor.write(`${pasta}\\${ARQUIVO}`, `${JSON.stringify({ ...t, conversas })}\n`, { ifVersion: versao })).isSet) return
      }
      throw new Error('a escolha mudou em outro programa: tente de novo')
    })
    vez = feita.catch(() => undefined)
    return feita
  }
  const nascer = async (sessao: string): Promise<Conversa> => {
    const usado = Date.now()
    if (!(await existia(sessao))) return { usado, existia: false, confirmar: true, fila: true, leitura: {} }
    const velhas = await antigas()
    return { usado, existia: true, confirmar: velhas.confirmar, fila: velhas.fila, leitura: {} }
  }
  // A leitura automática de antes não tinha dono: fica com a primeira conversa antiga que abrir. 0 é a que a pessoa desligou.
  const herdar = async (t: Tudo, c: Conversa): Promise<Conversa> => {
    const projeto = await projetoDe()
    if (!c.existia || c.leitura?.[projeto] !== undefined || Object.values(t.conversas).some(o => o.leitura?.[projeto])) return c
    const desde = await herdada().catch(() => 0)
    return desde ? { ...c, leitura: { ...c.leitura, [projeto]: desde } } : c
  }
  const mudarConversa = (sessao: string, muda: (c: Conversa) => Conversa) =>
    regravar(async t => ({ ...t, conversas: { ...t.conversas, [sessao]: { ...muda(await herdar(t, t.conversas[sessao] ?? (await nascer(sessao)))), usado: Date.now() } } }))
  const lerGit = async () => {
    try {
      const daqui = (await abrir()).git[await projetoDe()]
      return typeof daqui === 'boolean' ? daqui : (await antigas()).git
    } catch {
      return false
    }
  }
  return {
    lerGit,
    // Sem conversa, só o que é do projeto vale; o resto fica no seguro.
    async ler(sessao?: string): Promise<Escolhas & { leitura: number; existia: boolean }> {
      const git = await lerGit()
      try {
        const t = await abrir()
        if (!sessao) return { ...(await antigas()), git, leitura: 0, existia: true }
        const antes = t.conversas[sessao]
        let c = await herdar(t, antes ?? (await nascer(sessao)))
        if (c !== antes || Date.now() - c.usado > HORA) c = await mudarConversa(sessao, atual => atual).then(async () => (await abrir()).conversas[sessao] ?? c, () => c)
        return { confirmar: c.confirmar !== false, fila: c.fila === true, git, existia: c.existia === true, leitura: Number(c.leitura?.[await projetoDe()]) || 0 }
      } catch {
        return { confirmar: true, fila: false, git, leitura: 0, existia: false }
      }
    },
    async mudar(sessao: string, nome: unknown, valor: unknown) {
      if ((nome !== 'confirmar' && nome !== 'fila' && nome !== 'git') || typeof valor !== 'boolean') throw new Error('pedido recusado')
      if (nome === 'git') {
        const projeto = await projetoDe()
        return regravar(async t => ({ ...t, git: { ...t.git, [projeto]: valor } }))
      }
      await mudarConversa(sessao, c => ({ ...c, [nome]: valor }))
    },
    trocas: async (sessao: string): Promise<Trocas> => (await abrir()).conversas[sessao]?.trocas ?? {},
    mudarTroca: (sessao: string, motivo: Motivo, troca?: Trocas[Motivo]) => mudarConversa(sessao, c => ({ ...c, trocas: { ...c.trocas, [motivo]: troca } })),
    async mudarLeitura(sessao: string, desde: number) {
      const projeto = await projetoDe()
      await mudarConversa(sessao, c => ({ ...c, leitura: { ...c.leitura, [projeto]: desde } }))
    },
    // As outras conversas com a leitura automática ainda valendo neste projeto.
    async outrasLendo(sessao: string, desde: number) {
      const projeto = await projetoDe()
      return Object.entries((await abrir()).conversas).some(([id, c]) => id !== sessao && !!c.leitura?.[projeto] && c.leitura[projeto] >= desde)
    },
  }
}
export type Guardadas = ReturnType<typeof escolhasDe>
