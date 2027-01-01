// Avisos por voz: o que falar em cada etapa e o único comando que o mod roda, autorizado pelo usuário em 25/12/2026 (voz masculina: 28/12/2026).
// O texto é montado aqui e vai por variável de ambiente: nada de prompt ou relatório chega ao comando.
import type { Ciclo, Item, Pedido, Prompt, Prompts } from '../types'
import { emExecucao, esperaDecisao, inicioDe, loteDe } from './prompts'

// id: a mesma etapa vista por dois chats é falada uma vez só. novo: prompts que chegam juntos viram uma frase.
// suave: fala em volume mais baixo. som: a gravação que diz a mesma coisa, sem o número da versão.
export type Fala = { id: string; texto: string; som: string; novo?: true; suave?: boolean }

// Só números e "adendo" ou "parte": qualquer outro nome vira "um prompt".
export const falado = (nome: string, artigo = '') => {
  const m = /^v0*(\d{1,6})(?:[ _]*(adendo|parte)[ _]*(\d{1,3}))?/i.exec(nome)
  return m ? `${artigo}versão ${m[1]}${m[2] ? ` ${m[2].toLowerCase()} ${m[3]}` : ''}` : 'um prompt'
}

// As gravações que podem existir em vozes\<idioma>\<feminina ou masculina>. Só um nome desta lista vira caminho de arquivo.
export const GRAVADAS = [
  'amostra', 'som-ligado', 'idioma-alterado', 'prompt-novo', 'prompts-novos', 'prompt-alterado', 'prompt-invalido', 'prompt-sumiu', 'envio-falhou',
  'execucao-iniciada', 'execucao-andamento', 'relatorio-gravado', 'execucao-concluida', 'fila-concluida', 'proxima',
  'leitura-iniciada', 'leitura-conferida', 'leitura-ressalva', 'leitura-reaberta', 'leitura-sem-situacao', 'leitura-falhou', 'sem-linha',
  'abrir-ler-opencode', 'abrir-ler-claude', 'abrir-ler-chat', 'lembrar-ler-opencode', 'lembrar-ler-claude', 'lembrar-ler-chat',
  'abrir-executar-opencode', 'abrir-executar-claude', 'lembrar-executar-opencode', 'lembrar-executar-claude', 'versao-bloqueada',
]

const LIDO: Record<Ciclo, string> = {
  'fechado ✔': 'conferida. Ciclo fechado', 'fechado ⚠': 'conferida com ressalva. Ciclo fechado', 'reaberto ✗': 'não conferida. Ciclo reaberto', 'fechado ?': 'sem situação. Ciclo fechado',
}
const LIDA: Record<Ciclo, string> = { 'fechado ✔': 'leitura-conferida', 'fechado ⚠': 'leitura-ressalva', 'reaberto ✗': 'leitura-reaberta', 'fechado ?': 'leitura-sem-situacao' }
export const falaDaLeitura = (nome: string, mtimeMs: number, ciclo: Ciclo): Fala =>
  ({ id: `leitura|${nome}|${mtimeMs}`, texto: `Leitura concluída: ${falado(nome)}, ${LIDO[ciclo]}`, som: LIDA[ciclo] })

// Uma versão terminada que não anda sozinha. O texto vai para a tela; a fala sai uma vez por versão do arquivo.
export type Parada = { id: string; texto: string; fala: string; som: string }
const PARADA = 2 * 60_000
const DOIS_DIAS = 48 * 60 * 60_000
export const paradasDe = (itens: Item[], agora: number): Parada[] =>
  itens.filter(i => agora - i.mtimeMs >= PARADA && i.commits === '' && agora - i.mtimeMs < DOIS_DIAS).slice(0, 3)
    .map(i => ({ id: `linha|${i.nome}|${i.mtimeMs}`, texto: `A ${i.titulo} terminou sem a linha dela no INDEX.md: peça a linha ao chat que executou.`, fala: `Atenção: ${falado(i.nome)} terminou sem a linha no índice`, som: 'sem-linha' }))

