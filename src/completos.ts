// Mesmas regras de hooks/completos.ts do YPanel do Claude Code; tests/painel.test.mjs acusa se as duas cópias divergirem.
import { abrirLeitura, abrirPrompt, leituraDe, lerArquivo, listar, mascarar, raizDasLeituras } from './leitura.ts'
import { AUTORES, gravar, lerGravado, pastaEstado, pastaPrompts, registroDaVersao, subpasta, versaoGravada } from './prompts.ts'
import type { Escritor, Leitor, Registro } from './tipos.ts'

// Um arquivo por versão em relatorios_execucoes\completos, com a leitura, o relatório e o prompt. Sem IA; os originais só são lidos.
const VERSAO_DOCUMENTO = '1.4'
const MONTADO = '> Montado pelo YPanel'
const LIMITE_COMPLETO = 4 * 1024 * 1024
const data = (ms: number) => new Date(ms - 3 * 3_600_000).toISOString().replace(/^(\d+)-(\d+)-(\d+)T(\d+:\d+).*/, '$3/$2/$1 $4')

type Parte = { texto: string; cortado: boolean } | null
const secao = (titulo: string, lido: Parte) =>
  `## ${titulo}\n\n${!lido ? 'não encontrado' : `${lido.cortado ? '(arquivo grande: aqui está só o começo)\n\n' : ''}${lido.texto.trim() || '(arquivo vazio)'}`}\n`

// Quem fez cada etapa: o modelo que respondeu de verdade, anotado pelo painel no fim da resposta que gravou o arquivo.
export type Autor = { por: string; modelos: string[]; hora: number }
export type Autores = { execucao?: Autor; relatorio?: Autor; leitura?: Autor }
const ETAPAS = ['execucao', 'relatorio', 'leitura'] as const
const autoresDe = (nome: string) => nome.toLowerCase().replace(/\.md$/, '.autores.json')
const limpo = (texto: unknown) => mascarar(String(texto)).replace(/\s+/g, ' ').trim().slice(0, 80)
export const lerAutores = async (fs: Leitor, raiz: string, nome: string): Promise<Autores> => {
  const estado = (await subpasta(fs, pastaPrompts(raiz))) && (await subpasta(fs, pastaEstado(raiz)))
  if (!estado) return {}
  return lerGravado(fs, estado, autoresDe(nome), AUTORES, 4096, d => Object.fromEntries(ETAPAS.flatMap(e => {
    const a = d?.[e]
    return Array.isArray(a?.modelos) && a.modelos.length > 0 && Number.isFinite(a.hora) ? [[e, { por: limpo(a.por), modelos: a.modelos.slice(0, 5).map(limpo), hora: a.hora }]] : []
  }))).catch(() => ({}))
}
// Os relatórios e leituras que uma ferramenta citou: "v9.md", "v9.leitura.md".
export const arquivosCitados = (entrada: unknown) => [...new Set([...(JSON.stringify(entrada) ?? '').matchAll(/v\d{1,4}[a-z0-9_]{0,40}(?:\.leitura)?\.md/gi)].map(m => m[0].toLowerCase()))]
// citados: cada arquivo com os modelos que o citaram. Só vale para o que foi gravado nesta resposta, desde inicio.
// shortcut: um nome montado em variável no terminal não é percebido, e a etapa fica como "modelo não registrado".
export const anotarAutores = async (fs: Leitor, escritor: Escritor, raiz: string, leituras: string, por: string, citados: Map<string, string[]>, daResposta: string[], inicio: number) => {
  if (citados.size === 0 || daResposta.length === 0) return
  const pastaDasLeituras = await raizDasLeituras(fs, leituras)
  for (const { nome, mtimeMs } of await listar(fs, raiz)) {
    const [doRelatorio, daLeitura] = [citados.get(nome.toLowerCase()), citados.get(leituraDe(nome).toLowerCase())]
    const relatorio = doRelatorio && mtimeMs >= inicio ? doRelatorio : undefined
    const lida = daLeitura && pastaDasLeituras ? (await fs.stat(`${pastaDasLeituras}\\${leituraDe(nome)}`).catch(() => null))?.mtimeMs ?? 0 : 0
    const leitura = lida >= inicio ? daLeitura : undefined
    if (!relatorio && !leitura) continue
    const registro = await registroDaVersao(fs, raiz, nome)
    // Um relatório continuado por outro modelo mostra os dois; uma leitura refeita substitui a anterior.
    const junto = (antes: Autor | undefined, modelos: string[]): Autor => ({ por, modelos: [...new Set([...(antes?.modelos ?? []), ...modelos])], hora: mtimeMs })
    for (let vez = 0; vez < 3; vez++) {
      const versao = await versaoGravada(fs, raiz, autoresDe(nome))
      const antes = await lerAutores(fs, raiz, nome)
      // O relatório é de quem executou: outro programa que só o citou, ou acrescentou uma linha depois, não toma o lugar.
      const dono = (registro && /^(aprovado|executando)/.test(registro.estado) && registro.por) || antes.relatorio?.por || por
      if (dono !== por && !leitura) break
      const novo: Autores = { ...antes, ...(relatorio && dono === por && { execucao: junto(antes.execucao, daResposta), relatorio: junto(antes.relatorio, relatorio) }), ...(leitura && { leitura: { por, modelos: leitura, hora: lida } }) }
      if (await gravar(fs, escritor, raiz, autoresDe(nome), versao, novo)) break
    }
  }
}

