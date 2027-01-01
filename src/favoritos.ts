// Mesmas regras de hooks/favoritos.ts do YPanel do Claude Code.
import { lerArquivo, mascarar } from './leitura.ts'
import type { Combinacao, Escritor, Etapa, Favorito, Leitor, Modelo, Programa } from './tipos.ts'

// Os modelos de cada etapa e as combinações guardadas pela pessoa. Ficam na pasta pessoal: as mesmas em todos os projetos e nos três programas.
export const PROGRAMAS: Programa[] = ['Claude Desktop', 'VS Code', 'OpenCode']
export const ETAPAS: Etapa[] = ['criar', 'executar', 'ler']
export const MODELOS_CLAUDE: Modelo[] = [{ id: 'haiku', nome: 'Haiku' }, { id: 'sonnet', nome: 'Sonnet' }, { id: 'opus', nome: 'Opus' }]
// Sem fornecedor: o OpenCode acha o DeepSeek dele na hora da tarefa.
export const DEEPSEEK: Modelo = { id: 'deepseek', nome: 'DeepSeek' }
const FAVORITOS = 'favoritos.json'
const MODELOS = 'modelos.json'
const LIMITE_FAVORITOS = 20
const LIMITE_NOME = 40
const CODIGO = /^[\w.:/@+~-]{1,120}$/
const numaLinha = (v: unknown, limite: number) => mascarar(String(v ?? '').replace(/\s+/g, ' ')).trim().slice(0, limite)

// undefined: o do chat. Fable nunca vale, nem escrito à mão no arquivo.
const modeloDe = (programa: Programa, m: any): Modelo | undefined => {
  if (m === undefined || m === null) return undefined
  const doClaude = MODELOS_CLAUDE.find(x => x.id === m.id)
  if (programa !== 'OpenCode') {
    if (!doClaude) throw new Error('modelo desconhecido')
    return doClaude
  }
  if (m.id === DEEPSEEK.id && m.fornecedor === undefined) return DEEPSEEK
  if ([m.id, m.fornecedor].some(x => typeof x !== 'string' || !CODIGO.test(x)) || /fable/i.test(`${m.id} ${m.nome}`)) throw new Error('modelo desconhecido')
  return { id: m.id, fornecedor: m.fornecedor, nome: numaLinha(m.nome, 80) || m.id }
}
export const modelosDe = (r: any): { modelos?: Combinacao['modelos'] } => {
  const modelos = Object.fromEntries(ETAPAS.flatMap(e => {
    const m = modeloDe(r[e], r.modelos?.[e])
    return m ? [[e, m]] : []
  }))
  return Object.keys(modelos).length > 0 ? { modelos } : {}
}
export const combinacaoDe = (r: any): Combinacao => {
  if (ETAPAS.some(e => !PROGRAMAS.includes(r?.[e]))) throw new Error('escolha antes os três programas')
  return { criar: r.criar, executar: r.executar, ler: r.ler, ...modelosDe(r) }
}
const codigoDe = (m?: Modelo) => (m ? `${m.fornecedor ?? ''}/${m.id}` : '')
export const mesmaCombinacao = (a: Partial<Combinacao>, b: Partial<Combinacao>) =>
  ETAPAS.every(e => a[e] === b[e] && codigoDe(a.modelos?.[e]) === codigoDe(b.modelos?.[e]))
export const quemFaz = (r: Partial<Combinacao>, etapa: Etapa) => `${r[etapa]}${r.modelos?.[etapa] ? ` · ${r.modelos[etapa]!.nome}` : ''}`
// O nome do modelo como vai na etiqueta: maiúsculas sem acento, números, espaço, ponto e hífen.
export const nomeNaEtiqueta = (nome: string) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9. -]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim()

