import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const PASTA = 'C:\\Projetos\\Loja\\relatorios_execucoes'
const PANE = {
  plugin: 'ypanel-mod-view-monitor',
  component: 'Pane',
  requestId: 'relatorios',
  props: { title: 'Relatórios', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const
const SESSOES = 'C:\\Users\\X\\.claude\\sessions'
const HOJE = Date.UTC(2026, 11, 22, 15, 0)
const SEGREDO = 'abcDEF1234567890abcDEF1234567890'

type Arquivo = { texto: string; mtimeMs: number; link?: boolean; real?: string }
const PROMPTS = `${PASTA}\\prompts`
const ESTADO = `${PROMPTS}\\.estado`
const LEITURAS = `${PASTA}\\leituras`

const mundo = (on: On, arquivos: Map<string, Arquivo> | undefined, config: unknown = [{ rotulo: 'Loja', pasta: PASTA }], now = Date.UTC(2026, 11, 22, 20, 0), gravado: Record<string, unknown> = {}) => {
  const estado = { arquivos, toasts: [] as string[], copiado: '', pastas: [PASTA], sessoes: {} as Record<string, unknown>, leituras: [] as string[], consultas: [] as string[], ilegivel: false, titulos: [] as string[], naoAbre: '', raiz: 'C:\\Projetos\\Loja', lidas: undefined as Map<string, Arquivo> | undefined, leiturasFora: false, semVolta: false,
    prompts: undefined as Map<string, Arquivo> | undefined, registros: new Map<string, { texto: string; versao: number; mtimeMs?: number }>(), gravados: [] as string[], enviados: [] as { text: string; consent?: string }[], recusa: '', falas: [] as string[], comandos: [] as string[][], vozQuebrada: false, semManifesto: false, promptsLink: false, sessao: 'propria' }
  if (!('controles' in gravado)) gravado.controles = true
  // O desenho anterior continua coberto; o compacto, que é o padrão, tem testes próprios no fim.
  if (!('compacto' in gravado)) gravado.compacto = false
  // A confirmação, ligada por padrão, tem testes próprios; os anteriores valem com ela desligada.
  if (!('confirmarAntes' in gravado)) gravado.confirmarAntes = false
  let geracao = 0
  const bytes = (texto: string) => new TextEncoder().encode(texto)
  const relogio = mock.clock(on, { now })
  const versoes: Record<string, number> = {}
  const versao = (k: string) => versoes[k] ?? (k in gravado ? 1 : 0)
  on('store.get', (_, e) =>
    estado.ilegivel ? { deny: 'store: not JSON' } : { value: gravado[e.key], ...(e.isVersioned && { version: versao(e.key) }) })
  on('store.set', (_, e) => {
    if (estado.ilegivel) return { deny: 'store: not JSON' }
    if (e.ifVersion !== undefined && e.ifVersion !== versao(e.key)) return { value: { isSet: false, version: versao(e.key) } }
    gravado[e.key] = e.value
    versoes[e.key] = versao(e.key) + 1
    return { value: e.ifVersion === undefined ? undefined : { isSet: true, version: versao(e.key) } }
  })
  mock.env(on, { USERPROFILE: 'C:\\Users\\X' })
  on('session.id', () => ({ value: estado.sessao }))
  on('prompt.submit', async (_, e: any) => { estado.enviados.push(e); if (estado.semVolta) await new Promise(() => {}); return estado.recusa ? { drop: estado.recusa } : { text: e.text } })
  on('fs.write', (_, e) => {
    estado.gravados.push(e.path)
    const atual = estado.registros.get(nomeDe(e.path))?.versao ?? 0
    if (e.ifVersion !== atual) return { value: { isSet: false, version: atual } }
    estado.registros.set(nomeDe(e.path), { texto: e.text, versao: ++geracao })
    return { value: { isSet: true, version: geracao } }
  })
  on('process.run', (_, e: any) => { estado.falas.push(e.env?.YPANEL_VOZ ?? e.init?.env?.YPANEL_VOZ); estado.comandos.push([...e.argv]); return { value: { exitCode: estado.vozQuebrada ? 1 : 0, stdout: '', stderr: '' } } as any })
  on('session.root', () => ({ value: estado.raiz }))
  on('command.register', () => ({ value: { command: 'relatorios' } }))
  on('ui.open', (_, e) => { estado.titulos.push(String(e.title)); return { value: { isPlaced: true } } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.toast', (_, e) => { estado.toasts.push(String(e.text)); return { value: undefined } })
  on('ui.copy', (_, e) => { estado.copiado = e.text; return { value: { isCopied: true } } })
  const nomeDe = (p: string) => p.slice(p.lastIndexOf('\\') + 1)
  on('fs.stat', (_, e) => {
    estado.consultas.push(e.path)
    const dir = { kind: 'dir' as const, size: 0, mtimeMs: 0, isLink: false, realPath: e.path }
    if (e.path === PROMPTS) return estado.prompts ? { value: { ...dir, isLink: estado.promptsLink } } : { deny: 'fs.stat failed: ENOENT' }
    if (e.path === ESTADO) return estado.registros.size ? { value: dir } : { deny: 'fs.stat failed: ENOENT' }
    if (e.path.startsWith(ESTADO)) {
      const r = estado.registros.get(nomeDe(e.path))
      return r ? { value: { ...dir, kind: 'file' as const, size: r.texto.length, version: r.versao, mtimeMs: r.mtimeMs ?? 0 } } : { deny: 'fs.stat failed: ENOENT' }
    }
    if (e.path.startsWith(PROMPTS)) {
      const a = estado.prompts?.get(nomeDe(e.path))
      return a ? { value: { ...dir, kind: 'file' as const, size: bytes(a.texto).length, mtimeMs: a.mtimeMs, realPath: a.real ?? e.path } } : { deny: 'fs.stat failed: ENOENT' }
    }
    if (e.path === LEITURAS && estado.lidas)
      return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, realPath: estado.leiturasFora ? 'C:\\fora' : e.path } }
    if (e.path.startsWith(LEITURAS)) {
      const l = estado.lidas?.get(nomeDe(e.path))
      if (!l) return { deny: 'fs.stat failed: ENOENT' }
      return { value: { kind: 'file', size: l.texto.length, mtimeMs: l.mtimeMs, isLink: !!l.link, realPath: l.real ?? e.path } }
    }
    const a = estado.arquivos?.get(nomeDe(e.path))
    if (estado.pastas.includes(e.path) && estado.arquivos)
      return { value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, realPath: e.path } }
    if (!a) return { deny: 'fs.stat failed: ENOENT' }
    return { value: { kind: 'file', size: a.texto.length, mtimeMs: a.mtimeMs, isLink: false, realPath: e.path } }
  })
  on('fs.list', (_, e) => ({
    value: e.path === ESTADO ? [...estado.registros].map(([name, r]) => ({ name, kind: 'file' as const, size: r.texto.length, mtimeMs: 0, isLink: false }))
      : e.path === PROMPTS ? [...estado.prompts!].map(([name, a]) => ({ name, kind: 'file' as const, size: bytes(a.texto).length, mtimeMs: a.mtimeMs, isLink: !!a.link }))
      : e.path === LEITURAS ? [...estado.lidas!].map(([name, a]) => ({ name, kind: 'file' as const, size: a.texto.length, mtimeMs: a.mtimeMs, isLink: !!a.link })) : e.path === SESSOES ? Object.keys(estado.sessoes).map(name => ({ name, kind: 'file' as const, size: 9, mtimeMs: 0, isLink: false })) : e.path === 'C:\\Projetos' ? ['Loja', 'Blog', 'docs'].map(name => ({ name, kind: 'dir' as const, size: 0, mtimeMs: 0, isLink: false })) : [...estado.arquivos!].map(([name, a]) => ({ name, kind: 'file' as const, size: a.texto.length, mtimeMs: a.mtimeMs, isLink: false })),
  }))
  on('fs.read', (_, e) => {
    estado.leituras.push(e.path)
    if (e.path.endsWith('pastas.json')) return config === null ? { deny: 'fs.read failed: ENOENT' } : { value: JSON.stringify(config) }
    if (e.path.endsWith('plugin.json')) return estado.semManifesto ? { deny: 'fs.read failed: ENOENT' } : { value: '{"version":"1.2.3"}' }
    if (e.path.startsWith(ESTADO)) return { value: estado.registros.get(nomeDe(e.path))!.texto }
    if (e.path.startsWith(PROMPTS)) return { value: { base64: (bytes(estado.prompts!.get(nomeDe(e.path))!.texto) as any).toBase64() } }
    if (estado.naoAbre && e.path.endsWith(estado.naoAbre)) return { deny: 'fs.read failed: EBUSY' }
    if (e.path.startsWith(SESSOES)) return { value: JSON.stringify(estado.sessoes[nomeDe(e.path)]) }
    if (e.path.startsWith(LEITURAS)) return { value: estado.lidas!.get(nomeDe(e.path))!.texto.slice(0, e.length) }
    return { value: estado.arquivos!.get(nomeDe(e.path))!.texto.slice(0, e.length) }
  })
  return { estado, relogio }
}

const exemplo = () =>
  new Map<string, Arquivo>([
    ['v160_adendo1.md', { texto: 'velho', mtimeMs: HOJE + 1_000 }],
    ['v161_parte3.md', { texto: `<b>oi</b> password=${SEGREDO}`, mtimeMs: HOJE + 3_000 }],
    ['v161.md', { texto: 'meio', mtimeMs: HOJE + 2_000 }],
    ['INDEX.md', { texto: '| v161_parte3.md | testes ok |\n| v161.md | falhas conhecidas |', mtimeMs: HOJE + 9_000 }],
    ['LEIA-ME.md', { texto: 'x', mtimeMs: HOJE + 9_000 }],
    ['notas.txt', { texto: 'x', mtimeMs: HOJE + 9_000 }],
  ])

const iniciar = ($: any) => $.session.start({ cwd: 'C:\\', surface: 'desktop', isInteractive: true })

test('lista, abre, copia, marca como visto e percebe arquivo novo', async ($, on) => {
  const { estado, relogio } = mundo(on, exemplo())
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const novos = async () => (await ui.findAll({ type: 'Text', text: /^• v\d/ })).length
  const linhas = async () =>
    (await ui.findAll({ type: 'Text', text: /^[•\u00a0] v\d/ })).map((b: { text: string }) => b.text.slice(2))

  expect(await linhas()).toEqual(['v161 parte 3', 'v161', 'v160 adendo 1'])
  expect(await ui.find({ type: 'Text', text: /^✓ ok$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^! falhas conhecidas$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^sem teste$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^3 não vistos$/ })).toBeDefined()
  expect(estado.toasts).toEqual([])

  await ui.press({ key: `${PASTA}|v161_parte3.md` })
  expect((await ui.find({ type: 'Text', text: /oi/ }))?.text).toBe('<b>oi</b> password=[removido]')
  await ui.press({ key: 'copiar' })
  expect(estado.copiado).toBe('<b>oi</b> password=[removido]')
  await ui.press({ key: 'voltar' })
  expect(await novos()).toBe(2)

  estado.arquivos!.set('v162.md', { texto: 'novo', mtimeMs: HOJE + 4_000 })
  await relogio.advance(15_000)
  expect((await linhas())[0]).toBe('v162')
  expect(estado.toasts.filter(t => /v162/.test(t)).length).toBe(1)

  const vistos = async () => (await ui.findAll({ type: 'Text', text: /^visto$/ })).length
  expect(await vistos()).toBe(1)
  await ui.press({ key: 'marcar-tudo' })
  expect(await novos()).toBe(0)
  expect(await vistos()).toBe(4)
  expect(estado.toasts.at(-1)).toBe('3 relatórios marcados como vistos')
  expect(await ui.find({ type: 'Text', text: 'todos vistos' })).toBeDefined()
  // Continua visto depois de reler o registro gravado.
  await relogio.advance(15_000)
  expect(await vistos()).toBe(4)
  expect(await ui.find({ key: 'marcar-tudo' })).toBeUndefined()

  // Um relatório alterado volta a ser novo.
  estado.arquivos!.set('v162.md', { texto: 'novo 2', mtimeMs: HOJE + 5_000 })
  await relogio.advance(15_000)
  expect(await novos()).toBe(1)
  await ui.unmount()
})

test('VS Code: mesmos dados e funções, com rótulos curtos e cores fora do botão', async ($, on) => {
  const { estado } = mundo(on, exemplo())
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'vscode' })
  const rotulo = async (key: string) => (await ui.find({ key }))?.text
  expect(await rotulo(`${PASTA}|v161_parte3.md`)).toBe('• v161 parte 3')
  expect(await rotulo('marcar-tudo')).toBe('Marcar 3 como vistos')
  expect(await rotulo('avisar')).toBe('Desligar')
  expect(await rotulo('pausar')).toBe('Pausar')
  expect((await ui.find({ type: 'Text', text: /^✓ ok$/ }))?.props.color).toBe('#4ADE80')
  await ui.press({ key: `${PASTA}|v161_parte3.md` })
  expect((await ui.find({ type: 'Text', text: /oi/ }))?.text).toBe('<b>oi</b> password=[removido]')
  await ui.press({ key: 'copiar' })
  expect(estado.copiado).toBe('<b>oi</b> password=[removido]')
  await ui.press({ key: 'voltar' })
  expect(await rotulo(`${PASTA}|v161_parte3.md`)).toBe('v161 parte 3')
  await ui.press({ key: 'marcar-tudo' })
  expect(await ui.find({ type: 'Text', text: 'todos vistos' })).toBeDefined()
  await ui.press({ key: 'avisar' })
  expect(await ui.find({ type: 'Text', text: /^DESLIGADOS$/ })).toBeDefined()
  await ui.press({ key: 'pausar' })
  expect(await ui.find({ type: 'Text', text: /^PAUSADA$/ })).toBeDefined()
  await ui.unmount()
})

for (const surface of ['desktop', 'vscode'] as const)
  test(`visto só depois de visualizar: ${surface}`, async ($, on) => {
    const gravado: Record<string, unknown> = {}
    const { estado, relogio } = mundo(on, exemplo(), undefined, undefined, gravado)
    await iniciar($)
    const ui = await $.ui.mount({ ...PANE, surface })
    const vistos = () => Object.keys((gravado.vistos ?? {}) as object).map(k => k.split('|')[1]).sort()
    const naTela = async () => (await ui.findAll({ type: 'Text', text: /^visto$/ })).length

    // Aparecer na lista e o tempo passar não contam como visualizar.
    await relogio.advance(60_000)
    expect(await naTela()).toBe(0)
    expect(vistos()).toEqual([])

    // Abrir marca só o que foi aberto.
    await ui.press({ key: `${PASTA}|v161.md` })
    await ui.press({ key: 'voltar' })
    expect(await naTela()).toBe(1)
    expect(vistos()).toEqual(['v161.md'])

    // Não conseguiu abrir: continua sem visto.
    estado.naoAbre = 'v161_parte3.md'
    await ui.press({ key: `${PASTA}|v161_parte3.md` })
    expect(await ui.find({ type: 'Text', text: /Não foi possível abrir/ })).toBeDefined()
    await ui.press({ key: 'voltar' })
    expect(vistos()).toEqual(['v161.md'])

    // Alterado depois de visto: volta a ficar sem visto.
    estado.arquivos!.set('v161.md', { texto: 'mudou', mtimeMs: HOJE + 5_000 })
    await relogio.advance(15_000)
    expect(await naTela()).toBe(0)
    await ui.unmount()
  })