const SEM_MODELO = 'modelo não registrado'
const quem = (por: string, ms: number, modelos?: string[]) => [por, data(ms), modelos?.join(' + ') || SEM_MODELO].join(' · ')

// A etiqueta de cada parte. Só o que está registrado: sem registro, o painel não adivinha.
export const etiquetasDe = (registro: Registro | null, leitura: Parte, prompt: Parte, autores: Autores = {}) => {
  const enviado = registro && /^(aprovado|executando)/.test(registro.estado) ? Date.parse(registro.hora) : NaN
  const feita = autores.execucao
  const execucao = !Number.isNaN(enviado) ? quem(registro!.por ?? 'chat do projeto', enviado, feita?.modelos ?? (registro!.modelo ? [registro!.modelo] : undefined))
    : feita ? quem(feita.por, feita.hora, feita.modelos) : 'não registrada pelo painel'
  const relatorio = autores.relatorio ? quem(autores.relatorio.por, autores.relatorio.hora, autores.relatorio.modelos) : SEM_MODELO
  const assinada = leitura && /^Leitura do (.{1,160})$/m.exec(leitura.texto)?.[1]?.trim()
  const [leitor, quando, escrito] = assinada ? assinada.split(' · ') : []
  // O registro vale mais que o nome escrito na leitura, que pode ser só o modelo escolhido.
  const real = autores.leitura?.por === leitor ? autores.leitura?.modelos.join(' + ') : undefined
  const lida = !leitura ? 'ainda não feita' : !assinada ? 'sem autor na leitura' : [leitor, quando, real ?? escrito ?? SEM_MODELO].filter(Boolean).join(' · ')
  const primeira = prompt?.texto.trimStart().split('\n', 1)[0]?.trim() ?? ''
  const pedido = !prompt ? 'prompt não encontrado' : /^[🟣🟢🔵🔴] .*— v\d/u.test(primeira) ? primeira.slice(0, 200) : 'prompt sem etiqueta'
  // Declarado por quem escreveu o prompt: sem a linha, o painel não deduz pela etiqueta.
  const criado = /^Criado por:[ \t]*(\S.*)$/.exec(prompt?.texto.trimStart().split('\n', 2)[1]?.trim() ?? '')?.[1]?.slice(0, 80) ?? 'não informado'
  return { prompt: pedido, criado, execucao, relatorio, leitura: lida }
}

export const quemFez = (registro: Registro | null, leitura: Parte, prompt: Parte, autores: Autores = {}) => {
  const e = etiquetasDe(registro, leitura, prompt, autores)
  return `- **Prompt:** ${e.prompt}\n- **Criado por:** ${e.criado}\n- **Execução:** ${e.execucao}\n- **Relatório:** ${e.relatorio}\n- **Leitura:** ${e.leitura}\n`
}

// O botão "Copiar tudo" usa o mesmo texto do arquivo, sem o aviso de montagem.
export const partesJuntas = (cabecalho: string, leitura: Parte, relatorio: Parte, prompt: Parte) =>
  [cabecalho, secao('Leitura', leitura), secao('Relatório da execução', relatorio), secao('Prompt', prompt)].join('\n---\n\n')

