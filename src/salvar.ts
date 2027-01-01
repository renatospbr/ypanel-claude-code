// Commit local de cada versão, autorizado pelo usuário em 26/12/2026. Só no git que o próprio painel criou; nunca envia.
import type { Leitor } from './tipos.ts'

export type Git = (...args: string[]) => Promise<{ exitCode: number; stdout: string; stderr: string }>
export type Salvo =
  | { fim: 'salvo'; fora: string[] }
  | { fim: 'nada'; fora: string[] }
  | { fim: 'ocupado' }
  | { fim: 'sensivel'; arquivo: string }
  | { fim: 'pesado'; arquivo: string }
  | { fim: 'demais'; quantos: number }

const PESADO = 10 * 1024 * 1024
const MUITOS = 2_000

// Sempre de fora, mesmo sem .gitignore.
const SENSIVEIS = [
  '.env', '.env.*', '*.env', '*.pem', '*.key', '*.p12', '*.pfx', '*.jks', '*.keystore', '*.ppk', '*.kdbx',
  'id_rsa*', 'id_dsa*', 'id_ecdsa*', 'id_ed25519*', '.netrc', '_netrc', '.npmrc', '.pypirc', '.git-credentials',
  'credentials.json', 'client_secret*.json', 'service[-_]account*.json', 'secrets.toml', 'secrets.json', 'secrets.yaml', 'secrets.yml', '.aws/**', '.ssh/**',
]
const DEPENDENCIAS = ['node_modules/**', '.venv/**', 'venv/**', '__pycache__/**']
const FORA = ['.', ...[...SENSIVEIS, ...DEPENDENCIAS].map(p => `:(exclude,icase,glob)**/${p}`)]
const SO_SENSIVEIS = SENSIVEIS.map(p => `:(icase,glob)**/${p}`)

// shortcut: reconhece formatos comuns de segredo em texto; senha escrita numa frase, em imagem ou em arquivo compactado passa.
const NOME = `(password|passwd|pwd|senha|secret|token|api[_-]?key|access[_-]?key|private[_-]?key)([_-][a-z0-9_-]*)?["']?[[:space:]]*(:[[:space:]]*[a-z]+[[:space:]]*)?[:=][[:space:]]*`
const BUSCA = [
  '-e', '-----BEGIN [A-Z ]*PRIVATE KEY',
  '-e', `(^|[^a-z0-9])(sk-|gh[opusr]_|github_pat_|glpat-|xox[a-z]-|AKIA|AIza|eyJ)[a-z0-9_.-]{16,}`,
  '-e', `(^|[^a-z0-9])Bearer[[:space:]]+[a-z0-9_.-]{16,}`,
  '-e', `[a-z][a-z0-9+.-]*://[^/[:space:]:@"'<>{}$]+:[^/[:space:]@"'<>{}$]+@`,
  '-e', `${NOME}["'][^"'[:space:]<>{}$]{6,}["']`,
  // Sem aspas (yaml, ini): só com algum número, para não barrar "token = novo_token".
  '(', '-e', `${NOME}[^"'[:space:]<>{}$()]{8,}[[:space:]]*$`, '--and', '-e', `[:=][[:space:]]*[^[:space:]]*[0-9][^[:space:]]*[[:space:]]*$`, ')',
]

const nomes = (saida: string) => saida.split('\0').filter(Boolean)
const primeiro = (achados: string[], candidatos: Set<string>) => achados.find(a => candidatos.has(a))

const PASTA = 'relatorios_execucoes/'
const DO_VSCODE = /\.code-workspace$/i
// Da versão é o que o relatório dela cita: o caminho a partir do projeto, a pasta com "/" no fim, ou só o nome, se nenhum outro arquivo alterado termina igual.
// shortcut: não entende a frase em volta; "não mexi em a.js" também conta como citado.
export const daVersao = (arquivos: string[], relatorio: string, projeto: string) => {
  const barras = (x: string) => x.replaceAll('\\', '/').toLowerCase()
  const texto = barras(relatorio).replaceAll(`${barras(projeto)}/`, '').replace(/(^|[^\p{L}\p{N}_./-])(?:\.{1,2}\/)+/gu, '$1')
  const cita = (trecho: string, marcado = false) => {
    for (let i = texto.indexOf(trecho); i >= 0; i = texto.indexOf(trecho, i + 1)) {
      const [antes, depois] = [texto.slice(0, i).at(-1) ?? ' ', texto.slice(i + trecho.length, i + trecho.length + 2)]
      if (marcado ? antes === '`' && depois[0] === '`' : !/[\p{L}\p{N}_./-]/u.test(antes) && !/^([\p{L}\p{N}_/-]|\.[\p{L}\p{N}])/u.test(depois)) return true
    }
    return false
  }
  const nomesDeles = arquivos.map(barras)
  return arquivos.filter((arquivo, n) => {
    if (DO_VSCODE.test(arquivo)) return false
    if (arquivo.startsWith(PASTA)) return true
    const partes = nomesDeles[n]!.split('/')
    return partes.some((_, k) => {
      const fim = partes.slice(k).join('/')
      return (k > 0 && cita(`${partes.slice(0, k).join('/')}/`)) ||
        // Um nome sem ponto nem barra pode ser uma palavra comum: só vale entre crases.
        (cita(fim, !/[/.]/.test(fim)) && (k === 0 || nomesDeles.filter(o => o === fim || o.endsWith(`/${fim}`)).length === 1))
    })
  })
}
// O aviso do que não entrou.
export const avisoDosDeFora = (qual: string, { fim, fora }: { fim: 'salvo' | 'nada'; fora: string[] }) =>
  `${fim === 'salvo' ? `${qual} salva no git deste computador` : `Nada da ${qual} foi salvo no git`}. Ficaram fora: ${fora.slice(0, 3).join(', ')}${fora.length > 3 ? ` e mais ${fora.length - 3}` : ''}. O relatório não os cita, ou são do VS Code. Para não avisar mais, ponha-os no .gitignore`