const PRONTOS: Favorito[] = [
  { id: 'economico', nome: 'Econômico', criar: 'OpenCode', executar: 'VS Code', ler: 'OpenCode', modelos: { criar: DEEPSEEK, executar: MODELOS_CLAUDE[2], ler: DEEPSEEK } },
  { id: 'so-claude', nome: 'Só Claude', criar: 'Claude Desktop', executar: 'VS Code', ler: 'Claude Desktop', modelos: { criar: MODELOS_CLAUDE[0], executar: MODELOS_CLAUDE[2], ler: MODELOS_CLAUDE[1] } },
  { id: 'so-opencode', nome: 'Só OpenCode', criar: 'OpenCode', executar: 'OpenCode', ler: 'OpenCode', modelos: { criar: DEEPSEEK, executar: DEEPSEEK, ler: DEEPSEEK } },
]
const falta = (e: unknown) => /ENOENT/.test((e as Error).message)
const favoritoDe = (f: any): Favorito => {
  const nome = numaLinha(f?.nome, LIMITE_NOME)
  if (!/^[a-z0-9-]{1,40}$/.test(f?.id) || !nome) throw new Error('favorito fora do formato')
  return { id: f.id, nome, ...combinacaoDe(f) }
}
export const favoritoNoProjeto = (f: any) => ({ id: String(f?.id ?? '').slice(0, LIMITE_NOME), nome: numaLinha(f?.nome, LIMITE_NOME) })
const abrirJson = async (fs: Leitor, pasta: string, nome: string, aceito: RegExp, limite: number) => {
  const { texto, cortado } = await lerArquivo(fs, pasta, nome, aceito, limite)
  if (cortado) throw new Error('arquivo grande demais')
  return JSON.parse(texto)
}
// Sem arquivo, valem os prontos. Ilegível, a lista some da tela e nada é gravado por cima.
export const lerFavoritos = async (fs: Leitor, pasta: string): Promise<{ lista: Favorito[]; ilegivel?: true }> => {
  try {
    const r = await abrirJson(fs, pasta, FAVORITOS, /^favoritos\.json$/, 64 * 1024)
    if (!Array.isArray(r?.favoritos) || r.favoritos.length > LIMITE_FAVORITOS) throw new Error('favoritos fora do formato')
    return { lista: r.favoritos.map(favoritoDe) }
  } catch (e) {
    return falta(e) ? { lista: PRONTOS } : { lista: [], ilegivel: true }
  }
}
const versaoDoArquivo = (fs: Leitor, caminho: string) => fs.stat(caminho).then(i => i.version ?? 0, e => {
  if (falta(e)) return 0
  throw e
})
// Dois programas ao mesmo tempo: quem perde relê e refaz, e nenhum favorito se perde.
const mudarFavoritos = async (fs: Leitor, escritor: Escritor, pasta: string, muda: (lista: Favorito[]) => Favorito[]) => {
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const versao = await versaoDoArquivo(fs, `${pasta}\\${FAVORITOS}`)
    const { lista, ilegivel } = await lerFavoritos(fs, pasta)
    if (ilegivel) throw new Error('os favoritos estão ilegíveis, e nada foi gravado por cima')
    if ((await escritor.write(`${pasta}\\${FAVORITOS}`, `${JSON.stringify({ favoritos: muda(lista) })}\n`, { ifVersion: versao })).isSet) return
  }
  throw new Error('a escolha mudou em outro programa: tente de novo')
}
// Com id, altera aquele; sem, cria. O projeto que já usa o favorito não muda: ele tem a cópia das escolhas.
export const salvarFavorito = async (fs: Leitor, escritor: Escritor, pasta: string, dados: { id?: string; nome: string } & Partial<Combinacao>) => {
  const nome = numaLinha(dados.nome, LIMITE_NOME)
  if (!nome) throw new Error('dê um nome ao favorito')
  const combinacao = combinacaoDe(dados)
  const novo = `f${(await fs.agora()).toString(36)}`
  await mudarFavoritos(fs, escritor, pasta, lista => {
    if (lista.some(f => f.id !== dados.id && f.nome.toLowerCase() === nome.toLowerCase())) throw new Error('já existe um favorito com este nome')
    if (dados.id) {
      if (!lista.some(f => f.id === dados.id)) throw new Error('este favorito não existe mais')
      return lista.map(f => (f.id === dados.id ? { id: f.id, nome, ...combinacao } : f))
    }
    if (lista.length >= LIMITE_FAVORITOS) throw new Error(`o limite é de ${LIMITE_FAVORITOS} favoritos`)
    let id = novo
    while (lista.some(f => f.id === id)) id += 'x'
    return [...lista, { id, nome, ...combinacao }]
  })
}
export const removerFavorito = (fs: Leitor, escritor: Escritor, pasta: string, id: string) =>
  mudarFavoritos(fs, escritor, pasta, lista => lista.filter(f => f.id !== id))