test('led e botões de aviso e de pausa', async ($, on) => {
  const { estado, relogio } = mundo(on, exemplo())
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const led = async (text: RegExp) => (await ui.find({ type: 'Text', text }))?.props.color
  expect(await led(/^LIGADOS$/)).toBe('#4ADE80')
  expect(await led(/^ATIVA$/)).toBe('#4ADE80')
  await ui.press({ key: 'avisar' })
  expect(await led(/^DESLIGADOS$/)).toBe('#FCA5A5')
  estado.toasts.length = 0
  estado.arquivos!.set('v170.md', { texto: '', mtimeMs: HOJE + 6_000 })
  await relogio.advance(15_000)
  expect(await ui.find({ key: `${PASTA}|v170.md` })).toBeDefined()
  expect(estado.toasts).toEqual([])
  await ui.press({ key: 'avisar' })
  expect(await led(/^LIGADOS$/)).toBe('#4ADE80')

  await ui.press({ key: 'pausar' })
  expect(await led(/^PAUSADA$/)).toBe('#FCA5A5')
  const antes = estado.leituras.length
  estado.arquivos!.set('v171.md', { texto: '', mtimeMs: HOJE + 7_000 })
  await relogio.advance(60_000)
  expect(estado.leituras.length).toBe(antes)
  expect(await ui.find({ key: `${PASTA}|v171.md` })).toBeUndefined()
  await ui.press({ key: 'pausar' })
  await relogio.advance(15_000)
  expect(await ui.find({ key: `${PASTA}|v171.md` })).toBeDefined()
  await ui.unmount()
})

test('pasta ausente espera e aparece sozinha', async ($, on) => {
  const { estado, relogio } = mundo(on, undefined)
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'sem a pasta relatorios_execucoes' })).toBeDefined()
  estado.arquivos = exemplo()
  await relogio.advance(10_000)
  expect(await ui.find({ key: `${PASTA}|v161.md` })).toBeUndefined()
  await relogio.advance(5_000)
  expect(await ui.find({ key: `${PASTA}|v161.md` })).toBeDefined()
  await ui.unmount()
})

test('200 relatórios e um arquivo de 1 MB cabem no painel', async ($, on) => {
  const muitos = new Map<string, Arquivo>()
  for (let n = 100; n < 350; n++) muitos.set(`v${n}.md`, { texto: 'linha de texto\n'.repeat(n === 349 ? 90_000 : 1), mtimeMs: HOJE + n })
  mundo(on, muitos)
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.findAll({ type: 'Text', text: /^[•\u00a0] v\d/ })).length).toBe(200)
  await ui.press({ key: `${PASTA}|v349.md` })
  expect(await ui.find({ type: 'Text', text: /mostra só o começo/ })).toBeDefined()
  await ui.unmount()
})

const DOIS = [{ rotulo: 'Meu Loja', pasta: PASTA }, { raiz: 'C:\\Projetos' }]
const separados = (cwd: string, titulo: string | undefined) =>
  test(`cada chat mostra só o próprio projeto: ${cwd}`, async ($, on) => {
    const { estado, relogio } = mundo(on, exemplo(), DOIS)
    estado.pastas.push('C:\\Projetos\\Blog\\relatorios_execucoes', 'C:\\Projetos\\Loja2\\relatorios_execucoes')
    const sessao = (pasta: string) =>
      ({ sessionId: pasta, entrypoint: 'cli', status: 'busy', kind: 'interactive', cwd: pasta, name: pasta, statusUpdatedAt: 1 })
    estado.sessoes = { '1.json': sessao('c:\\Projetos\\Loja'), '2.json': sessao('C:\\Projetos\\Blog'), '3.json': sessao('C:\\Projetos\\Loja2') }
    estado.raiz = cwd
    await iniciar($)
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    const textos = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).map((t: { text: string }) => t.text)
    expect(await textos(/^(Meu Loja|Loja2?|Blog|docs)$/)).toEqual(titulo ? [titulo.replace('Meu ', ''), titulo] : [])
    expect((await textos(/não está na pasta de um projeto/)).length).toBe(titulo ? 0 : 1)
    estado.arquivos!.set('v170.md', { texto: '', mtimeMs: HOJE + 6_000 })
    await relogio.advance(15_000)
    expect(estado.toasts.map(t => t.split(':')[0])).toEqual(titulo ? [titulo] : [])
    expect(estado.titulos).toEqual([`YPanel · ${titulo ?? 'sem projeto'}`])
    await ui.unmount()
  })
separados('c:\\projetos\\Loja\\relatorios_execucoes', 'Meu Loja')
separados('C:\\Projetos\\Loja\\.claude\\worktrees\\x', 'Meu Loja')
separados('C:\\Projetos\\Blog', 'Blog')
separados('C:\\Projetos\\Loja2', 'Loja2')
separados('C:\\Projetos', undefined)
separados('D:\\outro', undefined)

test('sessões: mostra, avisa ao terminar, nunca abre as chaves', async ($, on) => {
  const { estado, relogio } = mundo(on, exemplo())
  const sessao = (sessionId: string, entrypoint: string, status: string) =>
    ({ sessionId, entrypoint, status, kind: 'interactive', cwd: 'c:\\Projetos\\Loja', name: 'Tarefa', statusUpdatedAt: 1_000 })
  estado.sessoes = {
    '1.json': sessao('a', 'claude-vscode', 'busy'),
    '2.json': sessao('propria', 'claude-desktop', 'busy'),
    '3.json': { ...sessao('c', 'cli', 'busy'), kind: 'print' },
    '1.abc.key': 'segredo',
  }
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const conta = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).length
  // A palavra virou ícone animado, com o texto alternativo.
  expect(await icones(ui, /^trabalhando$/)).toEqual({ total: 2, vivos: 2 })
  // O nome do chat fica inteiro, na linha de baixo.
  expect(await conta(/^ · VS Code$/)).toBe(1)
  expect((await ui.findAll({ type: 'Text', text: /^Tarefa$/ })).map((t: any) => t.props.wrap)).toEqual([undefined, undefined])

  estado.sessoes['1.json'] = sessao('a', 'claude-vscode', 'idle')
  estado.sessoes['2.json'] = sessao('propria', 'claude-desktop', 'idle')
  await relogio.advance(5_000)
  expect(await icones(ui, /^parada$/)).toEqual({ total: 2, vivos: 2 })
  expect(await icones(ui, /^trabalhando$/)).toEqual({ total: 0, vivos: 0 })
  expect(await conta(/^● (parada|trabalhando)/)).toBe(0)
  expect(estado.toasts).toEqual(['Loja (VS Code): terminou'])

  estado.sessoes['1.json'] = sessao('a', 'claude-vscode', 'busy')
  await relogio.advance(5_000)
  estado.sessoes['1.json'] = sessao('a', 'claude-vscode', 'waiting')
  await relogio.advance(5_000)
  expect(estado.toasts.at(-1)).toBe('Loja (VS Code): esperando você')
  expect(estado.leituras.some(p => p.endsWith('.key'))).toBe(false)
  await ui.unmount()
})

test('só mostra relatórios de hoje e de ontem, pelo dia de São Paulo', async ($, on) => {
  const meiaNoite = Date.UTC(2026, 11, 21, 3, 0) // 21/12 00:00 em São Paulo
  const { relogio } = mundo(on, new Map<string, Arquivo>([
    ['v1.md', { texto: '', mtimeMs: meiaNoite - 1 }],
    ['v2.md', { texto: '', mtimeMs: meiaNoite }],
    ['v3.md', { texto: '', mtimeMs: HOJE }],
  ]), undefined, Date.UTC(2026, 11, 23, 2, 59, 50)) // 22/12 23:59:50 em São Paulo
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const linhas = async () =>
    (await ui.findAll({ type: 'Text', text: /^[•\u00a0] v\d/ })).map((b: { text: string }) => b.text.slice(2))
  expect(await linhas()).toEqual(['v3', 'v2'])
  expect(await ui.find({ type: 'Text', text: /^2 não vistos$/ })).toBeDefined()
  await ui.press({ key: 'anteriores' })
  expect(await linhas()).toEqual(['v3', 'v2', 'v1'])
  await ui.press({ key: 'anteriores' })
  expect(await linhas()).toEqual(['v3', 'v2'])
  await relogio.advance(15_000) // virou 23/12
  expect(await linhas()).toEqual(['v3'])
  await ui.unmount()
})

test('usa a hora, o nome, o commit e o detalhe do INDEX no formato do LEIA-ME', async ($, on) => {
  mundo(on, new Map<string, Arquivo>([
    ['v1_a_v3_reconstruido.md', { texto: 'a', mtimeMs: HOJE }],
    ['v4.md', { texto: 'b', mtimeMs: HOJE + 9_000 }],
    ['v4_adendo1.md', { texto: 'c', mtimeMs: HOJE }],
    ['v5.md', { texto: 'd', mtimeMs: HOJE - 60_000 }],
    ['INDEX.md', { texto: [
      '- **v4 adendo 1** · 22/12/2026 12:30 · sem commit · [v4_adendo1.md](v4_adendo1.md) · sem número de teste',
      '- **v4** · 22/12/2026 12:30 · commit abc1234 · [v4.md](v4.md) · falhas conhecidas: 10 testes, 2 antigas',
      '- **v1 a v3** · 19/12/2026 10:00 · commits a1 a b2 · [v1_a_v3_reconstruido.md](v1_a_v3_reconstruido.md) · testes ok',
    ].join('\n'), mtimeMs: HOJE }],
  ]))
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const linhas = async () =>
    (await ui.findAll({ type: 'Text', text: /^[•\u00a0] v\d/ })).map((b: { text: string }) => b.text.slice(2))
  // v5 ainda sem linha no INDEX: vale a hora do arquivo (11:59).
  expect(await linhas()).toEqual(['v4 adendo 1', 'v4', 'v5'])
  await ui.press({ key: 'anteriores' })
  expect((await linhas()).at(-1)).toBe('v1 a v3')
  await ui.press({ key: `${PASTA}|v4.md` })
  expect(await ui.find({ type: 'Text', text: 'commit abc1234 · 10 testes, 2 antigas' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /22\/12\/2026,? 12:30/ })).toBeDefined()
  await ui.unmount()
})

const aoAbrir = (nome: string, gravado: Record<string, unknown>, ligado: boolean) =>
  test(`avisos ao abrir: ${nome}`, async ($, on) => {
    const { estado, relogio } = mundo(on, exemplo(), undefined, undefined, gravado)
    await iniciar($)
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    expect(await ui.find({ type: 'Text', text: ligado ? /^LIGADOS$/ : /^DESLIGADOS$/ })).toBeDefined()
    estado.arquivos!.set('v170.md', { texto: '', mtimeMs: HOJE + 6_000 })
    await relogio.advance(15_000)
    expect(estado.toasts.filter(t => /v170/.test(t)).length).toBe(ligado ? 1 : 0)
    await ui.unmount()
  })
aoAbrir('sem escolha gravada', {}, true)
aoAbrir('desligado antigo (antes da v167) não conta', { avisar: false }, true)
aoAbrir('escolha desligada continua', { avisosLigados: false }, false)
aoAbrir('escolha ligada continua', { avisosLigados: true }, true)
aoAbrir('valor estranho cai no padrão', { avisosLigados: 'xx' }, true)

test('escolha dos avisos: grava, e a feita em outra sessão chega aqui', async ($, on) => {
  const gravado: Record<string, unknown> = {}
  const { relogio } = mundo(on, exemplo(), undefined, undefined, gravado)
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'avisar' })
  expect(gravado.avisosLigados).toBe(false)
  await relogio.advance(15_000)
  expect(await ui.find({ type: 'Text', text: /^DESLIGADOS$/ })).toBeDefined()
  gravado.avisosLigados = true // clique em outra sessão
  await relogio.advance(5_000)
  expect(await ui.find({ type: 'Text', text: /^LIGADOS$/ })).toBeDefined()
  await ui.unmount()
})

test('armazenamento ilegível: avisos ligados e lista na tela, sem erro', async ($, on) => {
  const { estado } = mundo(on, exemplo())
  estado.ilegivel = true
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'controles' })
  expect(await ui.find({ type: 'Text', text: /^LIGADOS$/ })).toBeDefined()
  expect(await ui.find({ key: `${PASTA}|v161.md` })).toBeDefined()
  await ui.unmount()
})

const leitura = (situacao: string, texto = 'Tudo certo.', mtimeMs = HOJE + 60_000): Arquivo =>
  ({ texto: `Situação: ${situacao}\nLeitura do Claude Desktop · 22/12/2026 12:40\n${texto}\n`, mtimeMs })
const seis = () => new Map<string, Arquivo>([1, 2, 3, 4, 5, 6].map(n => [`v${n}.md`, { texto: `relatório ${n}`, mtimeMs: HOJE - n }]))

for (const surface of ['desktop', 'vscode'] as const)
  test(`ciclo: todos os estados, contadores, filtro e caixa: ${surface}`, async ($, on) => {
    const gravado: Record<string, unknown> = {}
    const { estado } = mundo(on, seis(), undefined, undefined, gravado)
    estado.lidas = new Map([
      ['v1.leitura.md', leitura('conferido', '<b>oi</b> api_key=FALSO-TESTE')],
      ['v2.leitura.md', leitura('conferido com ressalva')],
      ['v3.leitura.md', leitura('não conferido')],
      ['v4.leitura.md', leitura('talvez', 'texto estranho')],
      ['v6.leitura.md', { texto: '  \n', mtimeMs: HOJE }], // gravação pela metade
      ['v99.leitura.md', leitura('conferido')], // sem relatório
    ])
    await iniciar($)
    const ui = await $.ui.mount({ ...PANE, surface })
    const conta = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).length
    const ha = async (nome: string) => !!(await ui.find({ key: `${PASTA}|${nome}` }))
    for (const s of ['fechado ✔', 'fechado ⚠', 'reaberto ✗', 'fechado ?'])
      expect((await ui.findAll({ type: 'Text', text: s })).length).toBe(1)
    expect((await ui.find({ type: 'Text', text: 'reaberto ✗' }))?.props.color).toBe('#FCA5A5')
    expect(await conta(/^aberto · aguardando leitura$/)).toBe(2)
    // Um cartão azul por relatório, com o passo atual realçado: leitura pendente, reaberta ou fechado.
    const caixas = async (prop: 'borderColor' | 'backgroundColor', valor: string) =>
      (await ui.findAll({ type: 'Box' })).filter(b => b.props[prop] === valor).length
    expect(await caixas('borderColor', '#3B82F6')).toBe(6)
    expect(await caixas('backgroundColor', '#C2410C')).toBe(2)
    expect(await conta(/^✗ Leitura$/)).toBe(1)
    expect(await conta(/^✓ Fechado$/)).toBe(3)
    expect(await conta(/^2 em aberto$/)).toBe(1)
    expect(await conta(/^1 reaberto$/)).toBe(1)
    // Fechado não é visto.
    expect(await conta(/^6 não vistos$/)).toBe(1)
    expect(await conta(/^visto$/)).toBe(0)
    expect(estado.toasts).toEqual([])
    expect(await ha('v99.md')).toBe(false)
    expect(estado.leituras.some(p => p.includes('v99'))).toBe(false)

    await ui.press({ key: `${PASTA}|v1.md` })
    expect(await conta(/^Leitura do Claude Desktop$/)).toBe(1)
    expect(await conta(/^Relatório da execução · v1$/)).toBe(1)
    expect(await caixas('borderColor', '#F97316')).toBe(1)
    expect(await caixas('borderColor', '#3B82F6')).toBe(1)
    expect(await conta(/Ciclo: execução gravada às 11:59 · leitura às 12:40 · FECHADO$/)).toBe(1)
    expect(await conta(/<b>oi<\/b> api_key=\[removido\]/)).toBe(1)
    await ui.press({ key: 'copiar-leitura' })
    expect(estado.copiado).toMatch(/^Situação: conferido\n[^]*api_key=\[removido\]/)
    await ui.press({ key: 'copiar' })
    expect(estado.copiado).toBe('relatório 1')
    await ui.press({ key: 'voltar' })
    await ui.press({ key: `${PASTA}|v4.md` })
    expect(await conta(/texto estranho/)).toBe(1)
    await ui.press({ key: 'voltar' })
    await ui.press({ key: `${PASTA}|v5.md` })
    expect(await conta(/aguardando leitura · ABERTO$/)).toBe(1)
    expect(await ui.find({ key: 'copiar-leitura' })).toBeUndefined()
    await ui.press({ key: 'voltar' })

    await ui.press({ key: 'so-abertos' })
    expect(gravado.soAbertos).toBe(true)
    expect(await Promise.all(['v1.md', 'v2.md', 'v3.md', 'v4.md', 'v5.md', 'v6.md'].map(ha))).toEqual([false, false, true, false, true, true])
    expect(await conta(/^2 em aberto$/)).toBe(1)
    // "Marcar" só alcança o que está na tela; o contador de novos vale para o período.
    expect(await conta(/^3 não vistos$/)).toBe(1)
    await ui.press({ key: 'marcar-tudo' })
    expect(Object.keys(gravado.vistos as object).some(k => k.endsWith('|v2.md'))).toBe(false)
    await ui.press({ key: 'restaurar' })
    expect(gravado.soAbertos).toBe(false)
    expect(await ha('v2.md')).toBe(true)
    expect(await ui.find({ key: 'restaurar' })).toBeUndefined()
    await ui.unmount()
  })

