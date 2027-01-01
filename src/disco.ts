// Acesso ao disco e ao git. Quem chama já conferiu a pasta; aqui nada é apagado nem enviado, fora o temporário e o arquivo de vez da própria gravação.
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { closeSync, fstatSync, linkSync, lstatSync, openSync, renameSync, unlinkSync } from 'node:fs'
import { lstat, mkdir, open, readdir, realpath, unlink, utimes, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Git } from './salvar.ts'
import type { Escritor, Leitor } from './tipos.ts'
import { SEM_VOZ, SO_GRAVADA } from './voz.ts'

type Info = { isFile(): boolean; isDirectory(): boolean }
const tipo = (i: Info) => (i.isFile() ? 'file' : i.isDirectory() ? 'dir' : 'other')
const ausente = (e: { code?: string }) => {
  if (e.code === 'ENOENT') return undefined
  throw e
}

const pedaco = async (caminho: string, offset: number, limite: number) => {
  const arquivo = await open(caminho, 'r')
  try {
    // Lê no máximo o que o arquivo tem: não reserva 1 MB para cada relatório pequeno.
    const lido = Buffer.alloc(Math.min(limite, Math.max(0, (await arquivo.stat()).size - offset)))
    const { bytesRead } = await arquivo.read(lido, 0, lido.length, offset)
    return lido.subarray(0, bytesRead)
  } finally {
    await arquivo.close()
  }
}

const dormir = (ms: number) => new Promise(r => setTimeout(r, ms))

export const leitor: Leitor = {
  agora: () => Date.now(),
  dormir,
  read: async (caminho, { offset, length }) => (await pedaco(caminho, offset, length)).toString('utf8'),
  bytes: (caminho, limite) => pedaco(caminho, 0, limite),
  async list(pasta) {
    const nomes = await readdir(pasta, { withFileTypes: true })
    const lidos = await Promise.all(nomes.filter(n => /\.(md|json)$/i.test(n.name)).map(async ({ name }) => {
      // Sumiu entre listar e olhar: fica fora desta vez.
      const info = await lstat(`${pasta}\\${name}`).catch(() => null)
      return info && { name, kind: tipo(info), isLink: info.isSymbolicLink(), mtimeMs: info.mtimeMs, size: info.size } as const
    }))
    return lidos.filter(l => l !== null)
  },
  async stat(caminho) {
    const info = await lstat(caminho)
    return {
      kind: tipo(info), isLink: info.isSymbolicLink(), size: info.size, mtimeMs: info.mtimeMs, version: info.mtimeMs, realPath: await realpath(caminho),
    }
  },
}

// O Windows recusa por um instante, enquanto outro programa está com o arquivo aberto.
const OCUPADO = ['EPERM', 'EACCES', 'EBUSY']
const codigoDe = (e: unknown) => (e as { code?: string }).code ?? ''

// Uma gravação por vez em cada arquivo, entre todos os processos: quem cria o arquivo de vez grava. O número do arquivo no disco diz de quem ele é.
// Vencida: uma gravação normal segura a vez por menos de 1 s, mesmo com o Windows recusando a troca.
const VENCE = 2_000
const ehMinha = (vez: string, numero: bigint) => {
  try { return lstatSync(vez, { bigint: true }).ino === numero } catch { return false }
}
const largar = (vez: string, numero: bigint) => {
  // Se não sair agora, vence sozinha.
  try { if (ehMinha(vez, numero)) unlinkSync(vez) } catch { /* segue */ }
}
const pegarVez = async (vez: string) => {
  for (const limite = Date.now() + 3_000; ;) {
    try {
      const arquivo = openSync(vez, 'wx')
      try { return fstatSync(arquivo, { bigint: true }).ino } finally { closeSync(arquivo) }
    } catch (e) {
      if (codigoDe(e) !== 'EEXIST' && !OCUPADO.includes(codigoDe(e))) throw e
    }
    if (Date.now() > limite) throw new Error('gravação recusada')
    const dela = await lstat(vez, { bigint: true }).catch(() => null)
    // Abandonada por um programa que fechou no meio. Sem valor absoluto, um relógio atrasado prenderia todos.
    if (dela && Math.abs(Date.now() - Number(dela.mtimeMs)) > VENCE) largar(vez, dela.ino)
    else await dormir(5 + Math.random() * 10)
  }
}