// A data é a da parte mais recente, não a da montagem: dois programas abertos chegam ao mesmo texto.
export const textoCompleto = (nome: string, mtimeMs: number, quem: string, leitura: Parte, relatorio: Parte, prompt: Parte) => partesJuntas(
  `# ${nome.replace(/\.md$/i, '')}\n\n${MONTADO} (documento v${VERSAO_DOCUMENTO}) · atualizado em ${data(mtimeMs)} · O que for editado aqui se perde: altere os arquivos originais.\n\n${quem}`,
  leitura, relatorio, prompt,
)

const horas = async (fs: Leitor, pasta: string | undefined) => new Map((pasta ? await fs.list(pasta) : []).map(a => [a.name.toLowerCase(), a.mtimeMs]))

// false: outro programa gravou no mesmo instante; tenta de novo na próxima verificação.
const montar = async (fs: Leitor, escritor: Escritor, raiz: string, leituras: string, nome: string, mtimeMs: number) => {
  const [leitura, relatorio, prompt, registro, autores] = await Promise.all([abrirLeitura(fs, leituras, nome), lerArquivo(fs, raiz, nome), abrirPrompt(fs, raiz, nome), registroDaVersao(fs, raiz, nome), lerAutores(fs, raiz, nome)])
  const texto = textoCompleto(nome, mtimeMs, quemFez(registro, leitura, prompt, autores), leitura, { ...relatorio, texto: mascarar(relatorio.texto) }, prompt)
  const pasta = `${raiz}\\completos`
  const info = await fs.stat(`${pasta}\\${nome}`).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return null
    throw e
  })
  if (info) {
    const atual = await lerArquivo(fs, pasta, nome, undefined, LIMITE_COMPLETO)
    if (atual.texto === texto) return true
    if (!atual.texto.includes(`\n${MONTADO}`)) throw new Error('já existe em completos um arquivo que não foi montado pelo painel; ele não foi trocado')
  }
  return (await escritor.write(`${pasta}\\${nome}`, texto, { ifVersion: info?.version ?? 0 })).isSet
}

// Guarda o que já conferiu: sem mudança, só lista as pastas. Devolve o motivo da primeira falha, '' sem falha ou null se a volta anterior não terminou.
export const montador = () => {
  const feitos = new Map<string, string>()
  let ocupado = false
  return async (fs: Leitor, escritor: Escritor, raiz: string, leituras: string, itens: { nome: string; mtimeMs: number }[]) => {
    if (ocupado) return null
    ocupado = true
    let falha = ''
    try {
      if (itens.length === 0) return ''
      const existe = await subpasta(fs, `${raiz}\\completos`, 'pasta completos')
      const prontos = await horas(fs, existe)
      const dosPrompts = await horas(fs, await subpasta(fs, `${raiz}\\prompts`))
      const dosRegistros = dosPrompts.size > 0 ? await horas(fs, await subpasta(fs, `${raiz}\\prompts\\.estado`)) : new Map<string, number>()
      const dasLeituras = await horas(fs, await raizDasLeituras(fs, leituras))
      // Cópia não entra no git, mesmo onde a pasta de relatórios entra.
      if (!existe) await escritor.write(`${raiz}\\completos\\.gitignore`, '*\n', { ifVersion: 0 })
      for (const { nome, mtimeMs } of itens) {
        const partes = [mtimeMs, dosPrompts.get(nome.toLowerCase()) ?? 0, dasLeituras.get(leituraDe(nome).toLowerCase()) ?? 0, dosRegistros.get(nome.toLowerCase().replace(/\.md$/, '.json')) ?? 0, dosRegistros.get(autoresDe(nome)) ?? 0]
        if (feitos.get(nome) === partes.join() && prontos.has(nome.toLowerCase())) continue
        try {
          if (await montar(fs, escritor, raiz, leituras, nome, Math.max(...partes))) feitos.set(nome, partes.join())
        } catch (e) {
          falha ||= `${nome}: ${(e as Error).message}`
        }
      }
      return falha
    } catch (e) {
      return (e as Error).message
    } finally {
      ocupado = false
    }
  }
}