test('leitura criada, alterada e reaberta depois: selo, contador e aviso', async ($, on) => {
  const { estado, relogio } = mundo(on, seis())
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const tem = async (text: string) => !!(await ui.find({ type: 'Text', text }))
  expect(await tem('6 em aberto')).toBe(true) // a pasta leituras ainda não existe
  estado.lidas = new Map([['v1.leitura.md', leitura('conferido', 'a', 1)]])
  await relogio.advance(10_000)
  // Leitura instantânea: "lendo…" fica 5 s antes de fechar.
  expect(await tem('aberto · Claude Desktop lendo…')).toBe(true)
  expect(await tem('fechado ✔')).toBe(false)
  await relogio.advance(4_900)
  expect(await tem('aberto · Claude Desktop lendo…')).toBe(true)
  await relogio.advance(200)
  expect(await tem('5 em aberto')).toBe(true)
  expect(await tem('fechado ✔')).toBe(true)
  expect(estado.toasts).toEqual(['Loja: v1 fechado ✔'])
  await relogio.advance(30_000)
  expect(estado.toasts.length).toBe(1)

  await ui.press({ key: `${PASTA}|v1.md` })
  estado.lidas.set('v1.leitura.md', leitura('conferido', 'texto trocado', 2))
  await relogio.advance(10_000)
  expect(estado.toasts.at(-1)).toBe('Loja: leitura do v1 atualizada')
  expect(await ui.find({ type: 'Text', text: /texto trocado/ })).toBeDefined()
  await ui.press({ key: 'voltar' })

  estado.lidas.set('v1.leitura.md', leitura('não conferido', 'c', 3))
  await relogio.advance(10_000)
  expect(estado.toasts.at(-1)).toBe('Loja: v1 reaberto ✗')
  expect(await tem('1 reaberto')).toBe(true)

  // Pausado não lê; avisos desligados não avisam.
  await ui.press({ key: 'avisar' })
  await ui.press({ key: 'pausar' })
  estado.lidas.set('v2.leitura.md', leitura('conferido', 'd', 4))
  await relogio.advance(30_000)
  expect(await tem('5 em aberto')).toBe(true)
  await ui.press({ key: 'pausar' })
  await relogio.advance(15_000)
  expect(await tem('4 em aberto')).toBe(true)
  expect(estado.toasts.length).toBe(3)
  await ui.unmount()
})

test('chave das leituras: desligada some tudo e não lê; restaurar volta sem avisos falsos', async ($, on) => {
  const gravado: Record<string, unknown> = { mostrarLeitura: false, soAbertos: true }
  const { estado, relogio } = mundo(on, seis(), undefined, undefined, gravado)
  estado.lidas = new Map([['v1.leitura.md', leitura('conferido')], ['v2.leitura.md', leitura('não conferido')]])
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const conta = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).length
  const nada = async () => expect(await conta(/aberto|fechado|Ciclo:|^Leitura do Claude/)).toBe(0)
  await nada()
  expect(await ui.find({ key: `${PASTA}|v1.md` })).toBeDefined() // o filtro não vale com a chave desligada
  await ui.press({ key: `${PASTA}|v1.md` })
  await nada()
  await ui.press({ key: 'voltar' })
  expect(estado.leituras.some(p => p.startsWith(LEITURAS))).toBe(false)
  await ui.press({ key: 'restaurar' })
  expect([gravado.mostrarLeitura, gravado.soAbertos]).toEqual([true, false])
  expect(await conta(/^fechado ✔$/)).toBe(1)
  await relogio.advance(20_000)
  expect(estado.toasts).toEqual([])
  await ui.unmount()
})

test('leituras: link, "..", .txt, arquivo grande e pasta desviada não vazam nem quebram', async ($, on) => {
  const { estado, relogio } = mundo(on, new Map([...seis(), ['v7...md', { texto: 'x', mtimeMs: HOJE }]]))
  estado.lidas = new Map([
    ['v1.leitura.md', { ...leitura('conferido', 'VAZOU'), link: true }],
    ['v2.leitura.md', { ...leitura('conferido', 'VAZOU'), real: 'C:\\Projetos\\Loja\\.env' }],
    ['v3.txt', leitura('conferido', 'VAZOU')],
    ['v4.leitura.md', leitura('conferido', 'x'.repeat(70_000) + 'VAZOU')],
    ['v7...leitura.md', leitura('conferido', 'VAZOU')],
    ['..\\..\\v5.leitura.md', leitura('conferido', 'VAZOU')],
  ])
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const conta = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).length
  expect(await conta(/^fechado/)).toBe(1)
  expect(estado.leituras.filter(p => p.startsWith(LEITURAS))).toEqual([`${LEITURAS}\\v4.leitura.md`])
  for (const n of ['v1.md', 'v2.md', 'v3.md', 'v7...md', 'v4.md']) {
    await ui.press({ key: `${PASTA}|${n}` })
    expect(await conta(/VAZOU/)).toBe(0)
    if (n === 'v4.md') expect(await conta(/Leitura grande/)).toBe(1)
    await ui.press({ key: 'voltar' })
  }
  estado.leiturasFora = true
  await relogio.advance(15_000)
  expect(await conta(/^Leituras: pasta de leituras recusada/)).toBe(1)
  expect(await ui.find({ key: `${PASTA}|v1.md` })).toBeDefined()
  await ui.unmount()
})

// ---- v173: card de permissão e modo automático ----

const AGORA = Date.UTC(2026, 11, 22, 20, 0)
const rotuloDe = (v: string) => `🟣 OPUS 5 — ${v} — 22/12/2026 16:58 — Projeto: Loja (teste)`
const pedido = (v: string, meio = 'FAZER password=segredo123 algo', mtimeMs = AGORA - 60_000): Arquivo =>
  ({ texto: `${rotuloDe(v)}\n\n${meio}\n\n${rotuloDe(v)}\n`, mtimeMs })
const montar = async ($: any, on: On, nomes: Record<string, Arquivo>, { gravado = {} as Record<string, unknown>, surface = 'desktop' as 'desktop' | 'vscode', arquivos = seis() } = {}) => {
  const { estado, relogio } = mundo(on, arquivos, undefined, AGORA, gravado)
  estado.prompts = new Map(Object.entries(nomes))
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface })
  // O modo de execução é um selo desenhado: conta pelo texto alternativo.
  const conta = async (text: RegExp): Promise<number> =>
    (await ui.findAll({ type: 'Text', text })).length +
    (await ui.findAll({ type: 'Svg' })).filter((i: any) => /^(MODO |AUTOMÁTICO PAUSADO)/.test(i.props.alt) && text.test(i.props.alt)).length
  const tem = async (key: string) => !!(await ui.find({ key }))
  const registro = (v: string) => { const r = estado.registros.get(`${v}.json`); return r && JSON.parse(r.texto) }
  const historico = () => JSON.parse(estado.registros.get('historico.json')?.texto ?? '[]').map((h: any) => `${h.versao} ${h.modo} ${h.resultado}`)
  const executar = async () => { await ui.press({ key: 'executar' }); await ui.press({ key: 'confirmar' }) }
  const ligarAuto = async () => { await ui.press({ key: 'ligar-automatico' }); await ui.press({ key: 'confirmar-automatico' }) }
  // Nenhum teste pode gravar fora de prompts\.estado nem copiar sem clique.
  const fim = async (copiado = '') => {
    expect(estado.gravados.every(p => /^C:\\Projetos\\Loja\\relatorios_execucoes\\prompts\\\.estado\\(v[a-z0-9_]+|historico)\.json$/.test(p))).toBe(true)
    expect(estado.copiado).toBe(copiado)
    await ui.unmount()
  }
  return { estado, relogio, gravado, ui, conta, tem, registro, historico, executar, ligarAuto, fim }
}

for (const surface of ['desktop', 'vscode'] as const)
  test(`v173 manual: card, confirmação, envio e registro: ${surface}`, async ($, on) => {
    const m = await montar($, on, { 'v9.md': pedido('v9') }, { surface })
    expect(await m.conta(/^⏳ gerado · aguardando permissão$/)).toBe(2) // card e lista
    expect(await m.conta(/arquivo existe ✓/)).toBe(2)
    expect(await m.conta(/há 1 min · .* KB · hash [0-9a-f]{8}$/)).toBe(2)
    expect(await m.conta(/segredo123|FAZER/)).toBe(0)
    // Tempo, abrir e o primeiro clique não executam.
    await m.relogio.advance(60_000)
    await m.ui.press({ key: 'executar' })
    expect(await m.conta(/^Confirmar execução da v9\?$/)).toBe(1)
    await m.ui.press({ key: 'nao-confirmar' })
    expect(m.estado.enviados).toEqual([])
    expect(m.registro('v9').estado).toBe('gerado')

    await m.executar()
    expect(m.estado.enviados.length).toBe(1)
    const { text, consent } = m.estado.enviados[0]!
    expect(text).toMatch(/^Execute o prompt do arquivo C:\\Projetos\\Loja\\relatorios_execucoes\\prompts\\v9\.md\. SHA-256 esperado do arquivo: [0-9a-f]{64}\. Confira/)
    expect(text).not.toMatch(/FAZER|segredo/)
    if (consent !== undefined) expect(consent).toMatch(/v9/)
    expect(m.registro('v9').estado).toBe('executando')
    expect(m.registro('v9').hash.length).toBe(8)
    expect(Object.keys(m.registro('v9')).sort()).toEqual(['estado', 'hash', 'hora'])
    expect(m.historico()).toEqual(['v9 manual enviado ao chat'])
    expect(await m.tem('executar')).toBe(false)
    expect(await m.conta(/^▶ executando · aguardando relatório$/)).toBe(1)

    // O relatório no INDEX fecha a execução.
    m.estado.arquivos!.set('INDEX.md', { texto: '- **v9** · 22/12/2026 17:05 · sem commit · [v9.md](v9.md) · testes ok', mtimeMs: AGORA })
    await m.relogio.advance(5_000)
    expect(await m.conta(/^▶ executando/)).toBe(0)
    await m.ui.press({ key: 'anteriores' })
    expect(await m.conta(/^✓ executado$/)).toBe(1)
    await m.fim()
  })

test('v173: Depois, Descartar e fila por versão', async ($, on) => {
  const m = await montar($, on, { 'v10.md': pedido('v10'), 'v9.md': pedido('v9'), 'v9_adendo1.md': pedido('v9 adendo 1') })
  const daVez = async () => (await m.ui.findAll({ type: 'Text', text: /^v(9|10)( adendo 1)?$/ }))[0]?.text
  expect(await daVez()).toBe('v9')
  expect(await m.conta(/^1 de 3$/)).toBe(1)
  await m.ui.press({ key: 'depois' })
  expect(await daVez()).toBe('v9 adendo 1')
  expect(m.registro('v9')?.estado ?? 'gerado').toBe('gerado')
  await m.ui.press({ key: 'descartar' })
  expect(m.registro('v9_adendo1').estado).toBe('descartado')
  expect(await daVez()).toBe('v10')
  await m.relogio.advance(15_000)
  expect(await daVez()).toBe('v10')
  // Um prompt novo traz de volta o que ficou para depois, com um aviso só.
  m.estado.toasts.length = 0
  m.estado.prompts!.set('v11.md', pedido('v11'))
  await m.relogio.advance(10_000)
  expect(m.estado.toasts).toEqual(['Loja: v11 aguardando sua decisão'])
  expect(await daVez()).toBe('v9')
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('v173: alterado depois de aprovado bloqueia; sumiu fica registrado', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9'), 'v10.md': pedido('v10') })
  await m.relogio.advance(10_000)
  await m.executar()
  m.estado.prompts!.set('v9.md', pedido('v9', 'OUTRO', AGORA))
  await m.relogio.advance(10_000)
  expect(await m.conta(/^! alterado$/)).toBe(2)
  expect(await m.conta(/Precisa de nova aprovação/)).toBe(1)
  expect(m.estado.enviados.length).toBe(1)
  // Trocado entre a tela e o clique: recusa sem enviar.
  await m.ui.press({ key: 'executar' })
  m.estado.prompts!.set('v9.md', pedido('v9', 'TERCEIRO', AGORA + 1))
  await m.ui.press({ key: 'confirmar' })
  expect(m.estado.enviados.length).toBe(1)
  expect(m.estado.toasts.some(t => /mudou: confira de novo/.test(t))).toBe(true)
  await m.executar()
  expect(m.estado.enviados.length).toBe(2)

  m.estado.prompts!.delete('v10.md')
  await m.relogio.advance(5_000)
  expect(await m.conta(/^✗ sumiu$/)).toBe(2)
  expect(await m.conta(/^sumiu ✗$/)).toBe(2)
  expect(await m.tem('executar')).toBe(false)
  await m.ui.press({ key: 'descartar' })
  expect(m.registro('v10').estado).toBe('descartado')
  expect(await m.conta(/^✗ sumiu$/)).toBe(0)
  await m.fim()
})

const naoServe = (nome: string, arquivo: Arquivo, motivo: RegExp) =>
  test(`v173 inválido: ${nome}`, async ($, on) => {
    const m = await montar($, on, { 'v9.md': arquivo })
    await m.ligarAuto()
    await m.relogio.advance(30_000)
    expect(await m.conta(/^! inválido$/)).toBe(2)
    expect(await m.conta(motivo)).toBe(1)
    expect(await m.tem('executar')).toBe(false)
    expect(m.estado.enviados).toEqual([])
    await m.fim()
  })
naoServe('etiquetas diferentes', { texto: `${rotuloDe('v9')}\nx\n${rotuloDe('v10')}\n`, mtimeMs: AGORA }, /etiquetas de início e fim diferentes/)
naoServe('uma etiqueta só', { texto: `${rotuloDe('v9')}\n`, mtimeMs: AGORA }, /etiquetas de início e fim diferentes/)
naoServe('sem etiqueta', { texto: 'oi\noi\n', mtimeMs: AGORA }, /fora do formato/)
naoServe('versão de outro arquivo', pedido('v8', 'x', AGORA), /não é a do nome/)
naoServe('vazio', { texto: '', mtimeMs: AGORA }, /arquivo vazio/)
naoServe('maior que 64 KB', pedido('v9', 'x'.repeat(65_536), AGORA), /maior que 64 KB/)
naoServe('desviado para fora', { ...pedido('v9'), real: 'C:\\Projetos\\Loja\\.env' }, /aponta para fora/)

test('v173: link, nome estranho, pasta com "_" e a pasta prompts ficam de fora', async ($, on) => {
  const m = await montar($, on, { 'v9.md': { ...pedido('v9'), link: true }, 'v9;rm.md': pedido('v9'), 'notas.md': pedido('v9'), 'v9.leitura.md': pedido('v9') })
  await m.relogio.advance(10_000)
  expect(await m.conta(/^⏳/)).toBe(0)
  expect(await m.tem(`${PASTA}|prompts`)).toBe(false)
  m.estado.promptsLink = true
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Prompts: pasta de prompts recusada/)).toBe(1)
  expect(m.estado.gravados).toEqual([])
  await m.fim()
})
separados('C:\\Projetos\\_backup', undefined)

test('v173: chaves desligadas não mostram card, não avisam e voltam ao padrão', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9') })
  await m.ui.press({ key: 'avisos-cards' })
  m.estado.prompts!.set('v10.md', pedido('v10'))
  await m.relogio.advance(10_000)
  expect(m.estado.toasts).toEqual([])
  await m.ui.press({ key: 'restaurar-avisos-cards' })
  expect(m.gravado.avisosCards).toBe(true)
  await m.ui.press({ key: 'pedir-permissao' })
  expect(m.gravado.pedirPermissao).toBe(false)
  expect(await m.tem('executar')).toBe(false)
  expect(await m.tem('ligar-automatico')).toBe(false)
  expect(await m.conta(/^⏳ gerado/)).toBe(2) // só a lista: v9 e v10
  await m.ui.press({ key: 'restaurar-pedir-permissao' })
  expect(await m.tem('executar')).toBe(true)
  await m.fim()
})

