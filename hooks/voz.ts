// Avisos por voz: o que falar em cada etapa e o único comando que o mod roda, autorizado pelo usuário em 25/12/2026.
// O texto é montado aqui e vai por variável de ambiente: nada de prompt ou relatório chega ao comando.
import type { Ciclo, Prompt, Prompts } from '../types'
import { emExecucao, esperaDecisao, inicioDe, loteDe } from './prompts'

// id: a mesma etapa vista por dois chats é falada uma vez só. novo: prompts que chegam juntos viram uma frase.
export type Fala = { id: string; texto: string; novo?: true }

// O mutex segura a segunda voz até a primeira terminar, também entre programas diferentes.
const SCRIPT = [
  "Add-Type -AssemblyName System.Speech;",
  "$m = New-Object System.Threading.Mutex($false, 'YPanelVoz');",
  "try { [void]$m.WaitOne(45000) } catch {};",
  "try { $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;",
  "try { $s.SelectVoice('Microsoft Maria Desktop') } catch {};",
  "$s.Speak($env:YPANEL_VOZ) } finally { try { $m.ReleaseMutex() } catch {} }",
].join(' ')
export const COMANDO_VOZ = ['C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', '-NoProfile', '-NonInteractive', '-Command', SCRIPT] as const

// Só números e "adendo" ou "parte": qualquer outro nome vira "um prompt".
export const falado = (nome: string, artigo = '') => {
  const m = /^v0*(\d{1,6})(?:[ _]*(adendo|parte)[ _]*(\d{1,3}))?/i.exec(nome)
  return m ? `${artigo}versão ${m[1]}${m[2] ? ` ${m[2].toLowerCase()} ${m[3]}` : ''}` : 'um prompt'
}

const LIDO: Record<Ciclo, string> = {
  'fechado ✔': 'conferido', 'fechado ⚠': 'conferido, com ressalva', 'reaberto ✗': 'não conferido', 'fechado ?': 'sem situação',
}
export const falaDaLeitura = (nome: string, mtimeMs: number, ciclo: Ciclo): Fala =>
  ({ id: `leitura|${nome}|${mtimeMs}`, texto: `Leitura da ${falado(nome)}: ${LIDO[ciclo]}` })

const posicao = (p: Prompt) => (loteDe(p) ? p.registro!.fila!.split('/').map(Number) : [1, 1]) as [number, number]
// A fila grava a decisão antes de a sessão ficar livre: só começou quem não tem outro na frente.
const comecou = (p: Prompt | undefined, todos: Prompt[]) =>
  !!p && emExecucao(p) && p.registro!.estado.startsWith('executando') &&
  !todos.some(q => loteDe(p) && loteDe(q) === loteDe(p) && posicao(q)[0] < posicao(p)[0] && emExecucao(q))
// 2, 5, 10, 15… minutos.
const marco = (ms: number) => { const min = Math.floor(ms / 60_000); return min < 5 ? (min >= 2 ? 2 : 0) : min - (min % 5) }

export const falasDosPrompts = (antes: Prompts, depois: Prompts, agora: number, trabalhando: boolean): Fala[] => {
  const falas: Fala[] = []
  const { itens } = depois
  for (const p of itens) {
    const a = antes.itens.find(i => i.nome === p.nome)
    const id = `${p.nome}|${p.sha.slice(0, 8)}|${p.registro?.lote ?? ''}`
    if (esperaDecisao(p) && !(a?.sha === p.sha && a.estado === p.estado)) {
      if (p.estado === 'gerado') falas.push({ id: `novo|${id}`, texto: p.nome, novo: true })
      else falas.push({ id: `atencao|${p.estado}|${id}`, texto: `Atenção: ${falado(p.nome)}, prompt ${p.estado}` })
    }
    if (comecou(p, itens)) {
      const [vez, total] = posicao(p)
      const inicio = inicioDe(p, itens)
      if (!comecou(a, antes.itens)) falas.push({ id: `inicio|${id}`, texto: `Executando a ${falado(p.nome)}${total > 1 ? `, ${vez} de ${total}` : ''}` })
      else if ((p.relatorio ?? 0) > inicio) {
        if ((a!.relatorio ?? 0) !== p.relatorio) falas.push({ id: `gravado|${id}`, texto: `Relatório da ${falado(p.nome)} gravado, finalizando` })
      } else {
        const min = marco(agora - inicio)
        // Só ao cruzar o marco, e com alguém trabalhando: um prompt abandonado não fala.
        if (min > marco(agora - inicio - 15_000) && trabalhando) falas.push({ id: `tempo|${min}|${id}`, texto: `${falado(p.nome)}, em andamento há ${min} minutos` })
      }
    }
    if (p.estado === 'executado' && a && a.estado !== 'executado' && p.registro) {
      falas.push({ id: `fim|${id}`, texto: `${falado(p.nome)} finalizada` })
      const lote = loteDe(p) ? itens.filter(i => loteDe(i) === loteDe(p)) : []
      const total = posicao(p)[1]
      if (total > 1 && lote.some(i => posicao(i)[0] === total) && !lote.some(emExecucao))
        falas.push({ id: `fila|${loteDe(p)}`, texto: `Fila concluída, ${lote.filter(i => i.estado === 'executado').length} de ${total}` })
    }
  }
  if (depois.lendo && depois.lendo.versao !== antes.lendo?.versao)
    falas.push({ id: `lendo|${depois.lendo.versao}|${depois.lendo.mtimeMs}`, texto: `Lendo o relatório da ${falado(depois.lendo.versao)}` })
  return falas
}

export const frase = (falas: Fala[]) => {
  const novos = falas.filter(f => f.novo).map(f => falado(f.texto))
  const inicio = novos.length === 0 ? [] : [`${novos.length === 1 ? 'Um prompt novo aguarda' : `${novos.length} prompts novos aguardam`} a sua escolha: ${novos.slice(0, 5).join(', ')}`]
  const texto = [...inicio, ...falas.filter(f => !f.novo).map(f => f.texto)].map(t => t[0]!.toUpperCase() + t.slice(1)).join('. ')
  return texto && `${texto}.`
}
