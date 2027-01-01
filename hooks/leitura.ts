import type { EngineInterface } from 'claude-code'

import type { Ciclo, Item, Leitura, Selo, Sessao } from '../types'

// agora e dormir: o respiro entre uma leitura e outra.
export type Leitor = Pick<EngineInterface['fs'], 'read' | 'list' | 'stat'> & { agora: () => number | Promise<number>; dormir: (ms: number) => Promise<unknown> }

export const LIMITE_BYTES = 1024 * 1024
export const LIMITE_ITENS = 200
const LIMITE_LEITURA = 64 * 1024
const RELATORIO = /^v\d+[^\\/:]*\.md$/i
const LEGIVEL = /^(v\d+[^\\/:]*|INDEX)\.md$/i
const LEITURA = /^v\d+(?!.*\.\.)[^\\/:]*\.leitura\.md$/i
const REMOVIDO = '[removido]'

const exigirAbsoluto = (pasta: string) => {
  if (!/^[A-Za-z]:[\\/]/.test(pasta) || pasta.split(/[\\/]/).some(p => /^\.\.\s*$/.test(p)))
    throw new Error('caminho recusado: use um caminho absoluto, sem ".."')
}

const partes = (caminho: string) => caminho.split(/[\\/]/).filter(Boolean)
export const dentroDe = (caminho: string, pasta: string) => {
  const dele = partes(caminho.toLowerCase())
  return partes(pasta.toLowerCase()).every((p, i) => p === dele[i])
}

// Projeto do chat: a pasta logo abaixo de `raiz` que contém o diretório da sessão.
export const projetoEm = (raiz: string, cwd: string) => {
  exigirAbsoluto(raiz)
  const nome = dentroDe(cwd, raiz) ? partes(cwd)[partes(raiz).length] : undefined
  // Pastas de apoio, como _backup, não são projetos.
  if (!nome || nome.startsWith('_')) return undefined
  return { rotulo: nome, pasta: `${raiz.replace(/[\\/]$/, '')}\\${nome}\\relatorios_execucoes` }
}

// Caminho real da pasta; undefined quando ela ainda não existe; lança quando é recusada.
export const raizDaPasta = async (fs: Leitor, pasta: string) => {
  exigirAbsoluto(pasta)
  const info = await fs.stat(pasta, { resolve: true }).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return undefined
    throw e
  })
  if (!info) return undefined
  const real = info.realPath?.replace(/[\\/]$/, '')
  // Só pastas com este nome: um erro na configuração não expõe data/, backups/ etc.
  if (info.kind !== 'dir' || info.isLink || !real || !/[\\/]relatorios_execucoes$/i.test(real))
    throw new Error('pasta recusada: precisa ser uma pasta relatorios_execucoes, sem link')
  return real
}

export const lerArquivo = async (fs: Leitor, raiz: string, nome: string, aceito = LEGIVEL, limite = LIMITE_BYTES) => {
  if (!aceito.test(nome)) throw new Error('arquivo recusado')
  const info = await fs.stat(`${raiz}\\${nome}`, { resolve: true })
  const real = info.realPath?.replaceAll('/', '\\').toLowerCase()
  const esperado = `${raiz}\\${nome}`.replaceAll('/', '\\').toLowerCase()
  if (info.kind !== 'file' || info.isLink || real !== esperado)
    throw new Error('arquivo recusado: aponta para fora da pasta')
  const texto = await fs.read(info.realPath!, { offset: 0, length: limite })
  return { texto, cortado: info.size > limite }
}

const CICLO: Record<string, Ciclo> = {
  conferido: 'fechado ✔',
  'conferido com ressalva': 'fechado ⚠',
  'não conferido': 'reaberto ✗',
}

// Caminho real de leituras\<projeto>; undefined quando ainda não existe; lança quando é recusada.
export const raizDasLeituras = async (fs: Leitor, pasta: string) => {
  exigirAbsoluto(pasta)
  const info = await fs.stat(pasta, { resolve: true }).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return undefined
    throw e
  })
  if (!info) return undefined
  const real = info.realPath?.replaceAll('/', '\\').replace(/\\$/, '')
  if (info.kind !== 'dir' || info.isLink || real?.toLowerCase() !== pasta.toLowerCase())
    throw new Error('pasta de leituras recusada: não pode ser link')
  return real!
}

export const leituraDe = (relatorio: string) => relatorio.replace(/\.md$/i, '.leitura.md')