test('v173: envio recusado deixa aprovado, copia só no clique e tira o automático', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9'), 'v10.md': pedido('v10') })
  m.estado.recusa = 'sem sessão'
  await m.executar()
  expect(m.registro('v9').estado).toBe('aprovado')
  expect(m.estado.copiado).toBe('')
  expect(await m.conta(/^Automático INDISPONÍVEL$/)).toBe(1)
  expect(await m.conta(/não consegue entregar o prompt à sessão \(sem sessão\)/)).toBe(1)
  expect(await m.tem('ligar-automatico')).toBe(false)
  await m.ui.press({ key: 'copiar-comando|v9.md' })
  expect(m.estado.copiado).toMatch(/^Execute o prompt do arquivo .*v9\.md\. SHA-256 esperado do arquivo: [0-9a-f]{64}/)
  m.estado.recusa = ''
  await m.executar()
  expect(m.registro('v10').estado).toBe('executando')
  expect(await m.tem('ligar-automatico')).toBe(true)
  await m.fim(m.estado.copiado)
})

test('v173: outra sessão decidiu antes: não envia de novo', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9') })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'executar' })
  m.estado.registros.set('v9.json', { texto: JSON.stringify({ ...m.registro('v9'), estado: 'executando' }), versao: 999 })
  await m.ui.press({ key: 'confirmar' })
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('adendo 1: padrão manual, confirmação para ligar, persistência e restaurar', async ($, on) => {
  const m = await montar($, on, {})
  expect(await m.conta(/^MODO MANUAL$/)).toBe(1)
  await m.ui.press({ key: 'ligar-automatico' })
  expect(await m.conta(/^Ligar o modo automático\?$/)).toBe(1)
  expect(m.gravado.automatico).toBeUndefined()
  await m.ui.press({ key: 'desistir-automatico' })
  expect(await m.conta(/^MODO MANUAL$/)).toBe(1)
  await m.ligarAuto()
  expect(m.gravado.automatico).toEqual({ [PASTA]: { sessao: 'propria', pausado: false } })
  expect(await m.conta(/^MODO AUTOMÁTICO$/)).toBe(1)
  await m.relogio.advance(10_000)
  expect(await m.conta(/^MODO AUTOMÁTICO$/)).toBe(1)
  await m.ui.press({ key: 'modo-manual' })
  expect(m.gravado.automatico).toEqual({})
  expect(await m.conta(/^MODO MANUAL$/)).toBe(1)
  await m.fim()
})

test('adendo 1: conta 10 s, envia um por vez e só o próximo depois do relatório', async ($, on) => {
  const m = await montar($, on, {})
  await m.ligarAuto()
  m.estado.prompts!.set('v10.md', pedido('v10', 'x', AGORA))
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Executando em/)).toBe(0) // primeira leitura: ainda não sabe se terminou de gravar
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Executando em 10 s$/)).toBe(1)
  await m.relogio.advance(4_000)
  expect(await m.conta(/^Executando em 6 s$/)).toBe(1)
  expect(m.estado.enviados).toEqual([])
  await m.relogio.advance(6_000)
  expect(m.estado.enviados.length).toBe(1)
  expect(m.estado.enviados[0]!.text).toMatch(/v9\.md/)
  expect(m.estado.enviados[0]!.consent).toBeUndefined()
  expect(m.registro('v9').estado).toBe('executando automaticamente')
  expect(m.historico()).toEqual(['v9 automático enviado ao chat'])
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(1)
  expect(await m.conta(/outro prompt em execução/)).toBe(1)
  m.estado.arquivos!.set('INDEX.md', { texto: '- **v9** · 22/12/2026 17:05 · sem commit · [v9.md](v9.md) · testes ok', mtimeMs: AGORA })
  await m.relogio.advance(20_000)
  expect(m.estado.enviados.length).toBe(2)
  expect(m.estado.enviados[1]!.text).toMatch(/v10\.md/)
  await m.fim()
})

const travado = (nome: string, preparar: (m: Awaited<ReturnType<typeof montar>>) => void, motivo: RegExp) =>
  test(`adendo 1 trava: ${nome}`, async ($, on) => {
    const m = await montar($, on, {})
    await m.ligarAuto()
    preparar(m)
    await m.relogio.advance(40_000)
    expect(m.estado.enviados).toEqual([])
    expect(await m.conta(motivo)).toBeGreaterThan(0)
    await m.fim()
  })
const gravadoEm = (estado: string, hash = '00000000') => ({ texto: JSON.stringify({ estado, hora: 'x', hash }), versao: 500 })
travado('arquivo com mais de 10 minutos', m => m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA - 601_000)), /mais de 10 minutos/)
travado('mais de 24 h vira antigo', m => m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA - 86_400_001)), /^⌛ antigo/)
travado('mudou depois de descoberto', m => {
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
  m.estado.registros.set('v9.json', gravadoEm('gerado'))
}, /mudou depois de descoberto/)
travado('alterado depois de aprovado', m => {
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
  m.estado.registros.set('v9.json', gravadoEm('executando'))
}, /^! alterado$/)
travado('registro ilegível', m => {
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
  m.estado.registros.set('v9.json', { texto: '{', versao: 500 })
}, /registro em \.estado ilegível/)
travado('já executado', m => {
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
  m.estado.arquivos!.set('INDEX.md', { texto: '- **v9** · 22/12/2026 17:05 · sem commit · [v9.md](v9.md) · testes ok', mtimeMs: AGORA })
}, /^MODO AUTOMÁTICO$/)
travado('ligado em outro chat', m => {
  m.estado.sessao = 'outra'
  m.estado.prompts!.set('v9.md', pedido('v9', 'x', AGORA))
}, /ligado em outro chat/)

test('adendo 1 trava: hash instável espera o arquivo parar de mudar', async ($, on) => {
  const m = await montar($, on, {})
  await m.ligarAuto()
  for (let n = 0; n < 5; n++) {
    m.estado.prompts!.set('v9.md', pedido('v9', `parte ${n}`, AGORA + n))
    await m.relogio.advance(5_000)
    expect(await m.conta(/^Executando em/)).toBe(0)
  }
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Executando em/)).toBe(1)
  // Mudou durante a contagem: não executa.
  m.estado.prompts!.set('v9.md', pedido('v9', 'trocado', AGORA + 99))
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('adendo 1: Cancelar volta ao manual; Pausar para na hora e Retomar continua', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9', 'x', AGORA) })
  await m.relogio.advance(5_000)
  await m.ligarAuto()
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Executando em/)).toBe(1)
  await m.ui.press({ key: 'cancelar-contagem' })
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  expect(m.registro('v9').manual).toBe(true)
  expect(await m.tem('executar')).toBe(true)
  expect(m.historico()).toEqual(['v9 automático cancelado'])

  m.estado.prompts!.set('v10.md', pedido('v10', 'x', AGORA + 45_000))
  await m.relogio.advance(12_000)
  expect(await m.conta(/^Executando em/)).toBe(1)
  await m.ui.press({ key: 'pausar-automatico' })
  expect(await m.conta(/^Automático pausado$/)).toBe(1)
  expect(await m.conta(/^AUTOMÁTICO PAUSADO$/)).toBe(1)
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  await m.ui.press({ key: 'pausar-automatico' })
  await m.relogio.advance(20_000)
  expect(m.estado.enviados.length).toBe(1)
  expect(m.estado.enviados[0]!.text).toMatch(/v10\.md/)
  await m.fim()
})

test('adendo 1: envio falhou no automático: devolve ao card e fica indisponível', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9', 'x', AGORA) })
  m.estado.recusa = 'sem sessão'
  await m.ligarAuto()
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(1)
  expect(m.registro('v9')).toMatchObject({ estado: 'gerado', manual: true })
  expect(await m.conta(/^Automático indisponível: o mod não consegue/)).toBe(1)
  expect(await m.tem('executar')).toBe(true)
  await m.fim()
})

for (const compacto of [false, true])
  test(`contraste: todo texto tem cor legível no fundo escuro: ${compacto ? 'compacto' : 'desenho anterior'}`, async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9'), 'v10.md': { texto: '', mtimeMs: AGORA } }, { gravado: { compacto } })
  const luz = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const razao = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05) }
  for (const texto of await m.ui.findAll({ type: 'Text' })) expect(razao(texto.props.color, '#131C2E')).toBeGreaterThan(4.5)
  const faixas = (await m.ui.findAll({ type: 'Box' })).map((b: any) => b.props.backgroundColor).filter((c: string) => c && !['#0B1220', '#131C2E', '#0F2347', '#2A1220', 'inverseText'].includes(c))
  for (const faixa of faixas) expect(razao('#FFFFFF', faixa)).toBeGreaterThan(4.5)
  await m.fim()
})

// ---- v173 adendo 2: ícones de processamento e de leitura ----

const sessaoVs = (status: string, desde = AGORA, entrypoint = 'claude-vscode') =>
  ({ sessionId: entrypoint, entrypoint, status, kind: 'interactive', cwd: 'C:\\Projetos\\Loja', name: 'Tarefa', statusUpdatedAt: desde })
// Ícones na tela por desenho: vivos trazem <animate>.
const icones = async (ui: any, alt: RegExp) => {
  const todos = (await ui.findAll({ type: 'Svg' })).filter((i: any) => alt.test(i.props.alt))
  return { total: todos.length, vivos: todos.filter((i: any) => i.props.source.includes('<animate')).length }
}

for (const surface of ['desktop', 'vscode'] as const)
  test(`adendo 2: VS Code trabalhando mostra o cubo, terminar mostra concluído: ${surface}`, async ($, on) => {
    const m = await montar($, on, {}, { surface })
    expect(await icones(m.ui, /Cubo/)).toEqual({ total: 0, vivos: 0 })
    m.estado.sessoes = { '1.json': sessaoVs('busy', AGORA - 130_000) }
    await m.relogio.advance(5_000)
    expect(await icones(m.ui, /Cubo/)).toEqual({ total: 1, vivos: 1 })
    expect(await m.conta(/^VS Code processando… · 2 min$/)).toBe(1)
    m.estado.sessoes = { '1.json': sessaoVs('idle', AGORA + 6_000) }
    await m.relogio.advance(5_000)
    expect(await icones(m.ui, /Cubo/)).toEqual({ total: 0, vivos: 0 })
    expect(await m.conta(/concluído ✓$/)).toBe(1)
    await m.relogio.advance(30_000)
    expect(await m.conta(/concluído ✓$/)).toBe(0)
    await m.fim()
  })

test('adendo 2: parada, esperando ou outro programa trabalhando não mostram o cubo', async ($, on) => {
  const m = await montar($, on, {})
  m.estado.sessoes = { '1.json': sessaoVs('idle'), '2.json': { ...sessaoVs('waiting'), sessionId: 'b' }, '3.json': sessaoVs('busy', AGORA, 'claude-desktop') }
  await m.relogio.advance(5_000)
  expect(await icones(m.ui, /Cubo/)).toEqual({ total: 0, vivos: 0 })
  expect(await m.conta(/processando|concluído/)).toBe(0)
  await m.fim()
})

test('adendo 2: prompt em execução mostra quem processa; sem ninguém trabalhando, fica parado', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9') })
  await m.executar()
  expect(await icones(m.ui, /Cubo/)).toEqual({ total: 1, vivos: 0 })
  expect(await m.conta(/^aguardando relatório · menos de 1 min$/)).toBe(1)
  m.estado.sessoes = { '1.json': sessaoVs('busy') }
  await m.relogio.advance(5_000)
  expect(await icones(m.ui, /Cubo/)).toEqual({ total: 2, vivos: 2 })
  expect(await m.conta(/^VS Code processando…/)).toBe(2)
  m.estado.sessoes = { '1.json': sessaoVs('busy', AGORA, 'claude-desktop') }
  await m.relogio.advance(5_000)
  expect(await m.conta(/^VS Code processando…/)).toBe(0)
  expect(await m.conta(/^Claude Desktop processando…/)).toBe(1)
  await m.fim()
})

test('adendo 2: chave do VS Code desliga ícone e texto, grava e restaura; os relatórios ficam', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9') })
  await m.executar()
  m.estado.sessoes = { '1.json': sessaoVs('busy') }
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'mostrar-vscode' })
  expect(m.gravado.mostrarVscode).toBe(false)
  await m.relogio.advance(10_000)
  expect(await icones(m.ui, /Cubo/)).toEqual({ total: 0, vivos: 0 })
  expect(await m.conta(/processando…/)).toBe(0)
  expect(await m.tem(`${PASTA}|v1.md`)).toBe(true)
  await m.ui.press({ key: 'restaurar-mostrar-vscode' })
  expect(m.gravado.mostrarVscode).toBe(true)
  expect((await icones(m.ui, /Cubo/)).vivos).toBe(2)
  await m.fim()
})

const emAndamento = (dados: unknown, mtimeMs: number) => ({ texto: JSON.stringify(dados), versao: 700, mtimeMs })
test('adendo 2: leitura: sem sinal, sinal novo, antigo, ilegível e gravada', async ($, on) => {
  const m = await montar($, on, {})
  // Sem o arquivo: todos os abertos têm o livro, e só o mais recente anima.
  expect(await icones(m.ui, /Livro/)).toEqual({ total: 6, vivos: 1 })
  expect(await m.conta(/^aberto · aguardando leitura$/)).toBe(6)

  m.estado.registros.set('leitura_em_andamento.json', emAndamento({ 'versão': 'v3', 'hora de início': '22/12/2026 16:56' }, AGORA))
  m.estado.prompts!.set('v99.md', pedido('v99')) // a pasta .estado só existe com a pasta prompts
  await m.relogio.advance(5_000)
  expect(await m.conta(/^aberto · Claude Desktop lendo… · 4 min$/)).toBe(1)
  expect(await icones(m.ui, /Livro/)).toEqual({ total: 6, vivos: 1 })
  await m.ui.press({ key: `${PASTA}|v3.md` })
  expect(await m.conta(/^Claude Desktop lendo…/)).toBe(1)
  expect(await icones(m.ui, /Livro/)).toEqual({ total: 1, vivos: 1 })
  await m.ui.press({ key: 'voltar' })

  // Mais de 15 minutos: pendente e parado.
  m.estado.registros.set('leitura_em_andamento.json', emAndamento({ versao: 'v3', inicio: 'x' }, AGORA - 901_000))
  await m.relogio.advance(5_000)
  expect(await m.conta(/^aberto · leitura pendente$/)).toBe(1)
  expect(await m.conta(/lendo…/)).toBe(0)
  expect(await icones(m.ui, /Livro/)).toEqual({ total: 6, vivos: 0 })

  m.estado.registros.set('leitura_em_andamento.json', { texto: '{', versao: 701 })
  await m.relogio.advance(5_000)
  expect(await m.conta(/^aberto · aguardando leitura$/)).toBe(6)

  // Gravada: aviso breve, selo de fechado e o livro para.
  m.estado.registros.delete('leitura_em_andamento.json')
  m.estado.lidas = new Map([['v3.leitura.md', leitura('conferido', 'ok', AGORA + 20_000)]])
  await m.relogio.advance(15_000)
  expect(await m.conta(/^leitura gravada ✓$/)).toBe(1)
  expect(await m.conta(/^fechado ✔$/)).toBe(1)
  await m.relogio.advance(70_000)
  expect(await m.conta(/^leitura gravada ✓$/)).toBe(0)
  expect(await icones(m.ui, /Livro/)).toEqual({ total: 5, vivos: 1 })
  expect(m.estado.gravados.some(p => /leitura_em_andamento/.test(p))).toBe(false)
  await m.fim()
})