// O próximo passo é de um programa que precisa estar aberto: a frase sai na faixa da etapa e na voz.
// chat: o Claude está em uso, mas a conversa escolhida para ler foi fechada.
const ABRIR = { opencode: 'o OpenCode', claude: 'o Claude', chat: 'o chat leitor do Claude' }
// programa: o nome exato, quando o Modo Revezamento diz qual; a gravação continua dizendo só "o Claude".
export type Abrir = { quem: keyof typeof ABRIR; desde: number; programa?: string }
// Tempo para quem já está aberto começar sozinho, antes de a voz pedir.
const ESPERA_DA_VOZ = 20_000
// Enquanto ninguém abre, a voz lembra de novo, mais baixo. Para sozinha quando a etapa começa.
const REPETE = 3 * 60_000
export const pedidosDe = (itens: Item[], gerados: Prompt[], ler: Abrir | null, executar: 'opencode' | 'claude' | '', agora: number, repete = true, executor?: string): Pedido[] => {
  const pedido = (etapa: Pedido['etapa'], quem: Abrir['quem'], { nome, titulo, mtimeMs }: Item | Prompt, marca: string | number, programa?: string): Pedido => {
    const nomeDele = programa ? `o ${programa}` : ABRIR[quem]
    const frase = `Abra ${nomeDele} para ${etapa === 'ler' ? 'fazer a leitura da ' : 'executar a '}`
    const idade = agora - mtimeMs
    const vez = repete ? Math.max(0, Math.floor((idade - ESPERA_DA_VOZ) / REPETE)) : 0
    const lembrete = `${nomeDele[0]!.toUpperCase()}${nomeDele.slice(1)} ainda não foi aberto. Abra para ${etapa === 'ler' ? 'concluir a leitura da ' : 'executar a '}`
    return {
      id: `abrir|${etapa}|${nome}|${marca}${vez ? `|${vez}` : ''}`, etapa, nome, texto: frase + titulo, suave: vez > 0, som: `${vez ? 'lembrar' : 'abrir'}-${etapa}-${quem}`,
      fala: idade >= ESPERA_DA_VOZ && idade < DOIS_DIAS / 2 ? (vez ? lembrete : frase) + falado(nome) : '',
    }
  }
  const lida = ler && itens.filter(i => i.leitura === null && i.commits !== '' && i.mtimeMs >= ler.desde).sort((a, b) => b.mtimeMs - a.mtimeMs)[0]
  const feito = executar && gerados.filter(p => ['gerado', 'do OpenCode'].includes(p.estado) && p.para === executar && p.estavel && agora - p.mtimeMs < DOIS_DIAS)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }))[0]
  return [...(lida ? [pedido('ler', ler.quem, lida, lida.mtimeMs, ler.programa)] : []), ...(feito ? [pedido('executar', executar, feito, feito.sha.slice(0, 8), executor)] : [])]
}

const posicao = (p: Prompt) => (loteDe(p) ? p.registro!.fila!.split('/').map(Number) : [1, 1]) as [number, number]
// A fila grava a decisão antes de a sessão ficar livre: só começou quem não tem outro na frente.
const comecou = (p: Prompt | undefined, todos: Prompt[]) =>
  !!p && emExecucao(p) && p.registro!.estado.startsWith('executando') &&
  !todos.some(q => loteDe(p) && loteDe(q) === loteDe(p) && posicao(q)[0] < posicao(p)[0] && emExecucao(q))
// 2, 5, 10, 15… minutos.
const marco = (ms: number) => { const min = Math.floor(ms / 60_000); return min < 5 ? (min >= 2 ? 2 : 0) : min - (min % 5) }