export const marcasDe = async (git: Git) => {
  const { stdout } = await git('config', '--local', '--get-regexp', '^ypanel\\.')
  const marca = (nome: string) => stdout.split(/\r?\n/).find(l => l.startsWith(`ypanel.${nome} `))?.slice(nome.length + 8) ?? ''
  return { criado: marca('criado') === 'true', ultima: marca('ultima') }
}

// O hash que o INDEX.md traz ou, no git que o painel criou, o do commit que ele fez desta versão. '' se não há.
export const hashDaVersao = async (git: Git, item: { titulo: string; selo: string; commits: string }) => {
  const noIndex = item.commits.match(/\b[0-9a-f]{7,40}\b/g)
  if (noIndex) return noIndex.join(', ')
  if (!(await marcasDe(git)).criado) return ''
  return (await git('log', '-1', '--format=%h', '-F', `--grep=${item.titulo} — ${item.selo} (YPanel)`)).stdout.trim()
}

export const salvarVersao = async (git: Git, stat: Leitor['stat'], projeto: string, mensagem: string, relatorio: string): Promise<Salvo> => {
  const certo = async (...args: string[]) => {
    const r = await git(...args)
    if (r.exitCode !== 0) throw new Error(`git ${args[0]}: ${r.stderr.trim().slice(0, 200) || `código ${r.exitCode}`}`)
    return r.stdout
  }
  const existe = (caminho: string) => stat(caminho).then(i => i, (e: Error) => {
    if (/ENOENT/.test(e.message)) return undefined
    throw e
  })
  const suspeito = async (candidatos: Set<string>, onde: '--untracked' | '--cached') => {
    const r = await git('grep', onde, '-I', '-l', '-z', '-i', '-E', ...BUSCA, '--', ...FORA)
    if (r.exitCode > 1) throw new Error(`git grep: ${r.stderr.trim().slice(0, 200)}`)
    return primeiro(nomes(r.stdout), candidatos)
  }
  const preparados = async (...filtro: string[]) => nomes(await certo('diff', '--cached', '--name-only', '-z', '--diff-filter=d', '--', ...filtro))

  // No meio de uma junção, o commit é da pessoa.
  for (const n of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'])
    if (await existe(`${projeto}\\.git\\${n}`)) return { fim: 'ocupado' }

  // Tudo é conferido antes de entrar no git, para o segredo não ficar nem guardado dentro dele.
  const [jaSensivel] = await preparados(...SO_SENSIVEIS)
  if (jaSensivel) return { fim: 'sensivel', arquivo: jaSensivel }
  const mudaram = [...new Set([...nomes(await certo('ls-files', '-z', '-m', '-o', '--exclude-standard', '--', ...FORA)), ...(await preparados('.'))])]
  const candidatos = new Set(daVersao(mudaram, relatorio, projeto))
  const fora = mudaram.filter(n => !candidatos.has(n))
  if (candidatos.size === 0) return { fim: 'nada', fora }
  if (candidatos.size > MUITOS) return { fim: 'demais', quantos: candidatos.size }
  const lista = [...candidatos]
  const tamanhos = await Promise.all(lista.map(async n => (await existe(`${projeto}\\${n.replaceAll('/', '\\')}`))?.size ?? 0))
  const pesado = lista[tamanhos.findIndex(t => t > PESADO)]
  if (pesado) return { fim: 'pesado', arquivo: pesado }
  const antes = await suspeito(candidatos, '--untracked')
  if (antes) return { fim: 'sensivel', arquivo: antes }

  const exatos = lista.map(n => `:(literal)${n}`)
  // Em partes: o Windows limita o tamanho do comando.
  for (let i = 0; i < exatos.length; i += 100) await certo('add', '-A', '--', ...exatos.slice(i, i + 100))
  // De novo, no que vai mesmo entrar: um arquivo pode ter mudado no meio.
  const entram = new Set((await preparados('.')).filter(n => candidatos.has(n)))
  const prontos = nomes(await certo('diff', '--cached', '--name-only', '--no-renames', '-z'))
  const depois = (await preparados(...SO_SENSIVEIS))[0] ?? (await suspeito(entram, '--cached'))
  if (depois) return { fim: 'sensivel', arquivo: depois }
  if (!prontos.some(n => candidatos.has(n))) return { fim: 'nada', fora }
  // O que a pessoa já tinha preparado no git fica como estava, fora deste commit.
  const so = prontos.every(n => candidatos.has(n)) ? [] : ['--', ...exatos]
  if (so.join(' ').length > 24_000) return { fim: 'demais', quantos: candidatos.size }
  // Quem nunca configurou nome e e-mail no git também tem o histórico.
  const autor = (await git('config', 'user.email')).exitCode === 0 ? [] : ['-c', 'user.name=YPanel', '-c', 'user.email=ypanel@localhost']
  await certo(...autor, '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-q', '-m', mensagem, ...so)
  return { fim: 'salvo', fora }
}