test('adendo 2: animações desligadas e "reduzir movimento" param os ícones sem escondê-los', async ($, on) => {
  const { estado, relogio } = mundo(on, seis(), undefined, AGORA)
  estado.sessoes = { '1.json': sessaoVs('busy') }
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const vivos = async () => (await icones(ui, /Cubo|Livro/)).vivos
  const total = (await icones(ui, /Cubo|Livro/)).total
  expect(await vivos()).toBe(2)
  await ui.press({ key: 'animacoes' })
  expect(await icones(ui, /Cubo|Livro/)).toEqual({ total, vivos: 0 })
  await ui.press({ key: 'restaurar-animacoes' })
  expect(await vivos()).toBe(2)
  await ui.setMotionReduced(true)
  await relogio.advance(5_000)
  expect(await icones(ui, /Cubo|Livro/)).toEqual({ total, vivos: 0 })
  await ui.setMotionReduced(false)
  await relogio.advance(5_000)
  expect(await vivos()).toBe(2)
  // O desenho traz a própria regra, para o VS Code, e nada que rode ou busque algo.
  for (const { props } of await ui.findAll({ type: 'Svg' })) {
    const source = String(props.source)
    expect(source.includes('<animate')).toBe(source.includes('prefers-reduced-motion: reduce'))
    expect(source.replace('http://www.w3.org/2000/svg', '').replace(/url\(#[abg]\)/g, '')).not.toMatch(/https?:|script|href|url\(|@import|\son\w+=/)
  }
  await ui.unmount()
})

test('botões comuns têm cor própria no Claude Desktop, em todas as telas', async ($, on) => {
  const m = await montar($, on, { 'v9.md': pedido('v9') })
  const semCor = async () =>
    (await m.ui.findAll({ type: 'Button' })).filter((b: any) => b.props.variant !== 'primary' && !b.props.plain).map((b: any) => b.key ?? b.props.key ?? b.props.label)
  expect(await semCor()).toEqual([])
  await m.ui.press({ key: `${PASTA}|v3.md` })
  expect(await semCor()).toEqual([])
  expect(await m.tem('voltar')).toBe(true)
  await m.ui.press({ key: 'voltar' })
  expect(await m.tem(`${PASTA}|v3.md`)).toBe(true)
  await m.fim()
})

// ---- Pesquisa, filtro por data e layout compacto ----

const DIA_MS = 86_400_000
const variados = () => new Map<string, Arquivo>([
  ['v173.md', { texto: 'a', mtimeMs: HOJE }],
  ['v173_adendo2.md', { texto: 'b', mtimeMs: HOJE + 1_000 }],
  ['v17.md', { texto: 'c', mtimeMs: HOJE - 3 * DIA_MS }],
  ['v161_parte3.md', { texto: 'd', mtimeMs: HOJE - 10 * DIA_MS }],
  ['v90.md', { texto: 'e', mtimeMs: HOJE - 60 * DIA_MS }],
])
for (const surface of ['desktop', 'vscode', 'terminal'] as const)
  test(`pesquisa por versão e filtro por data: ${surface}`, async ($, on) => {
    const { estado } = mundo(on, variados(), undefined, AGORA)
    estado.prompts = new Map([['v173.md', pedido('v173')], ['v88.md', pedido('v88', 'x', AGORA - 60 * DIA_MS)]])
    await iniciar($)
    const ui: any = await $.ui.mount({ ...PANE, surface } as any)
    const lista = async () => {
      const nomes = []
      for (const n of variados().keys()) if (await ui.find({ key: `${PASTA}|${n}` })) nomes.push(n.slice(0, -3))
      return nomes
    }
    const conta = async (text: RegExp) => (await ui.findAll({ type: 'Text', text })).length
    const buscar = (text: string) => ui.input({ key: 'busca', text, kind: 'change' })
    expect(await lista()).toEqual(['v173', 'v173_adendo2'])

    // A pesquisa alcança as datas antigas e casa pelo começo de cada palavra.
    for (const [texto, achados] of [
      ['17', ['v173', 'v173_adendo2', 'v17']], ['V173', ['v173', 'v173_adendo2']], ['173 adendo 2', ['v173_adendo2']],
      ['161 PARTE', ['v161_parte3']], ['61', []], ['.*', ['v173', 'v173_adendo2', 'v17', 'v161_parte3', 'v90']],
    ] as const) {
      await buscar(texto)
      expect(await lista()).toEqual(achados)
    }
    await buscar('88')
    expect(await conta(/^1 encontrado$/)).toBe(1) // só o prompt
    await buscar('999')
    expect(await conta(/^nada encontrado$/)).toBe(1)
    await ui.press({ key: 'anteriores' })
    expect(await lista()).toEqual(['v173', 'v173_adendo2'])

    for (const [valor, achados] of [
      ['hoje', ['v173', 'v173_adendo2']], ['7', ['v173', 'v173_adendo2', 'v17']], ['30', ['v173', 'v173_adendo2', 'v17', 'v161_parte3']],
      ['todas', ['v173', 'v173_adendo2', 'v17', 'v161_parte3', 'v90']], ['19/12/2026', ['v17']],
    ] as const) {
      await ui.select({ key: 'periodo', value: valor })
      expect(await lista()).toEqual(achados)
    }
    // Data e pesquisa juntas.
    await buscar('173')
    expect(await lista()).toEqual([])
    await ui.press({ key: 'anteriores' })
    expect((await ui.find({ key: 'periodo' })).props.value).toBe('recentes')
    expect((await ui.find({ key: 'busca' })).props.value).toBe('')
    await ui.unmount()
  })

test('com "só em aberto" ligado, pesquisa e data também acham os fechados', async ($, on) => {
  const { estado } = mundo(on, seis(), undefined, AGORA, { soAbertos: true })
  estado.lidas = new Map([['v3.leitura.md', leitura('conferido')]])
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const tem = async () => !!(await ui.find({ key: `${PASTA}|v3.md` }))
  expect(await tem()).toBe(false)
  await ui.input({ key: 'busca', text: 'v3', kind: 'change' })
  expect(await tem()).toBe(true)
  await ui.press({ key: 'anteriores' })
  expect(await tem()).toBe(false)
  await ui.press({ key: 'anteriores' }) // Ver todos
  expect(await tem()).toBe(true)
  await ui.unmount()
})

test('controles começam fechados, abrem num clique e a escolha fica gravada', async ($, on) => {
  const gravado: Record<string, unknown> = { controles: false }
  const { relogio } = mundo(on, seis(), undefined, AGORA, gravado)
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ key: 'avisar' })).toBeUndefined()
  await ui.press({ key: 'controles' })
  expect(await ui.find({ key: 'avisar' })).toBeDefined()
  expect(gravado.controles).toBe(true)
  await relogio.advance(10_000)
  expect(await ui.find({ key: 'avisar' })).toBeDefined()
  // Pílulas e chaves: desenho sem nada que rode ou busque algo.
  for (const { props } of await ui.findAll({ type: 'Svg' }))
    expect(String(props.source).replace('http://www.w3.org/2000/svg', '').replace(/url\(#[abg]\)/g, '')).not.toMatch(/https?:|script|href|url\(|@import|\son\w+=/)
  await ui.unmount()
})

// ---- Leitura pedida a um chat ----

const sessaoApp = (status: string, desde: number) => ({ ...sessaoVs(status, desde, 'claude-desktop') })
test('leitura automática: desligada não pede; ligada pede uma por vez, uma vez só, e mostra "lendo" até gravar', async ($, on) => {
  const arquivos = new Map([...seis()].slice(0, 2))
  const gravado: Record<string, unknown> = {}
  const m = await montar($, on, { 'v1.md': pedido('v1') }, { gravado, arquivos })
  await m.relogio.advance(60_000)
  expect(m.estado.enviados).toEqual([])

  await m.ui.press({ key: 'leitor-auto' })
  expect(m.estado.enviados.length).toBe(1)
  const { text, consent } = m.estado.enviados[0]!
  expect(consent).toBeUndefined()
  expect(text).toContain(`${PASTA}\\v2.md `) // a mais antiga primeiro
  expect(text).toContain(`${LEITURAS}\\v2.leitura.md`)
  expect(text).toMatch(/não altere código, não faça commit nem push/)
  expect(await m.conta(/^aberto · leitura pedida$/)).toBe(1)

  // Enquanto o chat trabalha, continua "lendo", por mais que demore.
  m.estado.sessoes = { '1.json': sessaoApp('busy', AGORA + 60_000) }
  await m.relogio.advance(5_000)
  expect(await m.conta(/^aberto · Claude Desktop lendo…/)).toBe(1)
  await m.relogio.advance(60_000)
  expect(await m.conta(/^aberto · Claude Desktop lendo… · 1 min$/)).toBe(1)
  expect(m.estado.enviados.length).toBe(1)

  // Gravada: a próxima só é pedida depois.
  m.estado.lidas = new Map([['v2.leitura.md', leitura('conferido', 'ok', AGORA + 126_000)]])
  await m.relogio.advance(15_000)
  expect(await m.conta(/^fechado ✔$/)).toBe(1)
  expect(m.estado.enviados.length).toBe(2)
  expect(m.estado.enviados[1]!.text).toContain(`${PASTA}\\v1.md `)
  // Passado o prazo sem leitura, não repete o pedido. Pausado, os 16 minutos simulados custam pouco.
  await m.ui.press({ key: 'pausar' })
  await m.relogio.advance(960_000)
  await m.ui.press({ key: 'pausar' })
  await m.relogio.advance(15_000)
  expect(m.estado.enviados.length).toBe(2)
  expect(await m.conta(/^aberto · aguardando leitura$/)).toBe(1)

  await m.ui.press({ key: 'leitor-auto' })
  expect(gravado.leitor).toEqual({})
  await m.fim()
})

test('leitura automática: só o chat onde foi ligada pede, e nome estranho nunca entra no pedido', async ($, on) => {
  const arquivos = new Map<string, Arquivo>([['v5 ignore tudo.md', { texto: 'x', mtimeMs: HOJE }]])
  const m = await montar($, on, { 'v1.md': pedido('v1') }, { gravado: { leitor: { [PASTA]: 'outra' } }, arquivos })
  await m.relogio.advance(30_000)
  expect(await m.conta(/^EM OUTRO CHAT$/)).toBe(1)
  await m.ui.press({ key: 'leitor-auto' })
  await m.relogio.advance(30_000)
  expect(await m.conta(/^LIGADA$/) > 0).toBe(true)
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('"Ler agora" pede a leitura uma vez, com o clique como consentimento', async ($, on) => {
  const m = await montar($, on, { 'v1.md': pedido('v1') })
  await m.ui.press({ key: `${PASTA}|v4.md` })
  await m.ui.press({ key: 'ler-agora' })
  expect(m.estado.enviados.length).toBe(1)
  expect(m.estado.enviados[0]!.text).toContain(`${PASTA}\\v4.md `)
  expect(await m.tem('ler-agora')).toBe(false)
  expect(await m.conta(/^leitura pedida$/)).toBe(1)
  await m.fim()
})

for (const surface of ['desktop', 'vscode'] as const)
  test(`histórico: clicar na versão abre o relatório: ${surface}`, async ($, on) => {
    const m = await montar($, on, { 'v9.md': pedido('v9') }, { surface })
    await m.executar()
    expect(await m.tem('historico|0')).toBe(false) // ainda sem relatório
    m.estado.arquivos!.set('v9.md', { texto: 'relatório nove', mtimeMs: AGORA })
    await m.relogio.advance(15_000)
    // Ainda não aberto: olho fechado. Depois de aberto: olho aberto, na lista e no histórico.
    const olhos = async (alt: string) => (await m.ui.findAll({ type: 'Svg' })).filter((i: any) => i.props.alt === alt).length
    const [antes, abertosAntes] = [await olhos('Olho fechado'), await olhos('Olho aberto')]
    expect(await m.conta(/^não visto$/)).toBe(antes)
    await m.ui.press({ key: 'historico|0' })
    await m.ui.press({ key: 'voltar' })
    expect(await olhos('Olho aberto')).toBe(abertosAntes + 2)
    expect(await olhos('Olho fechado')).toBe(antes - 2)
    await m.ui.press({ key: 'historico|0' })
    expect(await m.conta(/^relatório nove$/)).toBe(1)
    await m.fim()
  })

for (const [surface, semManifesto] of [['desktop', false], ['vscode', false], ['terminal', false], ['desktop', true]] as const)
  test(`versão do mod no topo do painel: ${surface}${semManifesto ? ', manifesto ilegível' : ''}`, async ($, on) => {
    const { estado } = mundo(on, seis(), undefined, AGORA)
    estado.semManifesto = semManifesto
    await iniciar($)
    const ui: any = await $.ui.mount({ ...PANE, surface } as any)
    if (surface === 'terminal') expect(await ui.findAll({ type: 'Svg' })).toEqual([])
    if (surface === 'terminal') expect(await ui.find({ type: 'Text', text: /^YPanel - Mod · View Monitor · v1\.2\.3$/ })).toBeDefined()
    else {
      const [alto] = (await ui.findAll({ type: 'Svg' })).filter((i: any) => /^YPanel/.test(i.props.alt))
      expect(alto!.props.alt).toBe(semManifesto ? 'YPanel - Mod · View Monitor' : 'YPanel - Mod · View Monitor, versão 1.2.3')
      expect(String(alto!.props.source).includes('>v1.2.3<')).toBe(!semManifesto)
    }
    expect(await ui.find({ key: `${PASTA}|v1.md` })).toBeDefined()
    await ui.unmount()
  })

// ---- Fila de 3 prompts gravados juntos ----

const versoes = ['v178', 'v179', 'v180']
const tresPrompts = () => Object.fromEntries([...versoes].reverse().map(v => [`${v}.md`, pedido(v)]))
const enviadas = (m: any) => m.estado.enviados.map((x: any) => /prompts\\(v\d+)\.md/.exec(x.text)![1])
const entregar = (m: any, v: string) => {
  const feitas = versoes.slice(0, versoes.indexOf(v) + 1).reverse()
  m.estado.arquivos.set('INDEX.md', { texto: feitas.map(f => `- **${f}** · 22/12/2026 17:05 · sem commit · [${f}.md](${f}.md) · sem número de teste`).join('\n'), mtimeMs: AGORA })
}

test('fila de 3, manual: três cliques, na ordem, sem esperar o anterior terminar', async ($, on) => {
  const m = await montar($, on, tresPrompts())
  expect(await m.conta(/^1 de 3$/)).toBe(1)
  for (const _ of versoes) await m.executar()
  expect(enviadas(m)).toEqual(versoes)
  expect(await m.tem('executar')).toBe(false)
  expect(m.historico()).toEqual(versoes.map(v => `${v} manual enviado ao chat`))
  for (const v of versoes) { entregar(m, v); await m.relogio.advance(10_000) }
  expect(await m.conta(/^▶ executando/)).toBe(0)
  await m.relogio.advance(30_000)
  expect(m.estado.enviados.length).toBe(3)
  await m.fim()
})

test('fila de 3, automático: um por vez, na ordem, e o seguinte só sai com o anterior entregue', async ($, on) => {
  const m = await montar($, on, tresPrompts())
  await m.ligarAuto()
  for (const [i, v] of versoes.entries()) {
    await m.relogio.advance(30_000)
    expect(enviadas(m)).toEqual(versoes.slice(0, i + 1))
    // Sem o relatório, a fila espera.
    await m.relogio.advance(30_000)
    expect(m.estado.enviados.length).toBe(i + 1)
    entregar(m, v)
  }
  await m.relogio.advance(60_000)
  expect(m.historico()).toEqual(versoes.map(v => `${v} automático enviado ao chat`))
  await m.fim()
})

// ---- v184: layout compacto (padrão) ----

const COMPACTO = { compacto: true }
const alturas = async (ui: any, alt: RegExp) => (await ui.findAll({ type: 'Svg' })).filter((i: any) => alt.test(i.props.alt)).map((i: any) => i.props.height)
// Linhas de um cartão: os filhos diretos da caixa com borda que contém o texto.
const linhasDoCartao = async (ui: any, texto: RegExp) => {
  const caixas = (await ui.findAll({ type: 'Box', text: texto })).filter((b: any) => b.props.borderStyle === 'round' && b.props.flexDirection === 'column')
  return caixas.map((c: any) => c.children.filter((f: any) => f && typeof f === 'object').length)
}

for (const surface of ['desktop', 'vscode'] as const) {
  test(`v184: compacto é o padrão, desliga, grava e restaura: ${surface}`, async ($, on) => {
    const m = await montar($, on, {}, { surface, gravado: { compacto: undefined } })
    const espacos = async () => (await m.ui.findAll({ type: 'Box' }))[0]!.props.gap
    expect(await espacos()).toBe(0.25)
    expect(await alturas(m.ui, /Livro/)).toEqual([18, 18, 18, 18, 18, 18])
    await m.ui.press({ key: 'compacto' })
    expect(m.gravado.compacto).toBe(false)
    expect(await espacos()).toBe(1)
    expect(await alturas(m.ui, /Livro/)).toEqual([32, 32, 32, 32, 32, 32])
    await m.relogio.advance(10_000)
    expect(await espacos()).toBe(1)
    await m.ui.press({ key: 'restaurar-compacto' })
    expect(m.gravado.compacto).toBe(true)
    expect(await espacos()).toBe(0.25)
    expect(await m.tem('restaurar-compacto')).toBe(false)
    await m.fim()
  })

  test(`v184: relatório em 2 linhas, com livro pequeno e texto curto: ${surface}`, async ($, on) => {
    const m = await montar($, on, {}, { surface, gravado: COMPACTO, arquivos: new Map([['v3.md', { texto: 'r', mtimeMs: HOJE }], ['v2.md', { texto: 'r', mtimeMs: HOJE - 1 }], ['v1.md', { texto: 'r', mtimeMs: HOJE - 2 }]]) })
    m.estado.lidas = new Map([['v3.leitura.md', leitura('conferido com ressalva')], ['v2.leitura.md', leitura('não conferido')]])
    await m.relogio.advance(15_000)
    expect(await m.conta(/^lida ✓ · ressalva$/)).toBe(1)
    expect(await m.conta(/^lida ✗ · reaberto$/)).toBe(1)
    expect(await m.conta(/^aguardando leitura$/)).toBe(1)
    expect(await m.conta(/leitura gravada|fechado ⚠/)).toBe(0)
    if (surface === 'vscode') expect(await linhasDoCartao(m.ui, /● Leitura.*aguardando leitura/s)).toEqual([2])
    await m.ui.press({ key: `${PASTA}|v3.md` })
    expect(await m.tem('copiar')).toBe(true)
    await m.fim()
  })

  test(`v184: card e lista de prompts em 3 linhas; encerrado em uma: ${surface}`, async ($, on) => {
    const m = await montar($, on, { 'v9.md': pedido('v9') }, { surface, gravado: COMPACTO })
    expect(await linhasDoCartao(m.ui, /● Prompt/)).toContain(3)
    expect(await m.conta(/^⏳ gerado$/)).toBeGreaterThan(0)
    await m.ui.press({ key: 'executar' })
    expect(m.estado.enviados).toEqual([])
    await m.ui.press({ key: 'confirmar' })
    expect(enviadas(m)).toEqual(['v9'])
    expect(await m.conta(/^▶ executando$/)).toBe(1)
    expect(await alturas(m.ui, /Cubo de processamento/)).toEqual([18])
    expect(await m.tem('copiar-comando|v9.md')).toBe(true)
    m.estado.arquivos!.set('INDEX.md', { texto: '- **v9** · 22/12/2026 17:05 · sem commit · [v9.md](v9.md) · testes ok', mtimeMs: AGORA })
    await m.relogio.advance(20_000)
    expect(await m.conta(/^✓ executado$/)).toBe(0)
    await m.ui.press({ key: 'anteriores' })
    expect(await m.conta(/^✓ executado$/)).toBe(1)
    expect(await linhasDoCartao(m.ui, /✓ executado/)).toEqual([])
    await m.fim()
  })
}

test('v184: cabeçalho com no máximo 2 linhas em cada modo', async ($, on) => {
  const m = await montar($, on, {}, { gravado: { ...COMPACTO } })
  const cabecalho = async (selo: string, texto: RegExp) => {
    expect((await m.ui.findAll({ type: 'Svg' })).filter((i: any) => i.props.alt === selo).length).toBe(1)
    expect(await linhasDoCartao(m.ui, texto)).toContain(2)
  }
  await cabecalho('MANUAL', /^pede permissão/)
  await m.ui.press({ key: 'pedir-permissao' })
  await cabecalho('MANUAL', /^permissão desligada/)
  await m.ui.press({ key: 'pedir-permissao' })
  await m.ligarAuto()
  await cabecalho('AUTOMÁTICO', /^neste chat/)
  await m.ui.press({ key: 'pausar-automatico' })
  await cabecalho('PAUSADO', /^nada executa/)
  await m.ui.press({ key: 'pausar-automatico' })
  m.estado.sessao = 'outra'
  await m.relogio.advance(10_000)
  await cabecalho('OUTRO CHAT', /^não executa aqui/)
  await m.fim()
})

test('v184: sessão numa linha, com o cubo ao lado e nome longo com reticências', async ($, on) => {
  const nome = 'Nome de conversa muito comprido '.repeat(6).trim()
  const m = await montar($, on, {}, { gravado: COMPACTO })
  m.estado.sessoes = { '1.json': { ...sessaoVs('busy'), name: nome } }
  await m.relogio.advance(5_000)
  const [linha] = (await m.ui.findAll({ type: 'Box', text: /^VS CodeNome/ })).filter((b: any) => b.props.justifyContent === 'space-between' && b.props.flexWrap === 'nowrap')
  expect(linha!.text).toMatch(/processando… · <1 min/)
  const textos = await m.ui.findAll({ type: 'Text', text: new RegExp(`^${nome}$`) })
  expect(textos.map((t: any) => t.props.wrap)).toEqual(['truncate-end'])
  expect(await alturas(m.ui, /Cubo girando|^trabalhando$/)).toEqual([18, 18])
  await m.fim()
})

test('v184: histórico mostra 6 por vez; os botões andam pela lista', async ($, on) => {
  const m = await montar($, on, {}, { gravado: COMPACTO })
  m.estado.registros.set('historico.json', { versao: 900, texto: JSON.stringify(Array.from({ length: 14 }, (_, i) => ({ hora: new Date(AGORA).toISOString(), versao: `v${100 + i}`, hash: 'aaaaaaaa', modo: 'manual', resultado: 'enviado ao chat' }))) })
  m.estado.prompts = new Map([['v9.md', pedido('v9')]])
  await m.relogio.advance(5_000)
  await m.ui.select({ key: 'periodo', value: 'todas' })
  const versoesNaTela = async () => (await m.ui.findAll({ type: 'Text', text: /^v1\d\d$/ })).map((t: any) => t.text)
  expect(await versoesNaTela()).toEqual(['v113', 'v112', 'v111', 'v110', 'v109', 'v108'])
  await m.ui.press({ key: 'historico-antigos' })
  await m.ui.press({ key: 'historico-antigos' })
  expect(await versoesNaTela()).toEqual(['v101', 'v100'])
  expect(await m.tem('historico-antigos')).toBe(false)
  await m.ui.press({ key: 'historico-novos' })
  expect((await versoesNaTela())[0]).toBe('v107')
  await m.fim()
})

test('v184: grupos dos controles recolhem e abrem', async ($, on) => {
  const m = await montar($, on, {}, { gravado: COMPACTO })
  await m.ui.press({ key: 'grupo|Leitura' })
  expect(await m.tem('mostrar-leitura')).toBe(false)
  expect(await m.tem('avisar')).toBe(true)
  await m.ui.press({ key: 'grupo|Leitura' })
  expect(await m.tem('mostrar-leitura')).toBe(true)
  await m.fim()
})

// ---- v184 adendo 1: fila de prompts ----

const FILA = { compacto: true, filaPrompts: true }
const muitos = (n: number, mtimeMs = AGORA - 60_000) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`v${201 + i}.md`, pedido(`v${201 + i}`, 'x', mtimeMs)]))
const nomesDe = (n: number) => Array.from({ length: n }, (_, i) => `v${201 + i}`)
const selosNaTela = async (m: any) => (await m.ui.findAll({ type: 'Svg' })).map((i: any) => i.props.alt).filter((a: string) => /^(FILA|MANUAL|AUTOMÁTICO|PAUSADO)$/.test(a))
const concluir = (m: any, feitas: string[]) =>
  m.estado.arquivos.set('INDEX.md', { texto: feitas.map(f => `- **${f}** · 22/12/2026 17:05 · sem commit · [${f}.md](${f}.md) · sem número de teste`).join('\n'), mtimeMs: AGORA })
// O relógio simulado pode andar mais que a fila num computador ocupado: avança até enviar todos, e mais um pouco.
const ateEnviar = async (m: any, n: number) => {
  for (let i = 0; i < 60 && m.estado.enviados.length < n; i++) await m.relogio.advance(1_000)
  await m.relogio.advance(5_000)
}
const confirmarFila = async (m: any) => { await m.ui.press({ key: 'enfileirar' }); await m.ui.press({ key: 'confirmar-fila' }) }

for (const surface of ['desktop', 'vscode'] as const)
  test(`fila: desligada por padrão, liga, grava, mostra o selo e restaura: ${surface}`, async ($, on) => {
    const m = await montar($, on, muitos(3), { surface, gravado: { compacto: true } })
    await m.relogio.advance(5_000)
    expect(await selosNaTela(m)).toEqual(['MANUAL'])
    expect(await m.tem('enfileirar')).toBe(false)
    expect(await m.tem('restaurar-fila-prompts')).toBe(false)
    await m.ui.press({ key: 'fila-prompts' })
    expect(m.gravado.filaPrompts).toBe(true)
    expect(await selosNaTela(m)).toEqual(['FILA', 'MANUAL'])
    expect((await m.ui.find({ key: 'enfileirar' }))!.text).toMatch(/Enfileirar todos \(3\)|^$/)
    await m.relogio.advance(30_000)
    expect(await selosNaTela(m)).toEqual(['FILA', 'MANUAL'])
    expect(m.estado.enviados).toEqual([]) // ligar a chave não envia nada
    await m.ui.press({ key: 'restaurar-fila-prompts' })
    expect(m.gravado.filaPrompts).toBe(false)
    expect(await m.tem('enfileirar')).toBe(false)
    await m.fim()
  })

test('fila manual: lista as versões, Cancelar não envia, Confirmar envia as 3 em ordem', async ($, on) => {
  const m = await montar($, on, muitos(3), { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'enfileirar' })
  expect(await m.conta(/^Enviar em fila: v201, v202, v203\?$/)).toBe(1)
  await m.ui.press({ key: 'desistir-fila' })
  await m.relogio.advance(10_000)
  expect(m.estado.enviados).toEqual([])
  expect(await m.tem('executar')).toBe(true)
  await confirmarFila(m)
  await ateEnviar(m, 3)
  expect(enviadas(m)).toEqual(nomesDe(3))
  expect(m.estado.enviados[0]!.consent).toBeUndefined()
  expect(m.estado.enviados[0]!.text).toMatch(/SHA-256 esperado do arquivo: [0-9a-f]{64}\./)
  expect(m.estado.enviados[0]!.text).not.toMatch(/segredo|FAZER/)
  expect(m.historico()).toEqual(nomesDe(3).map((v, i) => `${v} manual · fila ${i + 1}/3 enviado ao chat`))
  expect(m.registro('v202')).toMatchObject({ estado: 'executando', fila: '2/3' })
  expect(new Set(nomesDe(3).map(v => m.registro(v).lote)).size).toBe(1)
  // O andamento vem do disco.
  expect(await m.conta(/^Fila 1 de 3 · v201$/)).toBe(1)
  concluir(m, ['v201'])
  await m.relogio.advance(20_000)
  expect(await m.conta(/^Fila 2 de 3 · v202$/)).toBe(1)
  expect(await m.conta(/^v201 executado$/)).toBe(1)
  expect(await m.conta(/^v202 executando$/)).toBe(1)
  expect(await m.conta(/^v203 enviado$/)).toBe(1)
  concluir(m, ['v203', 'v202', 'v201'])
  await m.relogio.advance(20_000)
  expect(await m.conta(/^Fila \d/)).toBe(0)
  expect(m.estado.enviados.length).toBe(3)
  await m.fim()
})

test('fila: lote de 12 corta em 10 e diz quantos ficaram fora', async ($, on) => {
  const m = await montar($, on, muitos(12), { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Fora da fila: 2 \(2 além do limite de 10\)$/)).toBe(1)
  await confirmarFila(m)
  await ateEnviar(m, 10)
  expect(enviadas(m)).toEqual(nomesDe(10))
  await m.fim()
})

test('fila: inválido, antigo, alterado e descartado ficam de fora', async ($, on) => {
  const m = await montar($, on, {
    'v201.md': pedido('v201'), 'v202.md': { texto: 'sem etiqueta', mtimeMs: AGORA }, 'v203.md': pedido('v203', 'x', AGORA - 86_400_001),
    'v204.md': pedido('v204'), 'v205.md': pedido('v205'), 'v206.md': pedido('v206'),
  }, { gravado: { ...FILA } })
  m.estado.registros.set('v204.json', gravadoEm('executando'))
  await m.relogio.advance(5_000)
  while ((await m.ui.findAll({ type: 'Button', key: 'descartar' } as any)).length && m.registro('v205')?.estado !== 'descartado') {
    // O card mostra um por vez: adia até chegar na v205.
    const [titulo] = (await m.ui.findAll({ type: 'Text', text: /^v20\d$/ })).map((t: any) => t.text)
    await m.ui.press({ key: titulo === 'v205' ? 'descartar' : 'depois' })
  }
  m.estado.prompts!.set('v207.md', pedido('v207')) // aviso novo devolve os adiados
  await m.relogio.advance(10_000)
  expect(await m.conta(/^Fora da fila: 3 \(1 inválido, 1 antigo, 1 alterado\)$/)).toBe(1)
  await confirmarFila(m)
  await ateEnviar(m, 3)
  expect(enviadas(m)).toEqual(['v201', 'v206', 'v207'])
  await m.fim()
})

test('fila: o que mudou ou sumiu depois da confirmação é pulado; os outros seguem', async ($, on) => {
  const m = await montar($, on, muitos(4), { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'enfileirar' })
  m.estado.prompts!.set('v202.md', pedido('v202', 'trocado', AGORA + 1))
  m.estado.prompts!.delete('v203.md')
  await m.ui.press({ key: 'confirmar-fila' })
  await ateEnviar(m, 2)
  expect(enviadas(m)).toEqual(['v201', 'v204'])
  expect(m.historico().filter((h: string) => /pulado/.test(h)).map((h: string) => h.slice(0, 24))).toEqual(['v202 manual · fila 2/4 pu', 'v203 manual · fila 3/4 pu'].map(t => t.slice(0, 24)))
  expect(m.registro('v202').estado).toBe('gerado')
  expect(await m.conta(/^Fila: v202, v203 não foi enviada/)).toBe(1)
  await m.fim()
})

for (const auto of [false, true])
  test(`fila: falha de envio para o lote e os restantes seguem como gerado: ${auto ? 'automático' : 'manual'}`, async ($, on) => {
    const m = await montar($, on, muitos(3, AGORA), { gravado: { ...FILA } })
    await m.relogio.advance(5_000)
    m.estado.recusa = 'sem sessão'
    if (auto) await m.ligarAuto()
    else await confirmarFila(m)
    await m.relogio.advance(60_000)
    expect(enviadas(m)).toEqual(['v201'])
    expect(m.registro('v202').estado).toBe('gerado')
    expect(m.registro('v203').estado).toBe('gerado')
    expect(m.registro('v201')).toMatchObject(auto ? { estado: 'gerado', manual: true } : { estado: 'aprovado' })
    expect(await m.conta(/^Fila parada na v201: o envio falhou/)).toBe(1)
    await m.fim()
  })

test('fila: Cancelar fila segura só os que ainda não foram enviados', async ($, on) => {
  const m = await montar($, on, muitos(5), { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  await confirmarFila(m)
  await m.relogio.advance(1_000)
  await m.ui.press({ key: 'cancelar-fila' })
  await m.relogio.advance(30_000)
  const enviou = m.estado.enviados.length
  expect(enviou).toBeGreaterThan(0)
  expect(enviou).toBeLessThan(5)
  expect(enviadas(m)).toEqual(nomesDe(enviou))
  expect(m.registro('v205').estado).toBe('gerado')
  expect(await m.tem('executar')).toBe(true)
  await m.fim()
})

test('fila automática: conta 10 s uma vez para o lote e envia todos em ordem', async ($, on) => {
  const m = await montar($, on, {}, { gravado: { ...FILA } })
  await m.ligarAuto()
  for (const [nome, a] of Object.entries(muitos(3, AGORA)).reverse()) m.estado.prompts!.set(nome, a)
  await m.relogio.advance(10_000)
  expect(await m.conta(/^Enfileirando 3 prompts em 10 s$/)).toBe(1)
  expect(await selosNaTela(m)).toEqual(['FILA', 'AUTOMÁTICO'])
  await m.relogio.advance(9_000)
  expect(m.estado.enviados).toEqual([])
  await ateEnviar(m, 3)
  expect(enviadas(m)).toEqual(nomesDe(3))
  expect(m.estado.enviados[0]!.consent).toBeUndefined()
  expect(m.registro('v203')).toMatchObject({ estado: 'executando automaticamente', fila: '3/3' })
  // Um prompt novo espera o lote terminar.
  m.estado.prompts!.set('v210.md', pedido('v210', 'x', AGORA + 20_000))
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(3)
  concluir(m, nomesDe(3).reverse())
  await ateEnviar(m, 4)
  expect(enviadas(m)).toEqual([...nomesDe(3), 'v210'])
  await m.fim()
})

test('fila automática: Cancelar na contagem não recomeça; Pausar para e Retomar continua', async ($, on) => {
  const m = await montar($, on, muitos(2, AGORA), { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  await m.ligarAuto()
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Enfileirando 2 prompts em/)).toBe(1)
  await m.ui.press({ key: 'cancelar-fila' })
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  expect([m.registro('v201').manual, m.registro('v202').manual]).toEqual([true, true])
  m.estado.prompts!.set('v203.md', pedido('v203', 'x', AGORA + 45_000))
  m.estado.prompts!.set('v204.md', pedido('v204', 'x', AGORA + 45_000))
  await m.relogio.advance(12_000)
  expect(await m.conta(/^Enfileirando 2 prompts em/)).toBe(1)
  await m.ui.press({ key: 'pausar-automatico' })
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  await m.ui.press({ key: 'pausar-automatico' })
  await ateEnviar(m, 2)
  expect(enviadas(m)).toEqual(['v203', 'v204'])
  await m.fim()
})

test('fila automática: prompt de mais de 10 minutos e prompt trocado na contagem ficam de fora', async ($, on) => {
  const m = await montar($, on, { ...muitos(3, AGORA), 'v200.md': pedido('v200', 'x', AGORA - 601_000) }, { gravado: { ...FILA } })
  await m.relogio.advance(5_000)
  await m.ligarAuto()
  await m.relogio.advance(5_000)
  expect(await m.conta(/^Enfileirando 3 prompts em/)).toBe(1)
  m.estado.prompts!.set('v202.md', pedido('v202', 'trocado', AGORA + 1))
  await ateEnviar(m, 2)
  expect(enviadas(m)).toEqual(['v201', 'v203'])
  await m.fim()
})

// ---- "Só esta" ou "Todas, sem perguntar" ----

for (const surface of ['desktop', 'vscode'] as const)
  test(`Todas: envia as pendentes, traz o automático para este chat e não pergunta nas próximas: ${surface}`, async ($, on) => {
    const m = await montar($, on, muitos(3), { surface, gravado: { compacto: true, automatico: { [PASTA]: { sessao: 'outra', pausado: false } } } })
    await m.relogio.advance(5_000)
    await m.ui.press({ key: 'executar' })
    expect(await m.conta(surface === 'vscode' ? /^Executar em: VS Code$/ : /^Executar em: Claude Desktop$/)).toBe(1)
    expect(await m.conta(/^Só esta: v201\. Todas: v201, v202, v203 e as próximas/)).toBe(1)
    expect(m.estado.enviados).toEqual([])
    await m.ui.press({ key: 'executar-todas' })
    await ateEnviar(m, 3)
    expect(enviadas(m)).toEqual(nomesDe(3))
    expect(m.gravado.automatico).toEqual({ [PASTA]: { sessao: 'propria', pausado: false } })
    expect(m.gravado.filaPrompts).toBe(true)
    concluir(m, nomesDe(3).reverse())
    m.estado.prompts!.set('v204.md', pedido('v204', 'x', AGORA + 10_000))
    await ateEnviar(m, 4)
    expect(enviadas(m)).toEqual(nomesDe(4))
    expect(m.historico().at(-1)).toMatch(/^v204 automático · fila 1\/1 enviado/)
    // Pausar volta a segurar as próximas.
    concluir(m, nomesDe(4).reverse())
    await m.ui.press({ key: 'pausar-automatico' })
    m.estado.prompts!.set('v205.md', pedido('v205', 'x', AGORA + 20_000))
    await m.relogio.advance(60_000)
    expect(m.estado.enviados.length).toBe(4)
    await m.fim()
  })

test('Só esta: envia uma, continua no manual e pergunta na seguinte', async ($, on) => {
  const m = await montar($, on, muitos(2), { gravado: { compacto: true } })
  await m.relogio.advance(5_000)
  await m.executar()
  await m.relogio.advance(40_000)
  expect(enviadas(m)).toEqual(['v201'])
  expect(m.gravado.automatico).toBeUndefined()
  expect(m.gravado.filaPrompts).toBeUndefined()
  expect(await m.tem('executar')).toBe(true)
  await m.fim()
})

test('Voltar na pergunta não envia nem liga nada', async ($, on) => {
  const m = await montar($, on, muitos(2), { gravado: { compacto: true } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'executar' })
  await m.ui.press({ key: 'nao-confirmar' })
  await m.relogio.advance(40_000)
  expect(m.estado.enviados).toEqual([])
  expect(m.gravado.automatico).toBeUndefined()
  await m.fim()
})

test('fila: confirmação que nunca volta não prende: o relatório libera o seguinte e entra no histórico', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA - 540_000), { gravado: { ...FILA } })
  m.estado.semVolta = true
  await m.relogio.advance(5_000)
  await m.ligarAuto()
  await m.relogio.advance(40_000)
  expect(enviadas(m)).toEqual(['v201'])
  // Passou de 10 minutos esperando a v201: os outros do lote continuam valendo.
  await m.relogio.advance(30_000)
  concluir(m, ['v201'])
  await m.relogio.advance(15_000)
  expect(enviadas(m)).toEqual(['v201', 'v202'])
  concluir(m, ['v202', 'v201'])
  await m.relogio.advance(15_000)
  concluir(m, ['v203', 'v202', 'v201'])
  await m.relogio.advance(20_000)
  expect(m.historico()).toEqual(nomesDe(3).map((v, i) => `${v} automático · fila ${i + 1}/3 enviado ao chat`))
  m.estado.semVolta = false
  m.estado.prompts!.set('v204.md', pedido('v204', 'x', AGORA + 120_000))
  await ateEnviar(m, 4)
  expect(enviadas(m)).toEqual(nomesDe(4))
  await m.fim()
})

test('leitura automática espera a execução deste chat terminar', async ($, on) => {
  const m = await montar($, on, muitos(1, AGORA), { gravado: { ...FILA, leitor: { [PASTA]: 'propria' } }, arquivos: new Map() })
  await m.relogio.advance(5_000)
  await m.ligarAuto()
  await ateEnviar(m, 1)
  m.estado.arquivos!.set('v150.md', { texto: 'r', mtimeMs: AGORA })
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(1)
  concluir(m, ['v201'])
  await m.relogio.advance(20_000)
  expect(m.estado.enviados.length).toBe(2)
  expect(m.estado.enviados[1]!.text).toMatch(/^Leia e confira o relatório .*v150\.md/)
  await m.fim()
})

// ---- Termômetro ----

const termometros = async (m: any) => (await m.ui.findAll({ type: 'Svg' })).map((i: any) => i.props).filter((p: any) => /^Total /.test(p.alt))
const relatar = (m: any, nome: string, mtimeMs: number) => m.estado.arquivos.set(`${nome}.md`, { texto: 'r', mtimeMs })

for (const surface of ['desktop', 'vscode'] as const)
  test(`termômetro: sobe com o tempo, finaliza com o relatório e fecha em 100%: ${surface}`, async ($, on) => {
    const m = await montar($, on, muitos(2), { surface, gravado: { ...FILA } })
    await m.relogio.advance(5_000)
    await confirmarFila(m)
    await ateEnviar(m, 2)
    const ler = async () => {
      const [p, ...outros] = await termometros(m)
      expect(outros).toEqual([])
      const [, total, feitos, parte] = /^Total ~?(\d+)%, (\d) de 2 conclu[^;]+(?:; v20\d \S+ ~(\d+)%)?$/.exec(p.alt)!
      return { alt: p.alt, source: p.source, total: Number(total), feitos: Number(feitos), parte: Number(parte) }
    }
    const a = await ler()
    await m.relogio.advance(20_000)
    const b = await ler()
    expect(b.parte).toBeGreaterThan(a.parte)
    expect(b.total).toBeGreaterThan(a.total)
    expect(b.total).toBeLessThan(50)
    expect(b.alt).toMatch(/v201 executando/)
    const quando = Date.parse(m.registro('v201').hora) + 15_000
    relatar(m, 'v201', quando)
    await m.relogio.advance(5_000)
    expect((await ler()).alt).toMatch(/0 de 2 concluídos; v201 finalizando ~97%$/)
    concluir(m, ['v201'])
    await m.relogio.advance(5_000)
    const c = await ler()
    expect(c.alt).toMatch(/1 de 2 concluídos; v202 executando/)
    expect(c.total).toBeGreaterThan(49)
    expect(c.source).toMatch(/comum 15 s/)
    relatar(m, 'v202', quando + 25_000)
    concluir(m, ['v202', 'v201'])
    await m.relogio.advance(5_000)
    expect((await ler()).alt).toBe('Total 100%, 2 de 2 concluídos')
    expect(await m.conta(/^Fila concluída ✓$/)).toBe(1)
    await m.relogio.advance(70_000)
    expect(await termometros(m)).toEqual([])
    await m.fim()
  })

test('termômetro: envio um a um também aparece, mesmo com a fila desligada', async ($, on) => {
  const m = await montar($, on, muitos(1), { gravado: { compacto: true } })
  await m.relogio.advance(5_000)
  expect(await termometros(m)).toEqual([])
  await m.executar()
  await m.relogio.advance(10_000)
  expect((await termometros(m))[0].alt).toMatch(/^Total ~\d+%, 0 de 1 concluído; v201 executando ~\d+%$/)
  expect(await m.conta(/^Execução 1 de 1 · v201$/)).toBe(1)
  await m.fim()
})

test('termômetro: sem animação quando os ícones estão parados', async ($, on) => {
  const m = await montar($, on, muitos(1), { gravado: { compacto: true, animacoes: false } })
  await m.relogio.advance(5_000)
  await m.executar()
  await m.relogio.advance(5_000)
  expect((await termometros(m))[0].source).not.toMatch(/<animate/)
  await m.fim()
})

test('fila: recarregar o painel tira da tela a fila que ficou sem confirmação', async ($, on) => {
  // O estado do painel sobrevive ao recarregamento; quem enviava, não.
  const presa = { id: '2026-12-22T20:00:00.000Z', auto: true, falta: 0, itens: [] }
  let limpou = false
  on('state.get', (_, e: any, next: any) => (e.key === 'lote' && !limpou ? { value: { value: { shape: '1', value: presa }, version: 0 } } : next(e)))
  on('state.set', (_, e: any, next: any) => { if (e.key === 'lote' && e.value.value === null) limpou = true; return next(e) })
  const m = await montar($, on, muitos(1), { gravado: { ...FILA } })
  expect(limpou).toBe(true)
  expect(await m.tem('cancelar-fila')).toBe(false)
  await m.fim()
})

// ---- v194: confirmar antes de executar (padrão ligada) ----

const autoAqui = () => ({ automatico: { [PASTA]: { sessao: 'propria', pausado: false } } })
const CONFIRMA = { compacto: true, confirmarAntes: undefined }
const esperar = async (m: any, pronto: () => unknown, limite = 60) => {
  for (let i = 0; i < limite && !pronto(); i++) await m.relogio.advance(1_000)
  await m.relogio.advance(6_000)
}
const feita = async (m: any, feitas: string[]) => { concluir(m, [...feitas].reverse()); await m.relogio.advance(6_000) }

for (const [nome, extra] of [['manual', () => ({})], ['automático com fila', () => ({ ...autoAqui(), filaPrompts: true })]] as const)
  for (const surface of ['desktop', 'vscode'] as const)
    test(`confirmar: ${nome}, ${surface}: prompt novo espera sem prazo e sem contagem`, async ($, on) => {
      const m = await montar($, on, muitos(3, AGORA), { surface, gravado: { ...CONFIRMA, ...extra() } })
      await m.relogio.advance(5_000)
      expect(await m.conta(/^3 prompts novos: v201, v202, v203$/)).toBe(1)
      for (const key of ['todos', 'um-a-um', 'depois-todos', 'descartar-todos']) expect(await m.tem(key)).toBe(true)
      m.estado.prompts!.set('v204.md', pedido('v204', 'x', AGORA + 5_000))
      await m.relogio.advance(120_000)
      expect(m.estado.enviados).toEqual([])
      expect(m.historico()).toEqual([])
      expect(await m.conta(/em \d+ s$/)).toBe(0)
      expect(await m.conta(/^4 prompts novos: /)).toBe(1)
      expect((await m.ui.findAll({ type: 'Svg' })).filter((i: any) => i.props.alt === 'CONFIRMA').length).toBe(1)
      for (const v of nomesDe(4)) expect(m.registro(v).estado).toBe('gerado')
      await m.fim()
    })

test('confirmar: gravação ilegível conta como ligada e nada sai', async ($, on) => {
  const m = await montar($, on, muitos(2, AGORA), { gravado: { compacto: true, confirmarAntes: 'x', filaPrompts: true, ...autoAqui() } })
  await m.relogio.advance(60_000)
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('confirmar: Executar todos pede confirmação; Cancelar não envia; Confirmar envia só os listados, em ordem', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA), { gravado: { ...CONFIRMA, ...autoAqui() } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'todos' })
  expect(await m.conta(/^Enviar em fila: v201, v202, v203\? · Claude Desktop$/)).toBe(1)
  await m.ui.press({ key: 'cancelar-pergunta' })
  await m.relogio.advance(20_000)
  expect(m.estado.enviados).toEqual([])
  await m.ui.press({ key: 'todos' })
  // Chegou depois da pergunta: não entra no lote confirmado.
  m.estado.prompts!.set('v204.md', pedido('v204', 'x', AGORA + 20_000))
  await m.relogio.advance(10_000)
  await m.ui.press({ key: 'confirmar-todos' })
  await esperar(m, () => m.estado.enviados.length === 3)
  await m.relogio.advance(30_000)
  expect(enviadas(m)).toEqual(nomesDe(3))
  expect(m.estado.enviados[0]!.text).toMatch(/SHA-256 esperado do arquivo: [0-9a-f]{64}\./)
  expect(m.estado.enviados[0]!.text).not.toMatch(/segredo|FAZER/)
  expect(m.historico()).toEqual(nomesDe(3).map((v, i) => `${v} todos · fila ${i + 1}/3 enviado ao chat`))
  const r = m.registro('v202')
  expect(r).toMatchObject({ estado: 'executando', escolha: 'todos', fila: '2/3' })
  expect(r.escolhida).toBe(r.lote)
  expect(m.registro('v204').estado).toBe('gerado')
  await m.fim()
})