// Os modelos do OpenCode, publicados por ele para os programas do Claude também mostrarem. Falhou: lista vazia.
export const lerModelos = async (fs: Leitor, pasta: string): Promise<Modelo[]> => {
  try {
    const r = await abrirJson(fs, pasta, MODELOS, /^modelos\.json$/, 512 * 1024)
    return (r.modelos as unknown[]).flatMap(m => { try { return modeloDe('OpenCode', m) ?? [] } catch { return [] } })
  } catch {
    return []
  }
}
// O usado agora vai para a frente; os outros ficam na ordem em que estavam.
export const publicarModelos = async (fs: Leitor, escritor: Escritor, pasta: string, todos: Modelo[], usado = '') => {
  const versao = await versaoDoArquivo(fs, `${pasta}\\${MODELOS}`)
  const antes = (await lerModelos(fs, pasta)).map(codigoDe)
  const vez = (m: Modelo) => (codigoDe(m) === usado ? -1 : antes.includes(codigoDe(m)) ? antes.indexOf(codigoDe(m)) : antes.length + (/deepseek/i.test(m.id) ? 0 : 1) + (m.fornecedor === 'openrouter' ? 2 : 0))
  const modelos = todos.filter(m => !/fable/i.test(`${m.id} ${m.nome}`)).map(m => ({ m, v: vez(m) })).sort((a, b) => a.v - b.v).map(({ m }) => m)
  await escritor.write(`${pasta}\\${MODELOS}`, `${JSON.stringify({ modelos })}\n`, { ifVersion: versao })
  return modelos
}

// O backup em tempo real é de outro programa, a Sincronia: ela publica aqui os dispositivos conectados, e o painel só grava qual usar.
const BACKUP = 'backup.json'
const DESTINO = 'backup-destino.json'
const SERIE = /^[0-9A-F]{8}$/
const GB = 1024 ** 3
export type Dispositivo = { serie: string; nome: string; letra: string; aparelho: string; livre: number; total: number; impede: string }
export type Envio = { fase: 'enviando' | 'feito'; arquivos: number; arquivo: string; parte: number | null }
export type Backup = { estado: 'em dia' | 'conferindo' | 'parado' | 'desligada'; falhas: number; envio: Envio | null; escolhido: string; nome: string; lista: Dispositivo[] }
// Sem a Sincronia instalada, ou com o arquivo ilegível: null, e o bloco não aparece.
export const lerBackup = async (fs: Leitor, pasta: string): Promise<Backup | null> => {
  try {
    const r = await abrirJson(fs, pasta, BACKUP, /^backup\.json$/, 64 * 1024)
    if (!Array.isArray(r?.dispositivos) || !Number.isFinite(r.hora)) return null
    const lista = r.dispositivos.slice(0, 20).map((d: any): Dispositivo => ({
      serie: SERIE.test(d?.serie) ? d.serie : '', nome: numaLinha(d?.nome, LIMITE_NOME), letra: /^[A-Z]$/.test(d?.letra) ? d.letra : '?', aparelho: numaLinha(d?.aparelho, 60),
      livre: Math.round((Number(d?.livre) || 0) / GB), total: Math.round((Number(d?.total) || 0) / GB), impede: numaLinha(d?.impede, 80),
    }))
    // O que a pessoa acabou de escolher vale antes de a Sincronia trocar; sem escolha, o que ela usa.
    const escolha = await abrirJson(fs, pasta, DESTINO, /^backup-destino\.json$/, 4096).catch(e => (falta(e) ? r.escolhido : null))
    const idade = (await fs.agora()) - r.hora
    const estado = idade > 60_000 ? 'desligada' : r.estado === 'em dia' || r.estado === 'parado' ? r.estado : 'conferindo'
    const v = idade < 15_000 && estado !== 'parado' && (r.envio?.fase === 'enviando' || r.envio?.fase === 'feito') ? r.envio : null
    const envio = v && { fase: v.fase, arquivos: Math.max(1, Math.round(Number(v.arquivos) || 1)), arquivo: numaLinha(v.arquivo, 60), parte: Number.isFinite(v.parte) ? Math.min(99, Math.max(0, Math.round(v.parte))) : null }
    return { estado, envio, falhas: Number(r.falhas) || 0, escolhido: SERIE.test(escolha?.serie) ? escolha.serie : '', nome: numaLinha(escolha?.nome, LIMITE_NOME), lista }
  } catch {
    return null
  }
}
export const escolherDispositivo = async (fs: Leitor, escritor: Escritor, pasta: string, serie: string) => {
  const versao = await versaoDoArquivo(fs, `${pasta}\\${DESTINO}`)
  const backup = await lerBackup(fs, pasta)
  const d = serie ? backup?.lista.find(x => x.serie === serie) : undefined
  if (!d) throw new Error('este dispositivo não está mais conectado')
  if (d.impede) throw new Error(`este dispositivo não serve: ${d.impede}`)
  if (backup!.estado === 'desligada') throw new Error('a Sincronia está desligada, e nada foi trocado')
  if (!(await escritor.write(`${pasta}\\${DESTINO}`, `${JSON.stringify({ serie, nome: d.nome, aparelho: d.aparelho })}\n`, { ifVersion: versao })).isSet) throw new Error('a escolha mudou em outro programa: tente de novo')
}