// O prompt antigo também só espera a escolha.
const ATENCAO: Record<string, string> = { antigo: 'prompt-novo', alterado: 'prompt-alterado', 'inválido': 'prompt-invalido', sumiu: 'prompt-sumiu' }
export const falasDosPrompts = (antes: Prompts, depois: Prompts, agora: number, trabalhando: boolean): Fala[] => {
  const falas: Fala[] = []
  const { itens } = depois
  for (const p of itens) {
    const a = antes.itens.find(i => i.nome === p.nome)
    const id = `${p.nome}|${p.sha.slice(0, 8)}|${p.registro?.lote ?? ''}`
    if (esperaDecisao(p) && !(a?.sha === p.sha && a.estado === p.estado)) {
      if (p.estado === 'gerado') falas.push({ id: `novo|${id}`, texto: p.nome, som: 'prompt-novo', novo: true })
      else falas.push({ id: `atencao|${p.estado}|${id}`, texto: `Atenção: ${falado(p.nome)}, prompt ${p.estado}`, som: ATENCAO[p.estado]! })
    }
    if (comecou(p, itens)) {
      const [vez, total] = posicao(p)
      const inicio = inicioDe(p, itens)
      if (!comecou(a, antes.itens)) falas.push({ id: `inicio|${id}`, texto: `Execução iniciada: ${falado(p.nome)}${total > 1 ? `, ${vez} de ${total}` : ''}`, som: 'execucao-iniciada' })
      else if ((p.relatorio ?? 0) > inicio) {
        if ((a!.relatorio ?? 0) !== p.relatorio) falas.push({ id: `gravado|${id}`, texto: `Relatório da ${falado(p.nome)} gravado, finalizando`, som: 'relatorio-gravado' })
      } else {
        const min = marco(agora - inicio)
        // Só ao cruzar o marco, e com alguém trabalhando: um prompt abandonado não fala.
        if (min > marco(agora - inicio - 15_000) && trabalhando) falas.push({ id: `tempo|${min}|${id}`, texto: `${falado(p.nome)}, em andamento há ${min} minutos`, som: 'execucao-andamento' })
      }
    }
    if (p.estado === 'executado' && a && a.estado !== 'executado' && p.registro) {
      falas.push({ id: `fim|${id}`, texto: `Execução concluída: ${falado(p.nome)}`, som: 'execucao-concluida' })
      const lote = loteDe(p) ? itens.filter(i => loteDe(i) === loteDe(p)) : []
      const total = posicao(p)[1]
      if (total > 1 && lote.some(i => posicao(i)[0] === total) && !lote.some(emExecucao))
        falas.push({ id: `fila|${loteDe(p)}`, texto: `Fila concluída, ${lote.filter(i => i.estado === 'executado').length} de ${total}`, som: 'fila-concluida' })
    }
  }
  if (depois.lendo && depois.lendo.versao !== antes.lendo?.versao)
    falas.push({ id: `lendo|${depois.lendo.versao}|${depois.lendo.mtimeMs}`, texto: `Leitura iniciada: ${falado(depois.lendo.versao)}`, som: 'leitura-iniciada' })
  return falas
}

export const frase = (falas: Fala[]) => {
  const novos = falas.filter(f => f.novo).map(f => falado(f.texto))
  const inicio = novos.length === 0 ? [] : [`Ciclo iniciado. ${novos.length === 1 ? 'Um prompt novo aguarda' : `${novos.length} prompts novos aguardam`} a sua escolha: ${novos.slice(0, 5).join(', ')}`]
  const texto = [...inicio, ...falas.filter(f => !f.novo).map(f => f.texto)].map(t => t[0]!.toUpperCase() + t.slice(1)).join('. ')
  return texto && `${texto}.`
}

// Na mesma ordem da frase: os prompts que chegam juntos tocam uma gravação só.
export const sonsDe = (falas: Fala[]) => {
  const novos = falas.filter(f => f.novo).length
  return [...(novos > 0 ? [novos === 1 ? 'prompt-novo' : 'prompts-novos'] : []), ...falas.filter(f => !f.novo).map(f => f.som)]
}

export type Audio = { quem: 'feminina' | 'masculina'; ritmo: 'calmo' | 'normal' | 'rapido' }
const RITMOS = { calmo: '0.85', normal: '1', rapido: '1.3' }
// Escolha ausente ou estragada volta ao padrão.
export const audioDe = (v: unknown): Audio => {
  const { quem, ritmo } = (v ?? {}) as Partial<Record<string, unknown>>
  return { quem: quem === 'masculina' ? quem : 'feminina', ritmo: ritmo === 'calmo' || ritmo === 'rapido' ? ritmo : 'normal' }
}