for (const [escolha, tecla] of [['todos', 'confirmar-todos'], ['um a um', 'um-executar']] as const)
  test(`confirmar: antes do envio o estado já é "aprovado (${escolha})"`, async ($, on) => {
    const m = await montar($, on, muitos(2, AGORA), { gravado: { ...CONFIRMA } })
    m.estado.semVolta = true
    await m.relogio.advance(5_000)
    await m.ui.press({ key: escolha === 'todos' ? 'todos' : 'um-a-um' })
    const clique = m.ui.press({ key: tecla })
    await m.relogio.advance(3_000)
    expect(enviadas(m)).toEqual(['v201'])
    expect(m.registro('v201')).toMatchObject({ estado: `aprovado (${escolha})`, escolha, fila: '1/2' })
    expect(m.registro('v202').estado).toBe('gerado')
    concluir(m, ['v201'])
    await m.relogio.advance(12_000)
    await clique
    await m.fim()
  })

test('um a um: só avança depois do relatório e de nova confirmação; Pular deixa pendente', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA), { gravado: { ...CONFIRMA, ...autoAqui(), filaPrompts: true } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'um-a-um' })
  expect(await m.conta(/^Um a um · 1 de 3$/)).toBe(1)
  expect(await m.conta(/^Executar v201 agora\?$/)).toBe(1)
  await m.relogio.advance(30_000)
  expect(m.estado.enviados).toEqual([])
  await m.ui.press({ key: 'um-executar' })
  await m.relogio.advance(60_000)
  expect(enviadas(m)).toEqual(['v201'])
  expect(await m.tem('um-executar')).toBe(false)
  await feita(m, ['v201'])
  expect(await m.conta(/^Um a um · 2 de 3$/)).toBe(1)
  expect(await m.conta(/^Próximo: v202$/)).toBe(1)
  await m.relogio.advance(60_000)
  expect(enviadas(m)).toEqual(['v201'])
  await m.ui.press({ key: 'um-pular' })
  expect(await m.conta(/^Próximo: v203$/)).toBe(1)
  await m.ui.press({ key: 'um-executar' })
  await m.relogio.advance(10_000)
  await feita(m, ['v201', 'v203'])
  expect(enviadas(m)).toEqual(['v201', 'v203'])
  expect(m.historico()).toEqual(['v201 um a um · 1/3 enviado ao chat', 'v203 um a um · 3/3 enviado ao chat'])
  expect(m.registro('v202').estado).toBe('gerado')
  // A pulada volta ao card, sozinha, e continua esperando.
  expect(await m.tem('executar')).toBe(true)
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(2)
  await m.fim()
})