// null: arquivo em branco (gravação pela metade), ainda não é uma leitura.
const lerLeitura = async (fs: Leitor, raiz: string, nome: string) => {
  const lido = await lerArquivo(fs, raiz, nome, LEITURA, LIMITE_LEITURA)
  const texto = mascarar(lido.texto.replace(/^\ufeff/, ''))
  if (!texto.trim()) return null
  const [situacao = '', assinatura = ''] = texto.split('\n')
  const m = /(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d)/.exec(assinatura)
  const quem = /^Leitura do ([^·]{1,40}?) ·/.exec(assinatura.normalize('NFC'))?.[1]
  return {
    texto,
    cortado: lido.cortado,
    ciclo: CICLO[/^situação:(.*)$/i.exec(situacao.normalize('NFC'))?.[1]?.trim().toLowerCase() ?? ''] ?? ('fechado ?' as Ciclo),
    ...(quem && { quem }),
    quando: (m && Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:00-03:00`)) || 0,
  }
}

// Leitura de um relatório; null quando ela não existe.
export const abrirLeitura = async (fs: Leitor, pasta: string, relatorio: string) => {
  const raiz = await raizDasLeituras(fs, pasta)
  if (!raiz) return null
  return lerLeitura(fs, raiz, leituraDe(relatorio)).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return null
    throw e
  })
}

// O prompt que gerou um relatório: mesmo nome, na subpasta prompts; null quando ele não existe.
export const abrirPrompt = async (fs: Leitor, raiz: string, relatorio: string) => {
  const lido = await lerArquivo(fs, `${raiz}\\prompts`, relatorio, RELATORIO, LIMITE_LEITURA).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return null
    throw e
  })
  return lido && { texto: mascarar(lido.texto.replace(/^\ufeff/, '')), cortado: lido.cortado }
}

// Parte dos relatórios já limitados a LIMITE_ITENS: leitura sem relatório nunca é aberta.
export const comLeituras = async (fs: Leitor, pasta: string, itens: Item[], antes: Item[]): Promise<Item[]> => {
  const raiz = await raizDasLeituras(fs, pasta)
  const arquivos = new Map(
    (raiz ? await fs.list(raiz) : [])
      .filter(a => a.kind === 'file' && !a.isLink && LEITURA.test(a.name))
      .map(a => [a.name.toLowerCase(), a]),
  )
  return Promise.all(
    itens.map(async item => {
      const arquivo = arquivos.get(leituraDe(item.nome).toLowerCase())
      if (!arquivo) return { ...item, leitura: null }
      const { mtimeMs } = arquivo
      const velha = antes.find(a => a.nome === item.nome)?.leitura ?? null
      if (velha?.mtimeMs === mtimeMs) return { ...item, leitura: velha }
      try {
        const lida = await lerLeitura(fs, raiz!, arquivo.name)
        const leitura: Leitura | null = lida && { mtimeMs, ciclo: lida.ciclo, quando: lida.quando, ...(lida.quem && { quem: lida.quem }) }
        return { ...item, leitura }
      } catch {
        // Pego no meio de uma gravação: vale a anterior e tenta de novo na próxima verificação.
        return { ...item, leitura: velha }
      }
    }),
  )
}

export const versaoDe = (texto: string) => {
  const versao = /(?:^|[^a-z0-9])v(\d+)/i.exec(texto)?.[1]
  if (!versao) return ''
  const parte = /parte[\s_-]*(\d+)/i.exec(texto)?.[1]
  const adendo = /adendos?[\s_-]*(\d*)/i.exec(texto)
  return [
    // "v049" e "v49" são a mesma versão.
    `v${Number(versao)}`,
    parte && `parte ${Number(parte)}`,
    adendo && `adendo ${adendo[1] ? Number(adendo[1]) : ''}`.trim(),
  ].filter(Boolean).join(' ')
}

export const seloDe = (linhas: string[], nome: string): Selo => {
  const alvo = nome.toLowerCase()
  const cita = (linha: string) => {
    const em = linha.toLowerCase().indexOf(alvo)
    return em === 0 || (em > 0 && !/[\w-]/.test(linha[em - 1]!))
  }
  const linha = linhas.find(cita) ?? linhas.find(l => versaoDe(l) === versaoDe(nome)) ?? ''
  if (/sem n[úu]mero/i.test(linha)) return 'sem número de teste'
  if (/(?<!\b0 |sem |nenhuma )falhas? conhecidas?/i.test(linha)) return 'falhas conhecidas'
  return /testes? ok/i.test(linha) ? 'testes ok' : 'sem número de teste'
}

// Linha do INDEX.md no formato do LEIA-ME v1.1; fora dele, vale a data do arquivo e o seloDe.
const LINHA = /^- \*\*(v\d[^*]*)\*\* · (\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d) · (.+?) · \[[^\]]*\]\(([^)]+)\) · (testes ok|falhas conhecidas|sem número de teste)(?:: (.*))?$/

export const lerIndice = (linhas: string[]) =>
  new Map(
    linhas.flatMap((linha, posicao) => {
      const m = LINHA.exec(linha.trim())
      if (!m) return []
      const quando = Date.parse(`${m[4]}-${m[3]}-${m[2]}T${m[5]}:00-03:00`)
      if (Number.isNaN(quando)) return []
      return [[m[7]!.toLowerCase(), {
        posicao, quando, titulo: mascarar(m[1]!), commits: mascarar(m[6]!), selo: m[8] as Selo, detalhe: mascarar(m[9] ?? ''),
      }] as const]
    }),
  )

export const listar = async (fs: Leitor, raiz: string): Promise<Item[]> => {
  const indice = await lerArquivo(fs, raiz, 'INDEX.md').catch(() => ({ texto: '' }))
  const linhas = indice.texto.split(/\r?\n/)
  const doIndice = lerIndice(linhas)
  return (await fs.list(raiz))
    .filter(a => a.kind === 'file' && !a.isLink && RELATORIO.test(a.name))
    .map(a => ({
      nome: a.name, mtimeMs: a.mtimeMs, posicao: -1, quando: a.mtimeMs, titulo: versaoDe(a.name), commits: '', detalhe: '',
      ...(doIndice.get(a.name.toLowerCase()) ?? { selo: seloDe(linhas, a.name) }),
    }))
    // Mesma hora: vale a ordem do INDEX, a mais nova em cima.
    .sort((a, b) => b.quando - a.quando || a.posicao - b.posicao || b.nome.localeCompare(a.nome))
    .slice(0, LIMITE_ITENS)
    .map(({ posicao: _, ...item }) => item)
}

const SITUACAO: Record<string, Sessao['situacao']> = {
  waiting: 'esperando você',
  busy: 'trabalhando',
  idle: 'parada',
}
const PROGRAMA: Record<string, string> = {
  'claude-vscode': 'VS Code',
  'claude-desktop': 'Claude Desktop',
  cli: 'Terminal',
}

// Só os <pid>.json do registro de sessões: as chaves (.key) ao lado nunca são abertas.
// shortcut: confia no registro do Claude Code; uma sessão que travou pode constar até ele limpar.
export const lerSessoes = async (fs: Leitor, pasta: string, doProjeto: (cwd: string) => boolean): Promise<Sessao[]> => {
  const arquivos = (await fs.list(pasta)).filter(a => a.kind === 'file' && !a.isLink && /^\d+\.json$/.test(a.name))
  const lidas = await Promise.all(
    arquivos.map(async ({ name }) => {
      try {
        const s = JSON.parse(await fs.read(`${pasta}\\${name}`, { offset: 0, length: 65_536 }))
        if (s.kind !== 'interactive') return []
        const cwd = String(s.cwd ?? '')
        if (!doProjeto(cwd)) return []
        return [{
          id: String(s.sessionId),
          projeto: /[\\/]scratch-workspaces[\\/]/.test(cwd) ? 'Sem pasta' : cwd.split(/[\\/]/).filter(p => p && p !== 'relatorios_execucoes').at(-1) ?? '?',
          titulo: mascarar(String(s.name ?? '')),
          programa: PROGRAMA[s.entrypoint] ?? String(s.entrypoint ?? '?'),
          situacao: SITUACAO[s.status] ?? 'desconhecida',
          desde: Number(s.statusUpdatedAt) || 0,
        }]
      } catch {
        // Pego no meio de uma gravação ou de uma saída: volta na próxima verificação.
        return []
      }
    }),
  )
  const ordem = Object.values(SITUACAO)
  return lidas.flat().sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao) || b.desde - a.desde)
}

// shortcut: reconhece formatos comuns de segredo, ampliar se surgir outro formato.
export const mascarar = (texto: string) =>
  texto
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, REMOVIDO)
    .replace(/\bBearer[ \t]+\S+/gi, `Bearer ${REMOVIDO}`)
    .replace(
      /((?:password|passwd|pwd|senha|secret(?:[_-]?key)?|token|api[_-]?key|access[_-]?key)["']?[ \t]{0,5}[:=][ \t]{0,5})("[^"\n]*"|'[^'\n]*'|[^\s"'][^\s]*)/gi,
      `$1${REMOVIDO}`,
    )
    .replace(/\b(?:sk-|gh[opusr]_|github_pat_|xox[a-z]-|AKIA|AIza|eyJ)[A-Za-z0-9_.-]{12,}/g, REMOVIDO)
    .replace(/[A-Za-z0-9_+=-]{32,}/g, t =>
      /\d/.test(t) && ((/[a-z]/.test(t) && /[A-Z]/.test(t)) || (/[a-z]/i.test(t) && /^[a-z0-9]+$/i.test(t)))
        ? REMOVIDO
        : t,
    )