// Vozes já instaladas no Windows no idioma do painel, sem internet. A masculina em português só existe na parte nova do Windows; se ela falhar, fala a voz antiga do mesmo idioma.
// Sem voz nenhuma no idioma, tocam as gravações pedidas, na ordem: a voz escolhida ou, se faltar o arquivo, a outra.
// O mutex segura a segunda voz até a primeira terminar, também entre programas diferentes.
const SCRIPT = [
  "$m = New-Object System.Threading.Mutex($false, 'YPanelVoz');",
  "try { [void]$m.WaitOne(45000) } catch {};",
  "$l = $env:YPANEL_IDIOMA; $casa = @{ pt = 'pt-BR'; en = 'en-US'; es = 'es-ES' }[$l]; $fim = 0;",
  "try { try { Add-Type -AssemblyName System.Runtime.WindowsRuntime;",
  "[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime];",
  "$delas = @([Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like ($l + '*') } | Sort-Object { $_.Language -ne $casa });",
  "$v = @($delas | Where-Object { $_.Gender -eq $env:YPANEL_QUEM }) + $delas | Select-Object -First 1;",
  "if (-not $v) { throw 'sem voz' };",
  "$s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer; $s.Voice = $v;",
  "$s.Options.SpeakingRate = [double]::Parse($env:YPANEL_RITMO, [cultureinfo]::InvariantCulture); $s.Options.AudioVolume = [double]::Parse($env:YPANEL_VOLUME, [cultureinfo]::InvariantCulture);",
  "$f = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation?1' } | Select-Object -First 1;",
  "$t = $f.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($s.SynthesizeTextToStreamAsync($env:YPANEL_VOZ)));",
  "(New-Object System.Media.SoundPlayer ([System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($t.Result))).PlaySync()",
  "} catch { Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;",
  "$v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq $l } | Select-Object -First 1;",
  "if ($v) { $s.SelectVoice($v.VoiceInfo.Name); $s.Volume = [int](100 * [double]::Parse($env:YPANEL_VOLUME, [cultureinfo]::InvariantCulture)); $s.Speak($env:YPANEL_VOZ) } else { $fim = 3;",
  "$quem = @('feminina', 'masculina'); if ($env:YPANEL_QUEM -eq 'Male') { [array]::Reverse($quem) };",
  "$sons = @($env:YPANEL_GRAVADAS -split ' ' | Where-Object { $_ }); $boas = 0;",
  "$sons | ForEach-Object { $nome = $_; $a = $quem | ForEach-Object { $env:YPANEL_VOZES + '\\' + $l + '\\' + $_ + '\\' + $nome + '.wav' } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1;",
  "try { if ((Get-Item -LiteralPath $a).Length -gt 1MB) { throw 'grande demais' }; (New-Object System.Media.SoundPlayer $a).PlaySync(); $boas++ } catch {} };",
  "if ($boas -gt 0 -and $boas -eq $sons.Count) { $fim = 4 } } }",
  "} finally { try { $m.ReleaseMutex() } catch {} }; exit $fim",
].join(' ')
const POWERSHELL = ['C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', '-NoProfile', '-NonInteractive', '-Command'] as const
export const COMANDO_VOZ = [...POWERSHELL, SCRIPT] as const
// O idioma em que o Windows aparece para a pessoa, como "pt-BR".
export const COMANDO_IDIOMA = [...POWERSHELL, '(Get-UICulture).Name'] as const
// O código com que o comando termina quando o Windows não tem voz no idioma.
export const SEM_VOZ = 3
// O código de quem falou pela gravação.
export const SO_GRAVADA = 4
export const FALTA_VOZ = 'o Windows não tem voz no idioma escolhido'
// Abre a tela de voz do Windows. Só com o clique da pessoa.
export const COMANDO_CONFIGURAR = [...POWERSHELL, "Start-Process 'ms-settings:speech'"] as const
// Abre um vídeo da Ajuda no reprodutor do Windows. O caminho vai pela variável, nunca dentro do comando.
export const COMANDO_VIDEO = [...POWERSHELL, "$ErrorActionPreference = 'Stop'; Invoke-Item -LiteralPath $env:YPANEL_VIDEO"] as const
// sons: vazio com a chave "Usar voz gravada" desligada. vozes: a pasta das gravações, sempre a do pacote.
export const variaveisDaVoz = (texto: string, { quem, ritmo }: Audio, idioma = 'pt', suave = false, sons: unknown[] = [], vozes = '') => ({
  YPANEL_GRAVADAS: sons.filter(s => GRAVADAS.includes(s as string)).slice(0, 3).join(' '), YPANEL_VOZES: vozes,
  YPANEL_VOLUME: suave ? '0.5' : '1', YPANEL_VOZ: texto, YPANEL_IDIOMA: idioma, YPANEL_QUEM: quem === 'masculina' ? 'Male' : 'Female', YPANEL_RITMO: RITMOS[ritmo],
})

// O que a faixa da voz diz. O caminho é o do Windows 11.
export const AVISO_GRAVADA = 'Usando a voz gravada. Para ouvir também o número da versão, instale a voz do Windows.'
export const CAMINHO_DA_VOZ = 'Para instalar: Configurações > Hora e idioma > Fala > Gerenciar vozes > Adicionar vozes.'
export const VOZ_ESPANHOLA = 'Na lista, escolha "Espanhol (Espanha)".'