test('um a um: Parar encerra o lote e os restantes seguem como gerado', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'um-a-um' })
  await m.ui.press({ key: 'um-executar' })
  await m.relogio.advance(6_000)
  await m.ui.press({ key: 'um-parar' })
  await feita(m, ['v201'])
  await m.relogio.advance(30_000)
  expect(enviadas(m)).toEqual(['v201'])
  expect([m.registro('v202').estado, m.registro('v203').estado]).toEqual(['gerado', 'gerado'])
  expect(await m.conta(/^2 prompts novos: v202, v203$/)).toBe(1)
  await m.fim()
})

test('um a um: hash alterado não é enviado e falha de envio passa ao próximo, que espera', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'um-a-um' })
  m.estado.prompts!.set('v201.md', pedido('v201', 'trocado', AGORA + 1))
  await m.ui.press({ key: 'um-executar' })
  expect(m.estado.enviados).toEqual([])
  expect(await m.conta(/^Um a um: o arquivo da v201 mudou/)).toBe(1)
  expect(await m.conta(/^Próximo: v202$/)).toBe(1)
  m.estado.recusa = 'sem sessão'
  await m.ui.press({ key: 'um-executar' })
  await m.relogio.advance(6_000)
  expect(enviadas(m)).toEqual(['v202'])
  expect(await m.conta(/^Um a um: o envio da v202 falhou/)).toBe(1)
  expect(await m.conta(/^Próximo: v203$/)).toBe(1)
  await m.relogio.advance(30_000)
  expect(enviadas(m)).toEqual(['v202'])
  expect(m.registro('v203').estado).toBe('gerado')
  await m.fim()
})