// O texto vai para um temporário e entra no lugar de uma vez: quem lê acha o arquivo antigo inteiro ou o novo inteiro.
export const escritor: Escritor = {
  async write(caminho, texto, { ifVersion }) {
    const mudou = () => {
      const info = lstatSync(caminho, { throwIfNoEntry: false })
      if (info?.isSymbolicLink()) throw new Error('arquivo recusado: aponta para fora da pasta')
      return (info?.mtimeMs ?? 0) !== ifVersion
    }
    if (mudou()) return { isSet: false }
    await mkdir(dirname(caminho), { recursive: true })
    const temporario = `${caminho}.${randomUUID()}.tmp`
    const vez = `${caminho}.vez`
    let numero: bigint | undefined
    try {
      await writeFile(temporario, texto, { flag: 'wx' })
      // O relógio do disco anda de 1 em 1 ms, e a hora é a versão: duas gravações seguidas não podem ficar com a mesma.
      const adiante = ifVersion - (await lstat(temporario)).mtimeMs
      if (adiante >= 0 && adiante < 1_000) await utimes(temporario, (ifVersion + 1) / 1_000, (ifVersion + 1) / 1_000)
      numero = await pegarVez(vez)
      // O Windows recusa a troca enquanto outro programa está com o arquivo aberto: insiste por 0,8 s.
      for (const limite = Date.now() + 800; ;) {
        // Conferir e trocar sem nenhuma espera no meio: quem perdeu a vez por demora não passa daqui.
        // shortcut: o Claude grava por $.fs.write e não enxerga esta vez; entre ele e o OpenCode cabem milissegundos. Usar a mesma vez lá se o aplicativo deixar.
        if (!ehMinha(vez, numero) || mudou()) return { isSet: false }
        try {
          // Arquivo novo: a ligação falha quando ele já existe; a renomeação passaria por cima.
          // shortcut: a ligação só existe em disco NTFS; achar outra saída se houver projeto em pendrive exFAT.
          ;(ifVersion === 0 ? linkSync : renameSync)(temporario, caminho)
          return { isSet: true }
        } catch (e) {
          if (codigoDe(e) === 'EEXIST') return { isSet: false }
          if (!OCUPADO.includes(codigoDe(e)) || Date.now() > limite) throw e
        }
        await dormir(40)
      }
    } finally {
      if (numero !== undefined) largar(vez, numero)
      await unlink(temporario).catch(() => undefined)
    }
  },
}

// Tamanho e hora de cada arquivo do projeto, para saber se algo mudou. Fora: o git, os pacotes baixados e o que o próprio painel grava. null: grande demais.
const FORA = /(^|\\)(\.git|node_modules|\.venv|venv|__pycache__)$|^relatorios_execucoes\\(completos|leituras|prompts\\\.estado)$/i
export const fotografar = async (projeto: string, limite = 20_000): Promise<Map<string, string> | null> => {
  const foto = new Map<string, string>()
  const pastas = ['']
  while (pastas.length > 0) {
    const pasta = pastas.pop()!
    const nomes = await readdir(`${projeto}\\${pasta}`, { withFileTypes: true }).catch(() => [])
    if (foto.size + nomes.length > limite) return null
    await Promise.all(nomes.map(async n => {
      const caminho = pasta ? `${pasta}\\${n.name}` : n.name
      if (n.isDirectory()) { if (!FORA.test(caminho)) pastas.push(caminho) }
      else {
        const info = await lstat(`${projeto}\\${caminho}`).catch(() => null)
        if (info) foto.set(caminho, `${info.size}|${info.mtimeMs}`)
      }
    }))
  }
  return foto
}

export const nomesDe = (pasta: string) => readdir(pasta)

// Roda na pasta do painel: o Windows não procura o programa git dentro do projeto.
const AQUI = fileURLToPath(new URL('.', import.meta.url))
// Uma fala por vez; calar encerra a que está no ar. Devolve o código com que o comando terminou, ou null quando foi calado. O texto só vai por variável de ambiente.
let noAr: ReturnType<typeof execFile> | null = null
export const calar = () => { noAr?.kill() }
export const rodarVoz = ([programa, ...args]: readonly string[], variaveis: Record<string, string>): Promise<number | null> =>
  new Promise((certo, falha) => {
    const fala = execFile(programa!, args, { env: { ...process.env, ...variaveis }, timeout: 90_000, windowsHide: true }, e => {
      if (noAr === fala) noAr = null
      const codigo = e ? Number(e.code) : 0
      if (fala.killed) certo(null)
      else if ([0, SEM_VOZ, SO_GRAVADA].includes(codigo)) certo(codigo)
      else falha(new Error('o Windows não conseguiu falar'))
    })
    noAr = fala
  })

export const abrir = ([programa, ...args]: readonly string[], falhou: string, env: Record<string, string> = {}): Promise<void> =>
  new Promise((certo, falha) => {
    execFile(programa!, args, { cwd: AQUI, timeout: 30_000, windowsHide: true, env: { ...process.env, ...env } }, e => (e ? falha(new Error(falhou)) : certo()))
  })

// O idioma do Windows, como "pt-BR"; vazio quando ele não responde.
export const idiomaDoWindows = ([programa, ...args]: readonly string[]): Promise<string> =>
  new Promise(certo => {
    execFile(programa!, args, { cwd: AQUI, timeout: 10_000, windowsHide: true }, (e, stdout) => certo(!e && /^[a-z]{2,3}(-[a-z0-9-]+)?$/i.test(stdout.trim()) ? stdout.trim() : ''))
  })

export const rodarGit = ([programa, ...args]: string[]): ReturnType<Git> =>
  new Promise((certo, falha) => {
    execFile(programa!, args, { cwd: AQUI, timeout: 30_000, windowsHide: true, maxBuffer: 32 * 1024 * 1024 }, (e, stdout, stderr) => {
      if (e && typeof e.code !== 'number') falha(e)
      else certo({ exitCode: typeof e?.code === 'number' ? e.code : 0, stdout, stderr })
    })
  })