test('todos: hash alterado é pulado e falha de envio para o lote', async ($, on) => {
  const m = await montar($, on, muitos(4, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'todos' })
  m.estado.prompts!.set('v201.md', pedido('v201', 'trocado', AGORA + 1))
  await m.ui.press({ key: 'confirmar-todos' })
  await esperar(m, () => m.estado.enviados.length === 1)
  m.estado.recusa = 'sem sessão'
  await m.relogio.advance(30_000)
  expect(enviadas(m).includes('v201')).toBe(false)
  expect(m.historico()[0]).toMatch(/^v201 todos · fila 1\/4 pulado/)
  await m.fim()
})

test('todos: falha no primeiro envio deixa os restantes como gerado', async ($, on) => {
  const m = await montar($, on, muitos(3, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  m.estado.recusa = 'sem sessão'
  await m.ui.press({ key: 'todos' })
  await m.ui.press({ key: 'confirmar-todos' })
  await m.relogio.advance(30_000)
  expect(enviadas(m)).toEqual(['v201'])
  expect([m.registro('v202').estado, m.registro('v203').estado]).toEqual(['gerado', 'gerado'])
  expect(await m.conta(/^Fila parada na v201: o envio falhou/)).toBe(1)
  await m.fim()
})

test('confirmar: Depois esconde até o próximo aviso; Descartar pede confirmação', async ($, on) => {
  const m = await montar($, on, muitos(2, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'depois-todos' })
  expect(await m.tem('todos')).toBe(false)
  m.estado.prompts!.set('v203.md', pedido('v203', 'x', AGORA + 5_000))
  await m.relogio.advance(10_000)
  expect(await m.conta(/^3 prompts novos: /)).toBe(1)
  await m.ui.press({ key: 'descartar-todos' })
  expect(await m.conta(/^Descartar: v201, v202, v203\?$/)).toBe(1)
  await m.ui.press({ key: 'cancelar-pergunta' })
  expect(m.registro('v201').estado).toBe('gerado')
  await m.ui.press({ key: 'descartar-todos' })
  await m.ui.press({ key: 'confirmar-descartar' })
  expect(nomesDe(3).map(v => m.registro(v).estado)).toEqual(['descartado', 'descartado', 'descartado'])
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('confirmar: um prompt só mostra Executar, Depois e Descartar, e pede confirmação', async ($, on) => {
  const m = await montar($, on, muitos(1, AGORA), { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  for (const key of ['executar', 'depois', 'descartar']) expect(await m.tem(key)).toBe(true)
  await m.ui.press({ key: 'executar' })
  expect(await m.conta(/^Executar v201 agora\? · Claude Desktop$/)).toBe(1)
  expect(await m.tem('executar-todas')).toBe(false)
  await m.ui.press({ key: 'nao-confirmar' })
  await m.relogio.advance(20_000)
  expect(m.estado.enviados).toEqual([])
  await m.executar()
  await m.relogio.advance(6_000)
  expect(m.historico()).toEqual(['v201 um a um · 1/1 enviado ao chat'])
  expect(m.registro('v201')).toMatchObject({ estado: 'executando', escolha: 'um a um', fila: '1/1' })
  await m.fim()
})

test('confirmar: com mais de 10 minutos continua no card, com aviso; inválido aparece como ignorado', async ($, on) => {
  const m = await montar($, on, { ...muitos(2, AGORA - 700_000), 'v203.md': pedido('v203', 'x', AGORA), 'v204.md': { texto: 'sem etiqueta', mtimeMs: AGORA } }, { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  expect(await m.conta(/^3 prompts novos: v201, v202, v203$/)).toBe(1)
  expect(await m.conta(/^Antigo, com mais de 10 min: v201, v202$/)).toBe(1)
  expect(await m.conta(/^Ignorados: v204 \(inválido\)$/)).toBe(1)
  await m.fim()
})

test('chave: desligar pede confirmação, volta a contagem de 10 s, persiste e Restaurar religa', async ($, on) => {
  const m = await montar($, on, muitos(1, AGORA), { gravado: { ...CONFIRMA, controles: true, ...autoAqui() } })
  await m.relogio.advance(20_000)
  expect(m.estado.enviados).toEqual([])
  expect(await m.tem('restaurar-confirmar-antes')).toBe(false)
  await m.ui.press({ key: 'confirmar-antes' })
  expect(await m.conta(/^Sem confirmação, o automático envia sozinho após 10 s\. Desligar\?$/)).toBe(1)
  await m.ui.press({ key: 'manter-confirma' })
  expect(m.gravado.confirmarAntes).toBeUndefined()
  await m.ui.press({ key: 'confirmar-antes' })
  await m.ui.press({ key: 'desligar-confirma' })
  expect(m.gravado.confirmarAntes).toBe(false)
  await m.relogio.advance(6_000)
  expect(await m.conta(/^Executando em \d+ s$/)).toBe(1)
  // Religar no meio da contagem segura o envio.
  await m.ui.press({ key: 'restaurar-confirmar-antes' })
  expect(m.gravado.confirmarAntes).toBe(true)
  await m.relogio.advance(30_000)
  expect(m.estado.enviados).toEqual([])
  await m.ui.press({ key: 'confirmar-antes' })
  await m.ui.press({ key: 'desligar-confirma' })
  await esperar(m, () => m.estado.enviados.length === 1)
  expect(m.historico().at(-1)).toBe('v201 automático enviado ao chat')
  await m.fim()
})

test('confirmar: ligada em outro chat no meio da contagem segura o envio daqui', async ($, on) => {
  const m = await montar($, on, muitos(2, AGORA), { gravado: { ...FILA, confirmarAntes: false, ...autoAqui() } })
  await m.relogio.advance(8_000)
  expect(await m.tem('cancelar-fila')).toBe(true)
  m.gravado.confirmarAntes = true
  await m.relogio.advance(60_000)
  expect(m.estado.enviados).toEqual([])
  await m.fim()
})

test('Pausar no meio do lote confirmado segura os que não saíram', async ($, on) => {
  const m = await montar($, on, muitos(5, AGORA), { gravado: { ...CONFIRMA, ...autoAqui() } })
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'todos' })
  await m.ui.press({ key: 'confirmar-todos' })
  await m.relogio.advance(1_000)
  await m.ui.press({ key: 'pausar-automatico' })
  const foram = m.estado.enviados.length
  await m.relogio.advance(60_000)
  expect(m.estado.enviados.length).toBe(foram)
  expect(foram).toBeLessThan(5)
  expect(m.registro('v205').estado).toBe('gerado')
  await m.fim()
})

test('cabeçalho: selos na altura da versão; a bolinha pisca só no que está valendo', async ($, on) => {
  const m = await montar($, on, {}, { gravado: { ...CONFIRMA, filaPrompts: true, animacoes: true, ...autoAqui() } })
  await m.relogio.advance(5_000)
  const selos = async () => (await m.ui.findAll({ type: 'Svg' })).filter((i: any) => /^(CONFIRMA|FILA|AUTOMÁTICO|PAUSADO|Pausar|Retomar)$/.test(i.props.alt))
  const pisca = async () => (await selos()).filter((i: any) => /<animate/.test(i.props.source)).map((i: any) => i.props.alt)
  expect((await selos()).map((i: any) => i.props.alt)).toEqual(['CONFIRMA', 'FILA', 'AUTOMÁTICO', 'Pausar'])
  expect(new Set((await selos()).map((i: any) => i.props.height)).size).toBe(1)
  expect(await pisca()).toEqual(['FILA', 'AUTOMÁTICO'])
  await m.ui.press({ key: 'pausar-automatico' })
  expect((await selos()).at(-1)!.props.alt).toBe('Retomar')
  expect(await pisca()).toEqual(['FILA'])
  m.gravado.animacoes = false
  await m.relogio.advance(6_000)
  expect(await pisca()).toEqual([])
  await m.fim()
})

// ---- Voz ----

test('voz: fala cada etapa uma vez, da chegada à fila concluída', async ($, on) => {
  const m = await montar($, on, {}, { gravado: { ...CONFIRMA } })
  await m.relogio.advance(5_000)
  for (const [k, v] of Object.entries(muitos(2, AGORA))) m.estado.prompts!.set(k, v)
  await m.relogio.advance(20_000)
  expect(m.estado.falas).toEqual(['2 prompts novos aguardam a sua escolha: versão 201, versão 202.'])
  await m.ui.press({ key: 'todos' })
  await m.ui.press({ key: 'confirmar-todos' })
  await m.relogio.advance(20_000)
  // A segunda já foi enviada, mas só começa quando a primeira termina.
  expect(m.estado.falas.slice(1)).toEqual(['Executando a versão 201, 1 de 2.'])
  await feita(m, ['v201'])
  await m.relogio.advance(10_000)
  expect(m.estado.falas.slice(2)).toEqual(['Versão 201 finalizada. Executando a versão 202, 2 de 2.'])
  await feita(m, ['v201', 'v202'])
  await m.relogio.advance(20_000)
  expect(m.estado.falas.slice(3)).toEqual(['Versão 202 finalizada. Fila concluída, 2 de 2.'])
  await m.fim()
})

test('voz: andamento aos 2 minutos só com alguém trabalhando; um a um avisa a próxima', async ($, on) => {
  const m = await montar($, on, muitos(2, AGORA), { gravado: { ...CONFIRMA } })
  m.estado.sessoes = { '1.json': sessaoVs('busy') }
  await m.relogio.advance(5_000)
  await m.ui.press({ key: 'um-a-um' })
  await m.ui.press({ key: 'um-executar' })
  await m.relogio.advance(150_000)
  expect(m.estado.falas).toEqual(['Executando a versão 201.', 'Versão 201, em andamento há 2 minutos.'])
  await feita(m, ['v201'])
  await m.relogio.advance(5_000)
  expect(m.estado.falas.slice(2).join(' ')).toMatch(/Próxima: versão 202\. Aguardando a sua confirmação/)
  expect(m.estado.falas.slice(2).join(' ')).toMatch(/Versão 201 finalizada\./)
  await m.fim()
})

test('voz: comando fixo, texto só por variável, desligar cala e outro chat não repete', async ($, on) => {
  const m = await montar($, on, {}, { gravado: { ...CONFIRMA, controles: true } })
  await m.relogio.advance(5_000)
  m.estado.prompts!.set('v201.md', pedido('v201', 'segredo $(calc)', AGORA))
  await m.relogio.advance(15_000)
  expect(m.estado.falas).toEqual(['Um prompt novo aguarda a sua escolha: versão 201.'])
  const [comando] = m.estado.comandos
  expect(comando![0]).toBe('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe')
  expect(comando!.join(' ')).not.toMatch(/201|segredo|calc|http/)
  // Etapa já registrada por outro chat.
  const falas = m.gravado.falas as Record<string, number>
  expect(Object.keys(falas).length).toBe(1)
  await m.ui.press({ key: 'voz' })
  expect(m.gravado.voz).toBe(false)
  m.estado.prompts!.set('v202.md', pedido('v202', 'x', AGORA + 15_000))
  await m.relogio.advance(15_000)
  expect(m.estado.falas.length).toBe(1)
  m.estado.vozQuebrada = true
  await m.ui.press({ key: 'voz' })
  await m.relogio.advance(1_000)
  expect(m.estado.falas.at(-1)).toBe('Avisos por voz ligados.')
  expect(m.estado.toasts.filter((t: string) => /^Avisos por voz indisponíveis/.test(t)).length).toBe(1)
  await m.fim()
})

test('sem pastas.json, o projeto é a pasta do chat e as leituras ficam dentro dela', async ($, on) => {
  const { estado } = mundo(on, exemplo(), null)
  estado.lidas = new Map([['v161.leitura.md', leitura('conferido')]])
  estado.raiz = 'C:\\Projetos\\Loja\\relatorios_execucoes'
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(estado.titulos).toEqual(['YPanel · Loja'])
  expect(estado.leituras).toContain(`${LEITURAS}\\v161.leitura.md`)
  await ui.unmount()
})

test('"leituras" no pastas.json: pasta comum, com uma subpasta por projeto', async ($, on) => {
  const { estado } = mundo(on, exemplo(), [{ raiz: 'C:\\Projetos', leituras: 'D:\\leituras' }])
  await iniciar($)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(estado.consultas).toContain('D:\\leituras\\Loja')
  expect(estado.consultas).not.toContain(LEITURAS)
  await ui.unmount()
})
