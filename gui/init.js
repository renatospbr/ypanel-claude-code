// Tela do YPanel na lateral do OpenCode. CommonJS e sem compilar, como os painéis que já vêm no aplicativo.
const plugin = require('@opencode/plugin')
const bruto = require('@opencode/ui')
const R = require('./regras.js')
const I = require('./idiomas.js')

const { TEMA, AZUL, LARANJA, VERDE, VERMELHO, VIOLETA, AMARELO, BRANCO } = R
// As peças da tela com os textos traduzidos na saída: só o que a pessoa vê ou ouve muda de idioma.
const traduzidos = props => {
  if (I.idiomaAtual() === 'pt' || !props) return props
  const novas = { ...props }
  for (const k of ['label', 'help', 'placeholder']) if (typeof novas[k] === 'string') novas[k] = I.t(novas[k])
  return novas
}
const ui = {
  hex: c => bruto.hex(c),
  text: (conteudo, props) => bruto.text(I.t(conteudo), traduzidos(props)),
  row: (props, filhos) => bruto.row(traduzidos(props), filhos),
  col: (props, filhos) => bruto.col(traduzidos(props), filhos),
  video: props => bruto.video(traduzidos(props)),
  image: (props, reserva) => bruto.image(traduzidos(props), reserva),
  field: props => bruto.field(traduzidos(props)),
}
const LIMITE_LOTE = 10
// Sem pesquisa nem outra data, a lista mostra só as mais novas; os contadores valem para todas.
const NA_LISTA = 5
// A confirmação que acaba de chegar fica à vista por 5 segundos; depois, só na caixa, que abre com o clique.
const RECEM = 5000
// Por quanto tempo aparecem "concluído ✓" e "leitura gravada ✓".
const LEITURA_BREVE = 60000
const BREVE = 20000
const PAINEL = 'relatorios'
const SEGUNDOS = 10
const HISTORICO_POR_VEZ = 6
// "v31 adendo 1" vira "v31" e "adendo 1".
const partida = versao => [versao.split(' ', 1)[0], versao.split(' ').slice(1).join(' ')]
const LIMITE_TELA = 90000
const LIMITE_TELA_LEITURA = 30000
const LEITURA_ANTIGA = 15 * 60000
const PADRAO = {
  compacto: true, avisar: true, avisosCards: true, animacoes: true, permissao: true, vscode: true, leitura: true, soAbertos: false, cientes: [], automaticos: {}, idioma: 'windows', idiomaWindows: '', audio: { quem: 'feminina', ritmo: 'normal' }, repetir: true, gravada: true, vozCiente: [],
  confirmar: true, fila: true, git: true, skin: 'C',
}
// Estas o serviço também obedece: quem guarda e responde por elas é ele.
const DO_SERVICO = ['confirmar', 'fila', 'git']
// Cada conversa tem as suas; idioma, som, voz e repetição valem em todas.
const DO_CHAT = ['compacto', 'avisar', 'avisosCards', 'animacoes', 'permissao', 'vscode', 'leitura', 'soAbertos']
const LIMITE_CONVERSAS = 200

const cores = {}
const cor = hex => cores[hex] || (cores[hex] = ui.hex(hex))
// O aplicativo só quebra a linha comprida quando isto é pedido.
const quebra = { wrap: true, shrink: true, minW: 0 }
// O que cada chave dos Controles faz, no espaço fixo no fim da tela.
const EXPLICA = {
  permissao: 'Ligada, prompt novo abre um card e espera a sua escolha. Desligada, ele só aparece na lista, e o automático deste chat não funciona.',
  confirmar: 'Ligada, o Executar pede confirmação. Desligada, um clique já envia. O automático envia após 10 s o que tem etiqueta azul, nos dois casos.',
  fila: 'Ligada, Executar todos envia um depois do outro, cada um após o relatório do anterior. Desligada, vale um prompt por vez.',
  semConfirmacao: 'Ligada, prompt novo executa sem o seu clique. Atenção: qualquer programa que grave um prompt válido na pasta prompts inicia uma execução.',
  vscode: 'Mostra o que está em execução no VS Code. Não muda a execução, só o que aparece aqui.',
  automatico: 'Ligado, cada prompt novo com etiqueta azul executa sozinho nesta conversa após 10 s. Não muda o das outras. Pausar e Cancelar também valem só aqui.',
  trava: 'Vale para todo o projeto, nos três programas. Ligada, só um chat por vez fica com o automático ativo; os outros esperam. O clique em Executar não depende dela.',
  modo: 'O modo automático só pode ser ligado com "Permitir que o YPanel execute" ligada.',
  leitura: 'Mostra se cada relatório já foi lido e conferido.',
  quemLe: 'Só o escolhido lê este projeto. OpenCode usa o modelo desta conversa; Claude, o do chat com a leitura ligada.',
  leituraAuto: 'Com o painel aberto, lê cada relatório novo, até o de outro programa, com o modelo da conversa. Dois chats nunca leem a mesma versão.',
  soAbertos: 'Esconde os relatórios já fechados. Ficam só os em aberto e os reabertos.',
  compacto: 'Linhas menores, para caber mais na tela. Desligado, volta o desenho maior.',
  avisar: 'Mostra um aviso rápido na tela quando chega novidade, como um relatório novo.',
  avisosCards: 'Avisa na tela quando um prompt espera a sua escolha. Depende de Avisos na tela.',
  som: 'Fala em voz alta cada etapa do ciclo: prompt, execução, leitura e fechamento. Vale em todos os chats, como o alto-falante no topo.',
  repetir: 'Enquanto o programa pedido não abre, a voz lembra a cada 3 minutos, mais baixo. Vale em todos os chats.',
  quemFala: 'Vozes que já vêm no Windows, no idioma do painel, sem internet. Valem em todos os chats.',
  ritmo: 'A velocidade da fala, em todos os chats.',
  gravada: 'A gravação não fala o número da versão.',
  ouvir: 'Fala uma frase com a voz e o ritmo escolhidos, mesmo com o som desligado.',
  git: 'Em projeto novo, guarda no git deste computador só os arquivos que o relatório da versão cita. Não envia ao GitHub. Vale para todo o projeto.',
  animacoes: 'Movimento dos ícones, das bolinhas e das setinhas. Desligadas, eles ficam parados.',
  pausar: 'O painel procura novidades a cada 10 s. Pausada, ele não muda até você retomar.',
}
// Os vídeos da Ajuda: arquivo em videos/<idioma>/, ícone, nome e cor. O mesmo conteúdo vai no YPanel do Claude Code.
const VIDEOS = [
  ['completo', '🎬', 'Vídeo completo', AMARELO],
  ['comecar', '🚀', 'Começar', AMARELO],
  ['tela-principal', '🖥️', 'Tela principal', AZUL.texto],
  ['bloco-execucao', '▶️', 'Execução', AZUL.texto],
  ['bloco-leitura', '📖', 'Leitura', LARANJA.texto],
  ['bloco-revezamento', '🔁', 'Modo Revezamento', '#5EEAD4'],
  ['bloco-audio', '🔊', 'Áudio', VIOLETA.texto],
  ['bloco-avisos-e-tela', '🔔', 'Avisos e tela', VERDE.texto],
  ['bloco-backup', '💾', 'Backup', '#7DD3FC'],
]
const PERGUNTA_DOS_VIDEOS = 'Qual vídeo você quer ver?'
// Os blocos dos Controles: fundo do cabeçalho, moldura, letra, ícone e a frase da direita.
const BLOCOS = {
  Execução: { fundo: '#1A2D52', borda: AZUL.borda, letra: AZUL.texto, icone: 'execucao' },
  Leitura: { fundo: '#38281F', borda: LARANJA.borda, letra: LARANJA.texto, icone: 'leitura' },
  'Modo Revezamento': { fundo: '#12343A', borda: '#14B8A6', letra: '#5EEAD4', icone: 'revezamento' },
  Áudio: { fundo: '#2B2650', borda: VIOLETA.borda, letra: VIOLETA.texto, icone: 'audio' },
  'Avisos e tela': { fundo: '#173529', borda: '#22C55E', letra: VERDE.texto, icone: 'avisos' },
  Backup: { fundo: '#12304A', borda: '#0EA5E9', letra: '#7DD3FC', icone: 'backup' },
}
// Os desenhos da tela principal; a mesma lista está no YPanel do Claude Code. Valem em todas as conversas.
const SKINS = [
  ['C', 'Linha do tempo', 'Números no topo e o caminho de cada versão. É a padrão.'],
  ['A', 'Organizada', 'Tudo à vista, numa lista só.'],
  ['B', 'Abas', 'Uma lista por vez, com a etapa de agora acesa.'],
  ['D', 'Colunas', 'Cada versão anda de uma etapa para a outra.'],
  ['E', 'Foco', 'O que acontece agora; o resto abre com um clique.'],
  ['classica', 'Original', 'O desenho de antes, com todos os detalhes.'],
]
// O resultado dos testes num selo que se lê de longe: fundo, letra e texto.
const SELO_TESTES = {
  'testes ok': ['#14532D', '#86EFAC', '✓ testes ok'],
  'falhas conhecidas': ['#4A3410', AMARELO, '! falhas conhecidas'],
  'sem número de teste': [TEMA.linha, TEMA.texto, 'sem teste'],
}
const ESTADO_DO_BACKUP = {
  'em dia': 'Em dia: cada mudança é copiada na hora.',
  conferindo: 'Conferindo e copiando os arquivos.',
  parado: 'Parado: o dispositivo escolhido não está pronto.',
  desligada: 'A Sincronia está desligada: nada está sendo copiado.',
}
const AVISO_DA_TROCA = 'A primeira cópia é completa e pode demorar. O dispositivo atual guarda o que já tem, mas para de ser atualizado.'
const PROGRAMAS = ['Claude Desktop', 'VS Code', 'OpenCode']
const ETAPA = { criar: 'Criar', executar: 'Executar', ler: 'Ler' }
// As cores do desenho aprovado do Modo Revezamento.
const REVEZA = { cartao: '#0C172B', borda: '#24406B', dentro: '#070E1C', campo: '#3A64A3', faixa: '#12306B', uso: '#0D2540', bordaUso: '#5FE3A1', rotulo: '#9DB0CF' }
const MODELOS_CLAUDE = [{ id: 'haiku', nome: 'Haiku' }, { id: 'sonnet', nome: 'Sonnet' }, { id: 'opus', nome: 'Opus' }]
const DEEPSEEK = { id: 'deepseek', nome: 'DeepSeek' }
// Quantos modelos do OpenCode aparecem por vez: ele pode ter centenas.
const MODELOS_NA_LISTA = 8
// O formulário "Montar outra combinação". id: o favorito em edição. aberta: o seletor aberto, como "criar|modelo".
const MONTAGEM = { id: '', nome: '', aberta: '', removendo: false, criar: 'Claude Desktop', executar: 'VS Code', ler: 'Claude Desktop' }
const REVEZAMENTO_ILEGIVEL = 'O Modo Revezamento está ilegível: ninguém executa nem lê até você escolher de novo.'
const FECHADOS_AO_ABRIR = ['Execução', 'Leitura', 'Modo Revezamento', 'Áudio', 'Avisos e tela', 'Backup']
const amostra = (quem) => `Olá! Esta é a voz ${quem} do YPanel. Vou avisar quando cada etapa começar e terminar: prompt, execução, leitura e ciclo fechado.`
// As mesmas frases de src/voz.ts.
const AVISO_GRAVADA = 'Usando a voz gravada. Para ouvir também o número da versão, instale a voz do Windows.'
const CAMINHO_DA_VOZ = 'Para instalar: Configurações > Hora e idioma > Fala > Gerenciar vozes > Adicionar vozes.'
const VOZ_ESPANHOLA = 'Na lista, escolha "Espanhol (Espanha)".'
const SEM_CONFIRMACAO = 'Sem confirmação: prompt novo roda sozinho em 10 s'
// Fica sempre à vista, junto da escolha da voz.
const VOZ_DE_IA = 'Voz gerada por inteligência artificial.'
const SO_AS_GRAVADAS = 'O aviso fala das vozes gravadas, não da voz do Windows.'
const SEM_LEITOR = 'Nenhuma conversa do Claude está com a leitura automática ligada neste projeto. Ligue numa delas ou escolha outro leitor, nos Controles.'
const texto = (conteudo, hex, props) => ui.text(conteudo, { size: 11, color: cor(hex), ...(!(props && (props.noWrap || props.truncate)) && quebra), ...props })
const forte = (conteudo, hex, props) => texto(conteudo, hex, { weight: 'semibold', ...props })
const so = lista => lista.filter(Boolean)
const linha = (filhos, props) => ui.row({ gap: 8, align: 'center', ...props }, so(filhos))
const pontas = (filhos, props) => linha(filhos, { w: 'full', justify: 'between', ...props })
const etiqueta = (fundo, conteudo) => ui.row({ fill: cor(fundo), radius: 4, px: 6, py: 1 }, [forte(conteudo, BRANCO, { noWrap: true })])
// Desenho de arquivo do próprio painel; se o aplicativo não o mostrar, fica o sinal em texto.
const desenho = (nome, w, h, sinal, label) => ui.image({ src: `desenhos/${nome}.svg`, w, h, fit: 'contain', label }, texto(sinal, TEMA.texto))
// Botões com cor própria: os do OpenCode seguem o tema dele e podiam sumir no fundo escuro.
// Todo botão confirma o clique: fica verde com ✓ enquanto a ação corre e mais um instante. Repetir o clique no meio não repete a ação.
const CONFIRMA_CLIQUE = 800
const clique = { id: '', hora: 0, correndo: new Set(), mudou: () => {}, agora: () => 0 }
const comSinal = (id, acao) => {
  if (clique.correndo.has(id)) return
  clique.correndo.add(id)
  Object.assign(clique, { id, hora: clique.agora() })
  clique.mudou()
  const fim = () => {
    clique.correndo.delete(id)
    if (clique.id === id) clique.hora = clique.agora()
  }
  try {
    const r = acao()
    Promise.resolve(r).then(fim, fim)
    return r
  } catch (e) {
    fim()
    throw e
  }
}
const botao = (key, conteudo, aoApertar, { tom = 'neutro', label = conteudo, w = 0, nome = conteudo } = {}) => {
  const id = `${key}|${nome}`
  const foi = clique.id === id
  const [alto, baixo, borda, letra] = R.TONS[foi ? 'clicado' : tom]
  const onPress = evento => comSinal(id, () => aoApertar(evento))
  return ui.row({
    key, role: 'button', label, focusable: true, cursor: 'pointer', onPress, px: 10, py: 3, radius: alto === baixo ? 6 : 12, ...(w > 0 && { w, justify: 'center' }),
    gradient: [cor(alto), cor(baixo)], angle: 180, border: cor(borda), hover: cor(borda),
  }, foi && typeof nome === 'string' ? [forte('✓ ', letra, { noWrap: true }), forte(nome, letra, { noWrap: true })]
    : [typeof conteudo === 'string' ? forte(conteudo, letra, { noWrap: true }) : conteudo])
}

// Os ícones do topo que já vêm desenhados como botão.
const icone = (key, label, aoApertar, filho) => ui.row({
  key, role: 'button', label, focusable: true, cursor: 'pointer', radius: 11, onPress: evento => comSinal(key, () => aoApertar(evento)),
  ...(clique.id === key && { w: 38, h: 22, align: 'center', justify: 'center', gradient: [cor(R.TONS.clicado[0]), cor(R.TONS.clicado[1])], angle: 180, border: cor(R.TONS.clicado[2]) }),
}, [clique.id === key ? forte('✓', R.TONS.clicado[3], { noWrap: true }) : filho])

module.exports = plugin.defineWindow(ctx => {
  const Layout = ctx.GetService('Layout')
  const Server = ctx.GetService('Server')
  const System = ctx.GetService('System')
  const App = ctx.GetService('App')
  const avisos = ctx.GetService('Toast')
  const Toast = {
    Info: (texto, detalhe) => (detalhe === undefined ? avisos.Info(I.t(texto)) : avisos.Info(I.t(texto), I.t(detalhe))),
    Error: (texto, detalhe) => avisos.Error(I.t(texto), I.t(detalhe)),
  }
  const Sessions = ctx.GetService('Sessions')
  const vistos = ctx.GetService('Store').Value('vistos', {})
  const voz = ctx.GetService('Store').Value('voz', true)
  const opcoes = ctx.GetService('Store').Value('opcoes', {})
  const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v)
  /** @type {{ dir: string, sessao: string } | null} */
  let atual = null
  // Uma entrada por pasta de chat, para nunca misturar projetos.
  const telas = {}
  // As escolhas da conversa à vista. As antigas, que eram de todas, só são lidas. Ilegível: as chaves no padrão e o automático desligado.
  const daConversa = () => {
    const { conversas } = opcoes.Get()
    const c = objeto(conversas) && atual ? conversas[atual.sessao] : undefined
    if (objeto(c) && objeto(c.chaves) && objeto(c.automatico)) return c
    const legivel = (conversas === undefined || objeto(conversas)) && c === undefined
    return { chaves: legivel ? opcoes.Get() : {}, automatico: {} }
  }
  const opcao = nome => {
    const daqui = !atual ? {} : DO_CHAT.includes(nome) ? daConversa().chaves : DO_SERVICO.includes(nome) ? (telas[atual.dir] || {}).escolhas : {}
    return { ...PADRAO, ...(DO_CHAT.includes(nome) || DO_SERVICO.includes(nome) ? {} : opcoes.Get()), ...daqui }[nome]
  }
  const gravarConversa = nova => {
    const { conversas } = opcoes.Get()
    const todas = { ...(objeto(conversas) ? conversas : {}), [atual.sessao]: { ...nova, usado: System.Now() } }
    const novas = Object.fromEntries(Object.entries(todas).sort(([, a], [, b]) => b.usado - a.usado).slice(0, LIMITE_CONVERSAS))
    opcoes.Set({ ...opcoes.Get(), conversas: novas })
  }
  const escolher = (nome, valor) => {
    if (!DO_CHAT.includes(nome) || !atual) return opcoes.Set({ ...opcoes.Get(), [nome]: valor })
    const c = daConversa()
    const chaves = Object.fromEntries(DO_CHAT.filter(k => typeof c.chaves[k] === 'boolean').map(k => [k, c.chaves[k]]))
    gravarConversa({ chaves: { ...chaves, [nome]: valor }, automatico: c.automatico })
  }
  // Primeira vez desta conversa na 0.49.0. A que já existia parte do que valia para todas; a nova, do padrão.
  const nascer = existia => {
    const velhas = opcoes.Get()
    if (velhas.conversas !== undefined && (!objeto(velhas.conversas) || velhas.conversas[atual.sessao] !== undefined)) return
    const base = existia ? velhas : PADRAO
    const auto = objeto(velhas.automaticos) ? velhas.automaticos[atual.dir] : null
    const { sessao, ...estado } = auto || {}
    gravarConversa({ chaves: Object.fromEntries(DO_CHAT.filter(k => typeof base[k] === 'boolean').map(k => [k, base[k]])), automatico: sessao === atual.sessao ? { [atual.dir]: estado } : {} })
  }
  // Escolha fixa, ou "windows": o idioma em que o Windows aparece, guardado na última vez que o serviço informou.
  const acertarIdioma = () => {
    const escolha = opcao('idioma')
    I.usarIdioma(I.IDIOMAS.some(([id]) => id === escolha) ? escolha : I.idiomaDe(opcao('idiomaWindows')))
  }
  acertarIdioma()
  // O último estado do Modo automático desta conversa. Fica no aplicativo, nunca na pasta do projeto: arquivo de projeto não liga nada.
  const guardarAutomatico = (dir, estado) => {
    const c = daConversa()
    const { [dir]: antes, ...outros } = c.automatico
    if (JSON.stringify(antes) !== JSON.stringify(estado)) gravarConversa({ ...c, automatico: estado ? { ...outros, [dir]: estado } : outros })
  }
  const mudou = ctx.CreateSignal()
  const busca = ctx.CreateEditor('')
  const nomeDoFavorito = ctx.CreateEditor('')
  const procuraModelo = ctx.CreateEditor('')

  const telaDe = pasta => telas[pasta] || (telas[pasta] = { projeto: null, erro: '', verificado: 0, pedido: 0, aberto: '', lido: null, leituraEm: 0, leitura: null, prompts: null, git: null, pergunta: null, enviando: false, sessoes: [], controles: false, videos: false, versao: '', adiados: [], dispensados: [], historicoEm: 0, contaAte: 0, escolhas: null, travando: '', revezamento: null, refazendo: false })
  const rotulos = {}
  let periodo = 'recentes'
  let escolhendo = false
  let trocandoIdioma = false
  let trocandoSkin = false
  let buscando = false
  let aba = 'execucoes'
  let secoes = []
  let parado = false
  let fim = false

  const chamar = async (pasta, metodo, entrada) => {
    const r = await Server.RpcAsync('ypanel', metodo, entrada, { directory: pasta })
    if (!r.ok) throw new Error(r.error || `o serviço do YPanel respondeu ${r.status}`)
    // A API HTTP embrulha a resposta em "output"; o guia mostra o valor direto. Aceita as duas formas.
    const valor = r.json && r.json.output !== undefined ? r.json.output : r.json
    if (!valor) throw new Error('o serviço do YPanel respondeu vazio')
    return valor
  }

  // Na primeira leitura tudo parece novo: só as marcas da lista avisam.
  const avisar = (tela, projeto, prompts) => {
    if (!tela.projeto || !opcao('avisar')) return
    const chegaram = projeto.itens.filter(i => !tela.projeto.itens.some(a => a.nome === i.nome && a.mtimeMs === i.mtimeMs))
    if (chegaram.length > 0) Toast.Info(`${I.cru(projeto.rotulo)}: relatório novo (${nomes(chegaram.slice(0, 3))}${chegaram.length > 3 ? '…' : ''})`)
    if (!prompts || !tela.prompts || !opcao('avisosCards') || !opcao('permissao')) return
    if (prompts.contagem && !tela.prompts.contagem) Toast.Info(`${nomes(prompts.contagem.itens)} vai executar sozinho`, 'Para impedir: Cancelar, no YPanel.')
    const novos = prompts.pendentes.filter(p => p.cabe && (!sozinho(prompts) || deOutro(p)) && !tela.prompts.pendentes.some(a => a.cabe && marcaDe(a) === marcaDe(p)))
    if (novos.length > 0) Toast.Info(`${nomes(novos)} ${novos.length === 1 ? 'espera' : 'esperam'} a sua escolha no YPanel`)
  }

  const atualizar = async pasta => {
    const tela = telaDe(pasta)
    // Marcado antes de esperar: a próxima volta do relógio não repete o pedido.
    tela.pedido = System.Now()
    const pedida = atual && atual.dir === pasta ? atual.sessao : ''
    try {
      const sessao = pedida ? Sessions.Get(pedida) : null
      const { erro, projeto, prompts, git, fala, sons, suave, sessoes, versao, leitura, revezamento, backup, decisoes, respondidas, paradas, idioma, escolhas } = await chamar(pasta, 'painel', { trabalhando: !!sessao && sessao.busy, repetir: opcao('repetir'), ...(sessao && { sessao: pedida }) })
      // A pessoa já está em outra conversa desta pasta: a resposta atrasada não troca a tela dela.
      if (pedida && atual && atual.dir === pasta && atual.sessao !== pedida) {
        tela.pedido = 0
        return
      }
      if (idioma && idioma !== opcao('idiomaWindows')) escolher('idiomaWindows', idioma)
      acertarIdioma()
      if (escolhas) {
        tela.escolhas = Object.fromEntries(DO_SERVICO.map(k => [k, escolhas[k]]))
        if (pedida && atual && atual.sessao === pedida) nascer(escolhas.existia)
      }
      if (!erro) avisar(tela, projeto, prompts)
      if (!erro) notarConfirmadas(tela, respondidas || [])
      Object.assign(tela, erro ? { erro } : { erro, projeto, prompts, git, sessoes, leitura, revezamento, backup, decisoes: decisoes || [], respondidas: respondidas || [], paradas: paradas || [], contaAte: prompts && prompts.contagem ? System.Now() + prompts.contagem.falta : 0 }, { versao: versao || '', verificado: System.Now() })
      if (fala) dizer(pasta, fala, sons, false, suave)
      if (!erro && prompts && !prompts.erro && atual && atual.sessao === pedida) lembrarAutomatico(pasta, tela)
      // A leitura chegou com a versão aberta: aparece sem precisar voltar.
      const naTela = !erro && tela.lido && projeto.itens.find(i => i.nome === tela.aberto)
      if (naTela && leituraEm(naTela) !== tela.leituraEm) await abrir(pasta, projeto.pasta, naTela)
    } catch (e) {
      tela.erro = e instanceof Error ? e.message : String(e)
    }
    mudou.Fire()
  }

  // Serviço novo (aplicativo reaberto ou painel atualizado) começa desligado: volta como estava, uma tentativa só, com a mesma conversa aberta.
  const lembrarAutomatico = (dir, tela) => {
    const { automatico } = tela.prompts
    if (automatico) {
      tela.tentou = false
      return guardarAutomatico(dir, { desde: automatico.desde, pausado: !!automatico.pausado, ...(automatico.semConfirmacao && { semConfirmacao: automatico.semConfirmacao }) })
    }
    const salvo = daConversa().automatico[dir]
    if (!objeto(salvo) || tela.tentou || tela.enviando || !opcao('permissao') || atual.dir !== dir) return
    tela.tentou = true
    void pedir(dir, { acao: 'ligar', pausado: salvo.pausado !== false, ...(typeof salvo.desde === 'number' && { desde: salvo.desde }), ...(typeof salvo.semConfirmacao === 'number' && { semConfirmacao: salvo.semConfirmacao }) })
  }
  // Sem a permissão, "Processar sem confirmação" não sobra ligada nesta conversa; a das outras não muda.
  const voltarAConfirmar = () => {
    const c = daConversa()
    if (Object.values(c.automatico).some(a => a && a.semConfirmacao)) gravarConversa({ ...c, automatico: Object.fromEntries(Object.entries(c.automatico).map(([d, { semConfirmacao: _, ...a }]) => [d, a])) })
  }

  // Uma frase de cada vez: uma nova chamada cortaria a anterior no meio.
  let falando = Promise.resolve()
  // A faixa da voz: "falta", "gravada" ou "falha", com o motivo. Vazio: a voz do Windows fala.
  let faixaVoz = { tipo: '', erro: '' }
  // Os idiomas em que a pessoa já dispensou o aviso; vale até a voz do Windows voltar.
  const cientesDaVoz = () => (Array.isArray(opcao('vozCiente')) ? opcao('vozCiente') : [])
  // Escolha ilegível conta como ligada.
  const usaGravada = () => opcao('gravada') !== false
  // sempre: o teste da voz, pedido no botão, fala mesmo com o som desligado.
  const dizer = (dir, texto, sons, sempre = false, suave = false) => {
    if (!sempre && !voz.Get()) return
    falando = falando.then(async () => {
      if (!sempre && !voz.Get()) return
      const idioma = I.idiomaAtual()
      const { erro, falta, gravada, calada } = await chamar(dir, 'voz', { acao: 'falar', texto: I.t(texto), idioma, suave, sons: usaGravada() ? sons : [], ...opcao('audio') })
      // Cortada no meio, ou já em outro idioma: não diz nada sobre a voz daqui.
      if (calada || idioma !== I.idiomaAtual()) return
      const antes = faixaVoz.tipo
      faixaVoz = { tipo: falta ? 'falta' : gravada ? 'gravada' : erro ? 'falha' : '', erro: erro || '' }
      if (!faixaVoz.tipo && cientesDaVoz().includes(idioma)) escolher('vozCiente', cientesDaVoz().filter(i => i !== idioma))
      if (faixaVoz.tipo !== antes) mudou.Fire()
    }).catch(() => undefined)
  }
  const testarVoz = dir => () => dizer(dir, amostra(opcao('audio').quem), ['amostra'], true)
  const configurarVoz = dir => async () => {
    const { erro } = await chamar(dir, 'voz', { acao: 'configurar' }).catch(e => ({ erro: e.message }))
    if (erro) Toast.Error('Não foi feito', erro)
  }
  const abrirVideo = video => async () => {
    const { erro } = await chamar(atual.dir, 'voz', { acao: 'video', video: `${I.idiomaAtual()}/${video}` }).catch(e => ({ erro: e.message }))
    if (erro) Toast.Error('Não foi feito', erro)
  }
  const dispensarVoz = () => {
    // A falha do Windows ao falar não é falta de voz: dispensada, volta se acontecer de novo depois de uma fala certa.
    if (faixaVoz.tipo === 'falha') faixaVoz = { tipo: 'dispensada', erro: '' }
    else escolher('vozCiente', [...cientesDaVoz().filter(i => i !== I.idiomaAtual()), I.idiomaAtual()])
    mudou.Fire()
  }
  const mudarGravada = () => {
    escolher('gravada', !usaGravada())
    // O aviso era da escolha anterior: a próxima fala diz qual vale.
    faixaVoz = { tipo: '', erro: '' }
  }
  const mudarSom = dir => () => {
    voz.Set(!voz.Get())
    if (voz.Get()) dizer(dir, 'Som ligado.', ['som-ligado'])
    else chamar(dir, 'voz', { acao: 'calar' }).catch(() => undefined)
  }
  const mudarIdioma = (dir, qual) => () => {
    escolher('idioma', qual)
    acertarIdioma()
    trocandoIdioma = false
    // O aviso de voz que falta era do outro idioma.
    faixaVoz = { tipo: '', erro: '' }
    mudou.Fire()
    dizer(dir, 'Idioma alterado.', ['idioma-alterado'])
  }
  const mudarAudio = (dir, novo) => () => {
    escolher('audio', { ...opcao('audio'), ...novo })
    testarVoz(dir)()
  }

  // O nome de outro chat chega do serviço entre marcas invisíveis, para não ser traduzido.
  const protegido = conteudo => (I.idiomaAtual() === 'pt' ? conteudo.replaceAll('\u2063', '') : conteudo)
  // Só estes toques mudam alguma coisa, e o servidor confere cada um de novo no disco.
  const pedir = async (dir, pedido, metodo = 'pedir') => {
    const tela = telaDe(dir)
    if (tela.enviando) return
    tela.enviando = true
    tela.pergunta = null
    mudou.Fire()
    try {
      const { erro } = await chamar(dir, metodo, { ...(atual && atual.dir === dir && { sessao: atual.sessao }), ...pedido })
      if (erro) Toast.Error('Não foi feito', erro)
      else if (pedido.acao === 'manual') guardarAutomatico(dir)
    } catch (e) {
      Toast.Error('Não foi feito', e instanceof Error ? e.message : String(e))
    }
    tela.enviando = false
    await atualizar(dir)
  }

  const marcar = itens => {
    const novo = { ...vistos.Get() }
    for (const { pasta, item } of itens) novo[R.chave(pasta, item.nome)] = item.mtimeMs
    vistos.Set(novo)
  }

  const leituraEm = item => (item.leitura ? item.leitura.mtimeMs : 0)
  const abrir = async (dir, pasta, item) => {
    const tela = telaDe(dir)
    if (tela.aberto !== item.nome) tela.lido = null
    tela.aberto = item.nome
    tela.leituraEm = leituraEm(item)
    mudou.Fire()
    const lido = await chamar(dir, 'abrir', { nome: item.nome }).catch(e => ({ erro: e.message }))
    // A pessoa já voltou ou abriu outro: a resposta atrasada não troca a tela.
    if (tela.aberto !== item.nome) return
    tela.lido = lido
    // Só conta como visto o que abriu de fato.
    if (!lido.erro) marcar([{ pasta, item }])
    mudou.Fire()
  }

  const copiar = (conteudo, cortado, qual) => {
    System.CopyText(conteudo)
    Toast.Info(cortado ? `${qual}, só o começo: o arquivo é grande demais` : qual)
  }

  // ---- Peças da tela ----
  const cartao = (borda, filhos, props) => {
    const compacta = opcao('compacto')
    return ui.col({
      w: 'full', gap: compacta ? 3 : 8, px: compacta ? 8 : 12, py: compacta ? 6 : 10, radius: 6, fill: cor(TEMA.cartao), border: cor(borda), ...props,
    }, so(filhos))
  }
  const titulo = conteudo => forte(conteudo, TEMA.suave)
  const animado = (loop, filhos) => ui.row({ align: 'center', ...(opcao('animacoes') && { loop }) }, filhos)
  // O nome pisca até o clique, para mostrar onde clicar.
  const chamada = (key, nome, onPress, label = nome) => botao(key, animado('blink:1.6:0.25:essential', [forte(nome, R.TONS.chamada[3], { noWrap: true })]), onPress, { tom: 'chamada', label, nome })
  // Em 3D, com um efeito de tempos em tempos. O vídeo repete sozinho e sem som; enquanto carrega, ou se falhar, fica o desenho parado.
  const emMovimento = (nome, w, h, sinal, label) => (opcao('animacoes') && !App.ReducedMotion()
    ? ui.video({ key: `desenho-${nome}`, src: `desenhos/${nome}.mp4`, poster: `desenhos/${nome}.svg`, w, h, fit: 'contain', label })
    : desenho(nome, w, h, sinal, label))
  const logo = () => emMovimento('logo', 30, 30, '▣', 'YPanel')
  const holofote = () => emMovimento('botao-videos', 38, 24, '▶', 'Vídeos de ajuda')
  const olhar = visto => linha([
    desenho(visto ? 'olho-aberto' : 'olho-fechado', 16, 16, visto ? '◉' : '○', visto ? 'Olho aberto' : 'Olho fechado'),
    visto ? texto('visto', TEMA.suave, { noWrap: true }) : forte('não visto', AMARELO, { noWrap: true }),
  ], { gap: 4 })
  const nomes = itens => itens.map(i => i.titulo).join(', ')
  const curtos = itens => itens.map(({ nome, sha }) => ({ nome, sha }))
  const sozinho = prompts => !!prompts && !!prompts.automatico && prompts.automatico.aqui && !prompts.automatico.pausado
  // A etiqueta pede o Claude: aqui, só com o clique e a confirmação da pessoa.
  const deOutro = p => p.para === 'claude'
  const avisoDeOutro = itens => {
    const alheios = itens.filter(deOutro)
    return alheios.length > 0 && texto(`Atenção: a etiqueta pede o Claude, e aqui quem executa é o modelo desta conversa: ${nomes(alheios)}.`, AMARELO)
  }
  const marcaDe = p => `${p.nome}|${p.sha}|${p.estado}`

  const ciclo = passo => linha(R.PASSOS.map((nome, i) => {
    const deles = nome === 'Leitura' ? LARANJA : nome === 'Fechado' ? VERDE : AZUL
    if (i === passo.atual)
      return etiqueta(passo.reaberto ? VERMELHO.faixa : deles.faixa, `${i === 3 ? '✓' : passo.reaberto ? '✗' : '●'} ${nome}`)
    if (i === 0 && passo.semPrompt) return texto('sem prompt', TEMA.suave, { noWrap: true, size: 10 })
    return texto(`${i < passo.atual ? '✓' : '○'} ${nome}`, i < passo.atual ? deles.texto : TEMA.suave, { noWrap: true })
  }), { wrap: true })

  const avisosDaLeitura = tela => (!tela.leitura ? [] : [
    tela.leitura.semLeitor && texto(SEM_LEITOR, AMARELO),
    tela.leitura.aviso !== '' && texto(tela.leitura.aviso, AMARELO),
  ])

  // Versão terminada que não fecha sozinha: diz o que fazer.
  // As decisões que esperam a pessoa e o déjà vu. Só as 3 mais novas; as outras aparecem conforme estas são resolvidas.
  const cartoesDeDecisao = (dir, tela) => {
    const lista = tela.decisoes || []
    return [
      ...lista.slice(0, 3).map(d => {
        const r = d.resposta
        const item = tela.projeto.itens.find(i => i.nome === d.nome)
        const agir = (acao, opcao) => () => pedir(dir, { acao, codigo: d.codigo, quando: d.quando, ...(opcao && { opcao }) }, 'decidir')
        const podeResponder = !r && opcao('permissao')
        return cartao(r ? VIOLETA.borda : AMARELO, [
          forte(`${r ? '🔁 Déjà vu' : '⏸ Esperando você'} · ${d.titulo}`, r ? VIOLETA.texto : AMARELO),
          texto(I.cru(d.pergunta), TEMA.texto),
          r && forte(r.chat ? `Você já respondeu às ${R.hora(r.quando)}, no chat ${I.cru(r.onde)}` : `Já resolvido às ${R.hora(r.quando)}, no relatório ${I.cru(r.onde)}`, VERDE.texto),
          r && texto(r.texto === 'resolvida por você' ? r.texto : I.cru(r.texto), TEMA.texto),
          !r && d.opcoes.length > 0 && texto(podeResponder ? 'O clique envia a resposta para este chat.' : 'Permitir que o YPanel execute está desligada: responda no chat.', TEMA.suave),
          linha([
            ...(podeResponder ? d.opcoes.map((o, i) => botao(`decisao-${i}|${d.codigo}`, I.cru(o), agir('responder', o), { tom: i === 0 ? 'principal' : 'neutro' })) : []),
            !r && botao(`decisao-resolvi|${d.codigo}`, 'Já resolvi', agir('resolvida')),
            r && botao(`decisao-entendi|${d.codigo}`, 'Entendi', agir('vista'), { tom: 'principal' }),
            r && botao(`decisao-reabrir|${d.codigo}`, 'Perguntar mesmo assim', agir('reabrir')),
            item && botao(`decisao-ver|${d.codigo}`, 'Ver o relatório', () => abrir(dir, tela.projeto.pasta, item)),
          ], { wrap: true }),
        ])
      }),
      lista.length > 3 && texto(`e mais ${lista.length - 3}`, TEMA.suave),
      // Confirmada em qualquer programa: aparece em todos por alguns segundos, sem botão.
      ...(tela.recem && System.Now() < tela.recem.ate ? tela.recem.lista : []).flatMap(confirmacao),
    ]
  }
  const confirmacao = r => [forte(confirmada(r), VERDE.texto), texto(I.cru(`${r.codigo}: ${r.opcao}`), TEMA.texto)]
  const caixaDasConfirmacoes = tela => {
    const lista = tela.respondidas || []
    return lista.length > 0 && cartao(TEMA.linha, [
      pontas([titulo(`CONFIRMAÇÕES · ${lista.length}`), botao('confirmacoes', tela.verConfirmacoes ? 'Fechar' : 'Ver', () => {
        tela.verConfirmacoes = !tela.verConfirmacoes
        mudou.Fire()
      }, { label: `${tela.verConfirmacoes ? 'Fechar' : 'Ver'} as confirmações` })]),
      ...(tela.verConfirmacoes ? lista.flatMap(confirmacao) : []),
    ])
  }
  // Na primeira leitura, tudo parece novo: nada aparece sozinho.
  const notarConfirmadas = (tela, respondidas) => {
    const novas = !tela.respondidas ? [] : respondidas.filter(r => System.Now() - r.quando < 60000 && !tela.respondidas.some(a => a.codigo === r.codigo && a.quando === r.quando))
    if (novas.length > 0) tela.recem = { lista: novas, ate: System.Now() + RECEM }
  }
  const horaDaConfirmada = ms => (R.numeroDoDia(ms) === R.numeroDoDia(System.Now()) ? R.hora(ms) : `${R.hora(ms)} (${R.dia(ms)})`)
  const confirmada = r => `✔ ${r.como === 'chat' ? 'Confirmada pelo chat' : r.como === 'painel' ? 'Confirmada pelo painel' : 'Já respondida'} às ${horaDaConfirmada(r.quando)}, no chat ${I.cru(r.chat || 'sem nome')}${r.por ? `, no ${r.por}` : ''}`

  // Os botões da decisão também na conversa, acima da caixa de mensagem. É a mesma decisão do painel: respondida em um lugar, trava nos outros.
  let conversa = null
  const verDecisoes = async dir => {
    const tela = telaDe(dir)
    tela.decididas = System.Now()
    const r = await chamar(dir, 'decisoes', {}).catch(() => null)
    if (!r || r.erro) return
    const novo = { decisoes: r.decisoes || [], respondidas: r.respondidas || [] }
    if (JSON.stringify(novo) === JSON.stringify({ decisoes: tela.decisoes || [], respondidas: tela.respondidas || [] })) return
    notarConfirmadas(tela, novo.respondidas)
    Object.assign(tela, novo)
    mudou.Fire()
  }
  const responderNaConversa = (dir, sessao, d, o) => async () => {
    const { erro } = await chamar(dir, 'decidir', { acao: 'responder', codigo: d.codigo, quando: d.quando, opcao: o, sessao }).catch(e => ({ erro: e instanceof Error ? e.message : String(e) }))
    if (erro) Toast.Error('Não foi feito', erro)
    await verDecisoes(dir)
  }
  const permiteEm = sessao => {
    const { conversas } = opcoes.Get()
    const c = objeto(conversas) ? conversas[sessao] : undefined
    return { ...PADRAO, ...(objeto(c) && objeto(c.chaves) ? c.chaves : {}) }.permissao
  }
  const naConversa = (dir, sessao) => {
    const tela = telaDe(dir)
    const abertas = (tela.decisoes || []).filter(d => !d.resposta && d.opcoes.length > 0).slice(0, 2)
    if (abertas.length === 0) return null
    return ui.col({ key: 'ypanel-na-conversa', w: 'full', gap: 4, px: 10, py: 6, radius: 8, fill: cor(TEMA.cartao), border: cor(AMARELO) }, so([
      ...abertas.map(d => linha([
        texto(I.cru(`⏸ ${d.titulo} · ${d.pergunta}`), AMARELO),
        ...(permiteEm(sessao) ? d.opcoes.map((o, i) => botao(`chat-${i}|${d.codigo}`, I.cru(o), responderNaConversa(dir, sessao, d, o), { tom: i === 0 ? 'principal' : 'neutro' }))
          : [texto('Permitir que o YPanel execute está desligada: responda no chat.', TEMA.suave)]),
      ], { wrap: true })),
    ]))
  }
  const cartaoDasParadas = tela => opcao('leitura') && (tela.paradas || []).length > 0 && cartao(AMARELO, tela.paradas.map(p => texto(p, AMARELO)))

  const recemLida = (item, agora) => !!item.leitura && agora >= item.leitura.mtimeMs && agora - item.leitura.mtimeMs < LEITURA_BREVE
  const situacaoDaLeitura = (item, tela, agora) => {
    const aqui = tela.leitura && tela.leitura.lendo
    if (aqui && aqui.nome === item.nome) return `lendo… · ${R.decorrido(agora - aqui.inicio)}`
    const lendo = tela.prompts && tela.prompts.lendo
    if (!lendo || !R.mesmaVersao(lendo.versao, item.titulo)) return 'aguardando leitura'
    return agora - lendo.mtimeMs > LEITURA_ANTIGA ? 'leitura pendente' : `lendo… · ${R.decorrido(agora - lendo.inicio)}`
  }

  const mudarModo = (dir, acao, sessao) => () => pedir(dir, { acao, ...(acao === 'ligar' && { sessao }) })

  let explicada = ''
  const explicar = (key, entrou) => {
    // A saída de uma linha pode chegar depois da entrada na outra.
    if (!entrou && explicada !== key) return
    explicada = entrou ? key : ''
    mudou.Fire()
  }
  const mostrarVideos = (tela, sim) => () => {
    tela.videos = sim
    mudou.Fire()
  }
  const opcaoDeVideo = (key, icone, nome, tom, onPress) => ui.row({
    key, role: 'button', label: nome, focusable: true, cursor: 'pointer', onPress,
    w: 'full', gap: 8, align: 'center', px: 10, py: 6, radius: 8, fill: cor(TEMA.fundo), border: cor(tom), hover: cor(TEMA.linha),
  }, [texto(icone, tom, { size: 14 }), forte(nome, tom, { size: 12 })])
  const cartaoDosVideos = tela => tela.videos && cartao(AMARELO, [
    forte(PERGUNTA_DOS_VIDEOS, TEMA.texto, { size: 13 }),
    ...VIDEOS.map(([id, icone, nome, tom]) => opcaoDeVideo(`video-${id}`, icone, nome, tom, abrirVideo(id))),
    texto('Abre no reprodutor do Windows, no idioma do painel.', TEMA.suave),
    botao('videos-sair', 'Sair', mostrarVideos(tela, false)),
  ])
  const corpo = (key, nome, direita, junto = false, letra = TEMA.texto) => ui.row({ key: `linha-${key}`, gap: junto ? 10 : 6, align: 'center', justify: junto ? 'start' : 'between', w: 'full', onHover: e => explicar(key, e.entered) }, [texto(nome, letra), linha(direita, { gap: 5 })])
  const chave = (key, nome, ligado, estados, aoApertar, padrao, junto, espera = false) => corpo(key, nome, [
    ligado !== padrao && botao(`restaurar-${key}`, 'Padrão', aoApertar, { label: `Restaurar o padrão: ${nome}` }),
    // O que o interruptor já mostra não se repete em palavra.
    (!junto || espera) && !/^((DES)?LIGAD[AO]S?|ATIVA|PAUSADA)$/.test(estados[ligado ? 0 : 1]) && forte(estados[ligado ? 0 : 1], AMARELO, { noWrap: true }),
    ui.row({ key, role: 'switch', focusable: true, cursor: 'pointer', label: `${ligado ? 'Desligar' : 'Ligar'}: ${nome}`, onPress: aoApertar }, [
      // Sem figura: a figura nova só aparecia no redesenho seguinte, e a chave ficava em branco.
      ui.row({ w: 36, h: 20, radius: 10, px: 3, align: 'center', justify: ligado ? 'end' : 'start', fill: cor(espera ? '#CA8A04' : ligado ? '#16A34A' : '#DC2626'), border: cor(espera ? '#FDE047' : ligado ? '#4ADE80' : '#FCA5A5') }, [
        ui.row({ w: 13, h: 13, radius: 6.5, fill: cor(BRANCO) }, []),
      ]),
    ]),
  ], junto)

  const cabecalho = (dir, tela) => {
    const auto = tela.prompts && tela.prompts.automatico
    return cartao(TEMA.linha, [
      pontas([
        linha([
          logo(),
          forte('YPanel', BRANCO, { size: 16, weight: 'bold', noWrap: true }),
          tela.versao !== '' && ui.row({ gradient: [cor(AZUL.faixa), cor(VIOLETA.faixa)], angle: 90, radius: 9, px: 7, py: 1, border: cor('#8FB4FF') }, [
            forte(`v${tela.versao}`, BRANCO, { size: 10, noWrap: true }),
          ]),
        ]),
        linha([
          // O desenho já é o botão inteiro, em relevo.
          icone('idioma', 'Escolher o idioma', () => {
            trocandoIdioma = !trocandoIdioma
            mudou.Fire()
          }, desenho('botao-idioma', 38, 22, 'Aa', 'Idioma')),
          icone('skins', 'Escolher o desenho da tela', () => {
            trocandoSkin = !trocandoSkin
            mudou.Fire()
          }, desenho('botao-skins', 38, 22, '▦', 'Skins')),
          botao('som', voz.Get() ? desenho('botao-som', 16, 16, '♪', 'Som') : desenho('botao-mudo', 16, 16, '×', 'Mudo'), mudarSom(dir), { label: voz.Get() ? 'Desligar o som' : 'Ligar o som', w: 38, tom: voz.Get() ? 'neutro' : 'perigo' }),
          botao('controles', desenho('botao-controles', 16, 16, '⚙', 'Controles'), mostrarControles(tela, true), { label: 'Abrir os controles', w: 38 }),
          auto && botao('pausar-automatico', auto.pausado ? desenho('botao-retomar', 16, 16, '▶', 'Retomar') : desenho('botao-pausar', 16, 16, '‖', 'Pausar'), () => pedir(dir, { acao: auto.pausado ? 'retomar' : 'pausar' }),
            { label: `${auto.pausado ? 'Retomar' : 'Pausar'} automático`, w: 38 }),
          icone('videos', 'Abrir os vídeos de ajuda', mostrarVideos(tela, !tela.videos), holofote()),
          // Os outros ícones já carregados, no canto vazio: sem isto o botão ficava em branco na primeira troca.
          ui.row({ w: 1, h: 1, clip: true }, ['botao-som', 'botao-mudo', 'botao-pausar', 'botao-retomar'].map(n => desenho(n, 16, 16, '', ''))),
        ], { gap: 4 }),
      ], { wrap: true }),
      // Segunda linha só fora do normal.
      auto && auto.pausado && linha([ui.row({ fill: cor(VERMELHO.faixa), radius: 9, px: 8, py: 1, gap: 5, align: 'center', border: cor(TEMA.suave) }, [
        ui.row({ w: 6, h: 6, radius: 3, fill: cor(BRANCO) }, []),
        forte('PAUSADO', BRANCO, { noWrap: true }),
      ])]),
      !auto && !opcao('permissao') && ui.row({ help: 'Os prompts aparecem na lista, sem card e sem botão de executar.' }, [texto('permissão desligada', AMARELO, { noWrap: true })]),
    ])
  }

  // Cada idioma aparece com o próprio nome, para a pessoa achar o dela mesmo numa tela que não entende.
  const cartaoDoIdioma = dir => trocandoIdioma && cartao(AZUL.borda, [
    forte('Idioma do painel', AZUL.texto, { size: 12 }),
    linha([['windows', `Igual ao Windows (${I.cru(I.IDIOMAS.find(([id]) => id === I.idiomaDe(opcao('idiomaWindows')))[1])})`], ...I.IDIOMAS.map(([id, nome]) => [id, I.cru(nome)])].map(([id, nome]) => {
      const vale = opcao('idioma') === id
      return botao(`idioma-${id}`, nome, mudarIdioma(dir, id), { tom: vale ? 'principal' : 'neutro', label: `${nome}${vale ? ' (escolhido)' : ''}` })
    }), { wrap: true }),
    texto('Prompts e relatórios ficam como foram escritos.', TEMA.suave),
  ])

  const skinAtual = () => (SKINS.find(([id]) => id === opcao('skin')) || SKINS[0])[0]
  const cartaoDasSkins = () => trocandoSkin && cartao(VIOLETA.borda, [
    forte('Desenho da tela', VIOLETA.texto, { size: 12 }),
    linha(SKINS.map(([id, nome]) => {
      const vale = id === skinAtual()
      return ui.col({
        key: `skin-${id}`, role: 'button', focusable: true, cursor: 'pointer', label: `${nome}${vale ? ' (escolhido)' : ''}`, align: 'center', gap: 3, px: 6, py: 5, radius: 8,
        fill: cor(vale ? BLOCOS.Áudio.fundo : TEMA.fundo), border: cor(vale ? VIOLETA.borda : TEMA.linha), hover: cor('#1B2740'),
        onPress: () => {
          escolher('skin', id)
          trocandoSkin = false
          mudou.Fire()
        },
      }, [desenho(`skin-${id.toLowerCase()}`, 72, 48, '▦', ''), texto(`${vale ? '✓ ' : ''}${nome}`, vale ? VIOLETA.texto : TEMA.texto, { noWrap: true })])
    }), { wrap: true, gap: 6 }),
    texto(SKINS.find(([id]) => id === skinAtual())[2], TEMA.suave),
  ])

  // O aviso completo fica à vista só até o primeiro "Entendi" de cada projeto.
  const avisoDoAutomatico = dir => opcao('cientes').includes(dir) ? [] : [
    forte('Automático ligado nesta conversa', TEMA.texto, { size: 12 }),
    texto('Todo prompt novo e válido, com etiqueta azul, gravado em relatorios_execucoes\\prompts deste projeto vai executar sozinho nesta conversa, 10 s depois de avisar.', TEMA.texto),
    texto('O OpenCode altera arquivos e roda comandos sem perguntar, a não ser que você tenha configurado permissões nele. Qualquer programa que grave nessa pasta pode iniciar uma execução.', AMARELO),
    texto('Para parar: Pausar ou esta mesma chave, aqui no topo. Ao fechar e abrir o OpenCode, esta conversa volta como estava.', TEMA.suave),
    linha([botao('entendi-automatico', 'Entendi', () => escolher('cientes', [...opcao('cientes'), dir]), { tom: 'principal' })]),
  ]

  // Logo abaixo do cabeçalho, sempre à vista: dentro dos Controles, a resposta saía da tela.
  const chaveDoAutomatico = (dir, tela, sessao) => {
    const auto = tela.prompts && tela.prompts.automatico
    const espera = !!auto && !auto.aqui
    return tela.prompts && (auto || opcao('permissao')) && [
      chave('automatico', 'Modo automático', !!auto,
        [espera ? 'EM ESPERA' : auto && auto.pausado ? 'PAUSADO' : 'LIGADO', 'DESLIGADO'], mudarModo(dir, auto ? 'manual' : 'ligar', sessao), !!auto, !tela.controles, espera), // no topo, ao lado do nome; nos Controles, alinhada com as outras
      ...(avisosDaTrava(dir, tela, sessao) || []),
      ...(auto && !auto.pausado && !espera ? avisoDoAutomatico(dir) : []),
    ]
  }
  const perguntarDaTrava = (tela, acao) => () => {
    tela.travando = acao
    mudou.Fire()
  }
  const mudarTrava = (dir, tela, acao) => () => {
    tela.travando = ''
    return pedir(dir, { acao: 'trava', nome: acao })
  }
  const confirmarNaTrava = (dir, tela, acao, conteudo, sim) => [
    texto(conteudo, TEMA.texto),
    linha([botao('trava-confirmar', sim, mudarTrava(dir, tela, acao), { tom: 'principal' }), botao('trava-desistir', 'Cancelar', perguntarDaTrava(tela, ''))], { wrap: true }),
  ]
  // A trava de segurança: quem segura a vez, quem espera e o que dá para fazer daqui.
  const foraExecutar = tela => (tela.revezamento ? tela.revezamento.foraExecutar : '')
  const trocarRevezamento = tela => botao('trocar-revezamento', 'Trocar', mostrarControles(tela, true, 'Modo Revezamento'), { label: 'Trocar quem faz cada etapa' })
  // O resumo de quem faz o quê, com o que ficaria parado por causa da escolha.
  const quemFaz = (r, etapa) => `${r[etapa]}${r.modelos && r.modelos[etapa] ? ` · ${r.modelos[etapa].nome}` : ''}`
  const resumoDoRevezamento = r => `Cria: ${quemFaz(r, 'criar')} → Executa: ${quemFaz(r, 'executar')} → Lê: ${quemFaz(r, 'ler')}`
  const modeloDeCriar = sim => () => pedir(atual.dir, { acao: 'modelo-de-criar', ligar: sim })
  const criandoAqui = r => [pontas([
    texto(r.modelos && r.modelos.criar ? `Este chat está criando com o ${r.modelos.criar.nome}.` : 'O modelo deste chat foi trocado para criar.', TEMA.suave),
    botao('criar-voltar', 'Voltar ao modelo do chat', modeloDeCriar(false)),
  ], { wrap: true })]
  // Três cartões em sequência: o modelo em destaque, o programa embaixo.
  const QUEM_FAZ = [['criar', 'CRIA', 'etapa-criar', '✎', BLOCOS.Áudio], ['executar', 'EXECUTA', 'bloco-execucao', '▶', BLOCOS.Execução], ['ler', 'LÊ', 'bloco-leitura', '☰', BLOCOS.Leitura]]
  const etapasDoRevezamento = (r, viva) => ui.row({ key: 'quem-faz', w: 'full', gap: 5, align: 'center' }, so(QUEM_FAZ.flatMap(([etapa, nome, figura, sinal, tom], i) => {
    const modelo = r.modelos && r.modelos[etapa]
    return [
      i > 0 && texto('›', TEMA.suave, { noWrap: true }),
      ui.col({ key: `quem-faz-${etapa}`, grow: 1, minW: 0, gap: 1, px: 8, py: 5, radius: 8, fill: cor(!viva || viva === etapa ? tom.fundo : TEMA.cartao), border: cor(viva === etapa ? BRANCO : tom.borda) }, so([
        ui.row({ gap: 5, align: 'center' }, so([desenho(figura, 14, 14, sinal, nome), forte(nome, tom.letra, { noWrap: true, size: 10 }), viva === etapa && forte('● agora', BRANCO, { noWrap: true, size: 10 })])),
        forte(I.cru(modelo ? modelo.nome : r[etapa]), TEMA.texto, { size: 13, truncate: true }),
        modelo && texto(r[etapa], TEMA.suave, { truncate: true }),
      ])),
    ]
  })))
  const cartaoDoRevezamento = (tela, comBotao, { viva, topo, pe } = {}) => {
    const r = tela.revezamento
    if (!r || !(r.ligado || r.ilegivel)) return null
    return cartao(BLOCOS['Modo Revezamento'].borda, [
      topo,
      r.ilegivel ? texto(REVEZAMENTO_ILEGIVEL, AMARELO) : etapasDoRevezamento(r, viva),
      ...(r.criando ? criandoAqui(r) : []),
      ...r.naoCombinam.map(t => texto(t, AMARELO)),
      pe,
      comBotao && (r.ilegivel || r.naoCombinam.length > 0) && linha([trocarRevezamento(tela)]),
    ])
  }
  const revezar = (dir, nome) => () => pedir(dir, { acao: 'revezamento', nome })
  const revezamentoIlegivel = (dir, tela) => {
    const refazendo = sim => () => {
      tela.refazendo = sim
      mudou.Fire()
    }
    return [
      texto(REVEZAMENTO_ILEGIVEL, AMARELO),
      ...(tela.refazendo ? [
        forte('As três escolhas voltam ao começo, e o modo fica desligado. Refazer?', TEMA.texto),
        linha([botao('confirmar-refazer', 'Refazer', revezar(dir, 'refazer'), { tom: 'principal' }), botao('desistir-refazer', 'Cancelar', refazendo(false))], { wrap: true }),
      ] : [linha([botao('refazer-revezamento', 'Escolher de novo', refazendo(true))])]),
    ]
  }
  // O Modo Revezamento, no desenho aprovado: favoritos em cima e a montagem de outra combinação embaixo.
  const codigoDe = (r, e) => (r.modelos && r.modelos[e] ? `${r.modelos[e].fornecedor || ''}/${r.modelos[e].id}` : '')
  const telaDoRevezamento = (dir, tela) => {
    const r = tela.revezamento
    const { lista, ilegivel } = r.favoritos
    const monta = tela.montagem || MONTAGEM
    const mexer = novo => {
      tela.montagem = { ...monta, ...novo }
      mudou.Fire()
    }
    const recomecar = (novo = {}) => {
      nomeDoFavorito.SetText(novo.nome || '')
      tela.montagem = { ...MONTAGEM, ...novo }
      mudou.Fire()
    }
    const guardar = (acao, favorito) => async () => {
      try {
        const { erro } = await chamar(dir, 'favoritos', { acao, favorito })
        if (erro) throw new Error(erro)
        recomecar()
      } catch (e) {
        Toast.Error('Favorito não gravado', e instanceof Error ? e.message : String(e))
      }
      await atualizar(dir)
    }
    const caixa = filhos => cartao(REVEZA.borda, filhos, { fill: cor(REVEZA.cartao), gap: 8, px: 12, py: 10, radius: 10 })
    const ehODaqui = f => r.ligado && !!r.favorito && r.favorito.id === f.id
    const igualAoDaqui = f => Object.keys(ETAPA).every(e => r[e] === f[e] && codigoDe(r, e) === codigoDe(f, e))
    const mudouDepois = lista.find(f => ehODaqui(f) && !igualAoDaqui(f))
    const cartaoDoFavorito = f => {
      const emUso = ehODaqui(f) && igualAoDaqui(f)
      return ui.col({ key: `favorito-${f.id}`, grow: 1, minW: 210, gap: 4, px: 12, py: 9, radius: 8, fill: cor(emUso ? REVEZA.uso : REVEZA.dentro), border: cor(emUso ? REVEZA.bordaUso : REVEZA.borda) }, [
        pontas([forte(I.cru(f.nome), TEMA.texto), ui.row({ key: `editar-${f.id}`, role: 'button', focusable: true, cursor: 'pointer', label: `Editar: ${I.cru(f.nome)}`, px: 4, onPress: () => recomecar(f) }, [texto('✎', REVEZA.rotulo)])]),
        ...Object.keys(ETAPA).map(e => ui.row({ gap: 8 }, [ui.row({ w: 64 }, [texto(ETAPA[e], REVEZA.rotulo)]), texto(quemFaz(f, e), TEMA.texto)])),
        linha([emUso
          ? ui.row({ px: 10, py: 3, radius: 6, fill: cor(R.TONS.emUso[0]) }, [forte('✓ Em uso', R.TONS.emUso[3], { noWrap: true })])
          : botao(`usar-${f.id}`, 'Usar', revezar(dir, f.id), { tom: 'usar', label: `Usar: ${I.cru(f.nome)}` })]),
      ])
    }
    const abrirSeletor = qual => async () => {
      procuraModelo.SetText('')
      mexer({ aberta: monta.aberta === qual ? '' : qual })
      if (!qual.endsWith('|modelo')) return
      const { modelos } = await chamar(dir, 'favoritos', { acao: 'modelos' }).catch(() => ({}))
      tela.modelos = modelos || []
      mudou.Fire()
    }
    const seletor = (qual, escolhido, nome) => ui.row({
      key: `abrir-${qual}`, role: 'button', focusable: true, cursor: 'pointer', label: `${nome}: ${escolhido}`, onPress: abrirSeletor(qual),
      grow: 1, minW: 90, gap: 4, px: 9, py: 5, radius: 6, align: 'center', justify: 'between', fill: cor(REVEZA.dentro), border: cor(monta.aberta === qual ? '#4F8BE8' : REVEZA.campo), hover: cor(REVEZA.borda),
    }, [texto(escolhido, TEMA.texto), texto('▼', TEMA.texto, { noWrap: true })])
    const opcoesDe = e => {
      const opcao = (key, nome, vale, novo) => botao(`${e}-${key}`, nome, () => mexer({ ...novo, aberta: '' }), { tom: vale ? 'principal' : 'neutro', label: `${ETAPA[e]}: ${nome}${vale ? ' (escolhido)' : ''}` })
      const comModelo = m => ({ modelos: { ...monta.modelos, [e]: m } })
      const doPrograma = monta[e] === 'OpenCode'
      if (monta.aberta === `${e}|programa`) return PROGRAMAS.map(p => opcao(p, p, monta[e] === p, { [e]: p, ...((p === 'OpenCode') !== doPrograma && comModelo()) }))
      const meu = codigoDe(monta, e)
      const todos = tela.modelos || []
      const termos = doPrograma ? procuraModelo.Text().toLowerCase().split(/\s+/).filter(Boolean) : []
      const achados = doPrograma ? todos.filter(m => termos.every(x => `${m.nome} ${m.fornecedor}`.toLowerCase().includes(x))) : MODELOS_CLAUDE
      const resto = achados.length - MODELOS_NA_LISTA
      return [
        doPrograma && ui.field({ key: 'procurar-modelo', editor: procuraModelo, label: 'Procurar modelo', placeholder: 'Procurar modelo', size: 'small', clearable: procuraModelo.Text() !== '', grow: 1 }),
        termos.length === 0 && opcao('do-chat', 'O do chat', meu === '', comModelo()),
        termos.length === 0 && doPrograma && opcao(DEEPSEEK.id, DEEPSEEK.nome, meu === `/${DEEPSEEK.id}`, comModelo(DEEPSEEK)),
        ...achados.slice(0, MODELOS_NA_LISTA).map(m => opcao(`${m.fornecedor || ''}/${m.id}`, m.fornecedor ? I.cru(`${m.nome} · ${m.fornecedor}`) : m.nome, meu === `${m.fornecedor || ''}/${m.id}`, comModelo(m))),
        doPrograma && resto > 0 && texto(`Mais ${resto}: escreva parte do nome para achar.`, TEMA.suave),
      ]
    }
    const ocupado = (tela.prompts && (tela.prompts.executando || []).length > 0) || !!(tela.leitura && tela.leitura.lendo)
    const podeCriarAqui = r.ligado && r.criar === 'OpenCode' && r.modelos && r.modelos.criar
    const salvar = () => guardar('salvar', { ...monta, nome: nomeDoFavorito.Text(), id: monta.id || undefined })()
    return [
      caixa([
        pontas([
          ui.row({ key: 'grupo-Modo Revezamento', role: 'button', focusable: true, cursor: 'pointer', label: 'Recolher Modo Revezamento', onPress: () => { tela.fechados = [...tela.fechados, 'Modo Revezamento']; mudou.Fire() } }, [forte('Modo Revezamento', TEMA.texto, { size: 14, noWrap: true })]),
          ui.row({ key: 'revezamento', role: 'switch', focusable: true, cursor: 'pointer', label: `${r.ligado ? 'Desligar' : 'Ligar'}: Modo Revezamento`, onPress: revezar(dir, r.ligado ? 'desligar' : 'ligar') }, [
            ui.row({ w: 40, h: 22, radius: 11, px: 3, align: 'center', justify: r.ligado ? 'end' : 'start', fill: cor(r.ligado ? '#1F8A56' : '#DC2626') }, [ui.row({ w: 15, h: 15, radius: 7.5, fill: cor(r.ligado ? '#8DF7BC' : BRANCO) }, [])]),
          ]),
        ]),
        ui.row({ w: 'full', gap: 4, wrap: true, px: 10, py: 7, radius: 6, fill: cor(REVEZA.faixa) }, so([
          ...(!r.ligado ? [texto('Desligado. Clique em Usar num favorito para ligar.', TEMA.texto)]
            : [...(r.favorito ? [texto('Em uso:', TEMA.texto), forte(`${I.cru(r.favorito.nome)}.`, TEMA.texto)] : []), texto(resumoDoRevezamento(r), TEMA.texto)]),
        ])),
        mudouDepois && texto(`O favorito ${I.cru(mudouDepois.nome)} mudou. Clique em Usar nele para valer neste projeto.`, AMARELO),
        ...(r.criando ? criandoAqui(r) : podeCriarAqui ? [linha([botao('criar-usar', `Criar com o ${r.modelos.criar.nome} neste chat`, modeloDeCriar(true))])] : []),
        r.ligado && r.executar === r.ler && codigoDe(r, 'executar') === codigoDe(r, 'ler') && texto('Quem executou vai ler o próprio trabalho.', AMARELO),
        r.ligado && ocupado && texto('O que já começou termina como está: a troca vale da próxima versão em diante.', TEMA.suave),
        pontas([linha([texto('★', AMARELO), forte('Favoritos', TEMA.texto)], { gap: 5 }), texto('Um clique e as três etapas já ficam escolhidas', REVEZA.rotulo)], { wrap: true }),
        ilegivel && texto('Os favoritos estão ilegíveis. Nada foi apagado: confira o arquivo favoritos.json na pasta .ypanel.', AMARELO),
        lista.length > 0 && ui.row({ w: 'full', gap: 8, wrap: true, align: 'stretch' }, lista.map(cartaoDoFavorito)),
      ]),
      caixa([
        forte(monta.id ? `Editar: ${I.cru((lista.find(f => f.id === monta.id) || { nome: '' }).nome)}` : 'Montar outra combinação', TEMA.texto),
        ...Object.keys(ETAPA).flatMap(e => [
          ui.row({ w: 'full', gap: 8, align: 'center' }, [
            ui.row({ w: 60 }, [forte(ETAPA[e], TEMA.texto, { noWrap: true })]),
            seletor(`${e}|programa`, monta[e], `${ETAPA[e]}, programa`),
            seletor(`${e}|modelo`, monta.modelos && monta.modelos[e] ? I.cru(monta.modelos[e].nome) : 'O do chat', `${ETAPA[e]}, modelo`),
          ]),
          monta.aberta.startsWith(`${e}|`) && linha(opcoesDe(e), { wrap: true }),
        ]),
        linha([
          ui.field({ key: 'nome-do-favorito', editor: nomeDoFavorito, label: 'Nome', placeholder: 'Nome: Revisão forte', size: 'small', grow: 1 }),
          botao('salvar-favorito', monta.id ? 'Salvar alterações' : '★ Salvar nos favoritos', salvar, { tom: 'usar' }),
        ], { wrap: true }),
        ...(!monta.id ? [] : monta.removendo ? [
          texto('Remover este favorito? O projeto que já o usa não muda.', AMARELO),
          linha([botao('confirmar-remover', 'Remover', guardar('remover', { id: monta.id }), { tom: 'perigo' }), botao('desistir-remover', 'Cancelar', () => mexer({ removendo: false }))]),
        ] : [linha([botao('remover-favorito', 'Remover', () => mexer({ removendo: true }), { tom: 'perigo' }), botao('sair-da-edicao', 'Cancelar', () => recomecar())])]),
      ]),
    ]
  }
  const avisosDaTrava = (dir, tela, sessao) => {
    const { automatico: auto, trava: t } = tela.prompts
    if (!auto || !t) return null
    const fora = foraExecutar(tela)
    if (fora) return [texto(`${fora[0].toUpperCase()}${fora.slice(1)}.`, AMARELO)]
    const PASSA_DEPOIS = 'A vez muda quando a execução terminar.'
    const daTrava = (acao, nome, conteudo, pergunta = true) => tela.travando === acao && pergunta ? confirmarNaTrava(dir, tela, acao, conteudo, nome)
      : [linha([botao(`trava-${acao.replace(' ', '-')}`, nome, pergunta ? perguntarDaTrava(tela, acao) : mudarTrava(dir, tela, acao))])]
    const liberarDaqui = () => daTrava('liberar daqui', 'Liberar daqui', t.soParadas ? 'A execução parou no meio. O automático passa para o primeiro da espera. Liberar?' : 'O automático passa para o primeiro da espera. Liberar?')
    if (t.ilegivel) return [texto('A trava de segurança está ilegível: nenhum chat está com o automático ativo.', AMARELO), ...daTrava('assumir', 'Assumir neste chat', 'O automático fica ativo neste chat, e a trava é refeita. Assumir?')]
    if (t.ligada && t.ativo && t.ativo.id !== sessao) return [
      texto(t.ativo.aberto ? `Bloqueado: o automático está no chat ${I.cru(t.ativo.nome)}, no ${t.ativo.programa}` : `O chat ${I.cru(t.ativo.nome)} não está aberto`, AMARELO),
      ...(t.passar && !t.soParadas ? [texto(PASSA_DEPOIS, TEMA.suave)] : t.ativo.aberto ? [] : liberarDaqui()),
    ]
    if (!auto.aqui) return [texto(PASSA_DEPOIS, AMARELO), ...(t.soParadas ? liberarDaqui() : [])]
    if (!t.ligada || t.espera.length === 0) return null
    return [
      texto(`Em espera: ${t.espera.map(I.cru).join(', ')}`, TEMA.suave),
      ...(t.passar && !t.soParadas ? [texto(PASSA_DEPOIS, TEMA.suave)] : daTrava('liberar', 'Liberar', 'A execução parou no meio. O automático passa para o primeiro da espera. Liberar?', t.soParadas)),
    ]
  }
  const sinalDoBackup = tela => {
    if (!tela.backup) return null
    const { estado, envio } = tela.backup
    const semCopia = estado === 'parado' || estado === 'desligada'
    const indo = !!envio && envio.fase === 'enviando'
    const fala = semCopia ? (estado === 'parado' ? 'Backup parado' : 'Backup desligado') : envio ? `Backup · ${envio.parte !== null ? `${envio.parte}%` : envio.arquivos === 1 ? '1 arquivo' : `${envio.arquivos} arquivos`}`
      : estado === 'conferindo' ? 'Backup conferindo' : 'Backup em dia'
    return ui.row({ key: 'sinal-backup', gap: 6, align: 'center' }, [
      semCopia ? desenho('sinal-alerta', 104, 20, '⚠', fala)
      // Com os efeitos do Windows desligados, nada desliza: o desenho só acende e apaga.
      : indo ? (App.ReducedMotion() ? animado('blink:0.9:0.35:essential', [desenho('sinal-backup', 104, 20, '▸▸▸', 'Enviando ao backup')]) : emMovimento('sinal-backup', 104, 20, '▸▸▸', 'Enviando ao backup'))
      : desenho(estado === 'conferindo' && !envio ? 'sinal-backup' : 'sinal-feito', 104, 20, '✓', fala),
      forte(fala, semCopia ? AMARELO : indo ? AZUL.texto : VERDE.texto, { noWrap: true }),
    ])
  }
  const faixaDoAutomatico = (dir, tela, sessao) => {
    const conteudo = chaveDoAutomatico(dir, tela, sessao)
    const sinal = sinalDoBackup(tela)
    if (!conteudo) return sinal && cartao(TEMA.linha, [sinal])
    return cartao(TEMA.linha, sinal ? [pontas([ui.row({ grow: 1 }, [conteudo[0]]), sinal]), ...conteudo.slice(1)] : conteudo)
  }
  const mostrarControles = (tela, valor, abertoJa) => () => {
    tela.controles = valor
    tela.desligando = false
    tela.travando = ''
    // Abre sempre com todos os blocos fechados; enquanto a tela está aberta, vale o que a pessoa abrir ou fechar.
    tela.fechados = FECHADOS_AO_ABRIR.filter(f => f !== abertoJa)
    tela.refazendo = false
    mudou.Fire()
  }

  const avisoSemConfirmacao = tela => !!tela.prompts && !!tela.prompts.automatico && tela.prompts.automatico.aqui && !!tela.prompts.automatico.semConfirmacao && forte(SEM_CONFIRMACAO, AMARELO)

  // Sem voz do Windows no idioma: vermelha se nada fala, discreta se a gravação fala. As duas ensinam a instalar.
  const faixaDaVoz = dir => {
    const { tipo, erro } = faixaVoz
    if (!['falta', 'gravada', 'falha'].includes(tipo) || (tipo !== 'falha' && cientesDaVoz().includes(I.idiomaAtual()))) return null
    const discreta = tipo === 'gravada'
    const letra = discreta ? TEMA.suave : BRANCO
    return ui.col({ key: 'faixa-da-voz', w: 'full', gap: 4, fill: cor(discreta ? TEMA.cartao : VERMELHO.faixa), border: cor(discreta ? TEMA.linha : VERMELHO.borda), radius: 6, px: 8, py: 4 }, so([
      ...(discreta ? [texto(AVISO_GRAVADA, letra)] : [forte('⚠ Avisos por voz indisponíveis', letra), texto(`${erro}. O painel continua funcionando sem a voz.`, letra)]),
      tipo !== 'falha' && texto(CAMINHO_DA_VOZ, letra),
      tipo !== 'falha' && I.idiomaAtual() === 'es' && texto(VOZ_ESPANHOLA, letra),
      linha([
        tipo !== 'falha' && botao('configurar-voz', 'Abrir Configurações', configurarVoz(dir)),
        tipo !== 'falha' && botao('testar-voz', 'Testar de novo', testarVoz(dir)),
        botao('entendi-voz', 'Entendi', dispensarVoz, { label: 'Dispensar o alerta' }),
      ], { wrap: true }),
    ]))
  }

  // Os problemas de leitura somem sozinhos quando acabam; o do git, quando a pessoa dispensa.
  const alertas = (dir, tela) => {
    const faixa = (conteudo, fim) => ui.row({ w: 'full', gap: 8, align: 'center', justify: 'between', fill: cor(VERMELHO.faixa), border: cor(VERMELHO.borda), radius: 6, px: 8, py: 4 },
      so([forte(`⚠ ${conteudo}`, BRANCO, { grow: 1, shrink: true }), fim]))
    const git = tela.git && tela.git.erro ? tela.git.texto : ''
    return [
      ...so([tela.erro, tela.prompts && tela.prompts.erro, tela.projeto && tela.projeto.situacao === 'erro' && tela.projeto.detalhe]).map(e => faixa(e)),
      git !== '' && !tela.dispensados.includes(git) && faixa(git, botao('dispensar', 'Entendi', () => {
        tela.dispensados.push(git)
        mudou.Fire()
      }, { label: 'Dispensar o alerta' })),
      ...((tela.prompts && tela.prompts.bloqueios) || []).map(b => faixa(protegido(b.texto), botao(`entendi-${b.id}`, 'Entendi', () => pedir(dir, { acao: 'entendi', nome: b.id }), { label: 'Dispensar o alerta' }))),
      faixaDaVoz(dir),
      tela.projeto && tela.prompts !== null && (!tela.prompts || !tela.prompts.lista) && faixa('Parte do painel ainda é a antiga: feche e abra o OpenCode.'),
    ]
  }

  const termometro = t => {
    const pct = (parte, exato) => `${exato ? '' : '~'}${Math.round(parte * 100)}%`
    /** @returns {`${number}%`} */
    const cheio = parte => `${Math.min(100, Math.max(3, Math.round(parte * 100)))}%`
    const tubo = (h, parte, faixa) => ui.row({ w: 'full', h, radius: h / 2, fill: cor('#0B1220'), border: cor('#7C8FAE'), clip: true }, [
      ui.row({ w: cheio(parte), h: 'full', radius: h / 2, gradient: faixa.map(cor), angle: 90 }, []),
    ])
    const { atual } = t
    const passou = !atual || !atual.passou ? '' : `há ${R.tempo(atual.passou)}${!atual.comum ? '' : atual.passou > 3 * atual.comum ? ' · além do comum' : ` · comum ${R.tempo(atual.comum)}`}`
    return linha([
      ui.col({ w: 48, h: 48, radius: 24, align: 'center', justify: 'center', gradient: (atual ? ['#3B82F6', '#1E1B6B'] : ['#22C55E', '#14532D']).map(cor), angle: 160, border: cor('#DBEAFE') }, [
        forte(pct(t.total, !atual), BRANCO, { size: 13, noWrap: true }), texto('TOTAL', BRANCO, { size: 8 }),
      ]),
      ui.col({ grow: 1, shrink: true, gap: 3 }, so([
        pontas([forte(`${t.feitos} de ${t.quantos} ${t.quantos === 1 ? 'concluído' : 'concluídos'}`, TEMA.texto), texto(passou, TEMA.suave)]),
        tubo(14, t.total, atual ? ['#3B82F6', '#A855F7'] : ['#16A34A', '#4ADE80']),
        atual ? pontas([forte(`${atual.titulo} ${atual.fase}`, atual.fase === 'finalizando' ? '#86EFAC' : '#7DD3FC'), forte(pct(atual.parte), BRANCO)]) : forte('Tudo concluído', '#86EFAC'),
        atual && tubo(7, atual.parte, ['#0EA5E9', '#7DD3FC']),
      ])),
    ], { w: 'full', label: `Total ${pct(t.total, !atual)}` })
  }

  // Quadro das fases: a frase diz quem trabalha agora; embaixo, os quatro passos com o nome de cada um.
  const quadroDeFases = (f, agora) => {
    const deles = { execucao: AZUL, leitura: LARANJA, fechado: VERDE, alerta: VERMELHO }
    const tom = deles[f.tom]
    const corDo = i => (i === 2 ? LARANJA : i === 3 ? VERDE : AZUL)
    const vivo = f.passos.some(p => p.estado === 'agora')
    const ponto = ui.row({ w: 10, h: 10, radius: 5, shrink: false, fill: cor(vivo ? VERDE.texto : tom.texto) }, [])
    const trilho = (i, ligado) => ui.row({ grow: 1, h: 3, radius: 2, fill: cor(ligado ? corDo(i).texto : i === 0 || i > 3 ? 'transparent' : TEMA.linha) }, [])
    const passo = ({ nome, quem, estado }, i) => {
      const da = estado === 'alerta' ? VERMELHO : corDo(i)
      const ativo = estado === 'agora' || estado === 'vez' || estado === 'alerta'
      const bola = ui.row({
        w: 28, h: 28, radius: 14, shrink: false, align: 'center', justify: 'center', fill: cor(estado === 'falta' || estado === 'vez' ? TEMA.cartao : da.faixa), border: cor(estado === 'agora' ? BRANCO : estado === 'falta' ? '#4A6085' : da.texto),
      }, [forte(estado === 'feita' ? '✓' : estado === 'alerta' ? '!' : `${i + 1}`, estado === 'falta' ? TEMA.suave : BRANCO, { size: 13, noWrap: true })])
      const chegou = n => n > 0 && n < 4 && f.passos[n].estado !== 'falta'
      return ui.col({ w: '25%', align: 'center', gap: 3 }, so([
        ui.row({ w: 'full', align: 'center' }, [i === 0 ? ui.row({ grow: 1 }, []) : trilho(i, chegou(i)), estado === 'agora' ? animado('blink:1.4:0.45', [bola]) : bola, i === 3 ? ui.row({ grow: 1 }, []) : trilho(i + 1, chegou(i + 1))]),
        forte(nome, ativo ? BRANCO : estado === 'falta' ? TEMA.suave : TEMA.texto, { noWrap: true }),
        quem !== '' && texto(quem, estado === 'falta' ? TEMA.suave : da.texto, { noWrap: true, size: 10, ...(ativo && { weight: 'semibold' }) }),
      ]))
    }
    return ui.col({ w: 'full', gap: 10, px: 12, py: 10, radius: 10, border: cor(tom.borda || tom.texto), gradient: [cor(tom.faixa), cor('#101A2E')], angle: 160, label: f.frase }, [
      pontas([
        linha([vivo ? animado('blink:1.2:0.25', [ponto]) : ponto, forte(f.frase, BRANCO, { size: 14 })], { shrink: true }),
        texto(`${vivo ? '' : 'há '}${R.tempo(Math.max(0, agora - f.desde))}`, TEMA.texto, { noWrap: true, tabular: true }),
      ]),
      ui.row({ w: 'full', align: 'start' }, f.passos.map(passo)),
    ])
  }

  const cartaoDaFila = (dir, sessao, tela, esperam) => {
    const { termometro: t, fila, aviso } = tela.prompts
    if (!t && !fila && aviso === '') return null
    // No automático, o que pede o Claude continua esperando a pessoa.
    const alheios = fila && sozinho(tela.prompts) ? esperam.filter(deOutro) : []
    const espera = esperam.filter(p => !alheios.includes(p))
    // Aqui cada versão só é enviada na vez dela: as da espera vêm da fila, não do disco.
    const versoes = !t ? [] : [...t.itens, ...(fila ? fila.itens.filter(i => !t.itens.some(j => j.titulo === i.titulo)).map(i => ({ titulo: i.titulo, estado: 'na fila' })) : [])]
    const vez = t ? Math.max(t.itens.findIndex(i => i.estado === 'executando' || i.estado === 'finalizando'), 0) : 0
    return cartao(AZUL.borda, [
      pontas([
        t ? forte(!t.atual ? (t.fila ? 'Fila concluída ✓' : 'Execução concluída ✓') : `${t.fila ? 'Fila' : 'Execução'} ${vez + 1} de ${t.quantos} · ${t.atual.titulo}`, AZUL.texto)
          : fila && forte(`Enviando ${fila.itens[fila.pos].titulo}…`, AZUL.texto),
        fila && fila.escolha === 'todos' && fila.pos + 1 < fila.itens.length && !tela.enviando
          && botao('cancelar-fila', 'Cancelar fila', () => pedir(dir, { acao: 'cancelar' }), { tom: 'perigo', label: 'Cancelar as próximas da fila' }),
      ], { wrap: true }),
      t && termometro(t),
      t && linha(versoes.map(i => texto(`${i.titulo} ${i.estado}`, i.estado === 'executado' || i.estado === 'finalizando' ? VERDE.texto : i.estado === 'executando' ? AZUL.texto : TEMA.suave)), { wrap: true }),
      fila && espera.length > 0 && texto(!sozinho(tela.prompts) ? `Aguardando sua escolha depois desta fila: ${nomes(espera)}` : tela.prompts.automatico.semConfirmacao ? `Na sequência: ${nomes(espera)}` : `Na sequência, se ainda tiver até 10 minutos: ${nomes(espera)}`, TEMA.suave),
      alheios.length > 0 && texto(`Aguardando sua escolha depois desta fila: ${nomes(alheios)}`, TEMA.suave),
      aviso !== '' && texto(aviso, AMARELO),
    ])
  }

  const dadosDe = (p, agora) => p.existe
    ? so([R.quando(p.mtimeMs, agora), R.idade(agora - p.mtimeMs), `${(p.tamanho / 1024).toFixed(1).replace('.', ',')} KB`, p.sha && `#${p.sha.slice(0, 8)}`]).join(' · ')
    : 'arquivo apagado'
  const existe = p => texto(p.existe ? 'arquivo existe ✓' : 'sumiu ✗', p.existe ? VERDE.texto : VERMELHO.texto, { noWrap: true })
  const seloDe = p => etiqueta(...R.SELO_PROMPT[p.estado])

  // Cada execução pede duas decisões: a escolha e o "Confirmar".
  const cartaoDaVez = (dir, sessao, tela, espera, agora) => {
    const { fila } = tela.prompts
    const fundo = { fill: cor('#0F2347') }
    if (tela.enviando) return cartao(AZUL.borda, [texto('Registrando…', TEMA.suave)], fundo)
    if (tela.prompts.contagem) return cartao(AZUL.borda, [
      forte(`${nomes(tela.prompts.contagem.itens)}: ${agora < tela.contaAte ? `executa sozinho em ${Math.ceil((tela.contaAte - agora) / 1000)} s` : 'enviando…'}`, VIOLETA.texto, { size: 12 }),
      linha([botao('cancelar-contagem', 'Cancelar', () => pedir(dir, { acao: 'cancelar-contagem' }), { tom: 'perigo', label: 'Cancelar esta execução automática' })]),
      // Com a trava desligada, outro chat ainda pode enviar o mesmo prompt.
      tela.prompts.trava && !tela.prompts.trava.ligada && texto('Cancelar e Pausar valem só neste chat: com a trava desligada, outro ainda pode enviar.', TEMA.suave),
    ], fundo)
    if (tela.pergunta) {
      const { acao, escolha, itens } = tela.pergunta
      const descarta = acao === 'descartar'
      return cartao(descarta ? VERMELHO.borda : AZUL.borda, [
        forte(
          descarta ? `Descartar: ${nomes(itens)}?`
          : acao === 'recomecar' ? `Recomeçar a ${itens[0].titulo} neste chat?`
          : escolha === 'todos' ? `Enviar em fila: ${nomes(itens)}?`
          : itens.length > 1 ? `Executar ${itens[0].titulo} agora? As outras esperam a sua confirmação.` : `Executar ${itens[0].titulo} agora?`,
          TEMA.texto, { size: 12 }),
        texto(descarta ? 'O arquivo não é apagado; só sai da espera.' : 'O pedido vai para esta conversa, com o modelo escolhido nela. Ele pode alterar arquivos sem perguntar de novo.', TEMA.suave),
        acao === 'recomecar' && texto('Confira antes se a conversa anterior está mesmo parada: ela pode voltar a trabalhar sozinha.', AMARELO),
        acao === 'executar' && itens.length === 1 && itens[0].bloqueio && texto(`${protegido(itens[0].bloqueio.texto)}: só executa com o seu clique.`, AMARELO),
        !descarta && avisoDeOutro(itens),
        linha([
          descarta ? botao('confirmar', 'Descartar', () => pedir(dir, { acao, itens: curtos(itens) }), { tom: 'perigo' }) : chamada('confirmar', acao === 'recomecar' ? 'Recomeçar' : 'Confirmar', () => pedir(dir, { acao, ...(escolha && { escolha }), sessao, itens: curtos(itens) })),
          botao('desistir', 'Cancelar', () => {
            tela.pergunta = null
            mudou.Fire()
          }),
        ], { wrap: true }),
      ], fundo)
    }
    const perguntar = (acao, itens, escolha) => () => {
      if (acao === 'executar' && !opcao('confirmar') && !itens.some(p => deOutro(p) || p.bloqueio)) return pedir(dir, { acao, escolha, sessao, itens: curtos(itens), direto: true })
      tela.pergunta = { acao, itens, escolha }
      mudou.Fire()
    }
    const adiar = itens => () => {
      tela.adiados = [...tela.adiados, ...itens.map(marcaDe)]
      mudou.Fire()
    }
    if (fila) {
      if (fila.escolha !== 'um a um') return null
      const vez = fila.itens[fila.pos]
      const parar = botao('cancelar-fila', 'Parar', () => pedir(dir, { acao: 'cancelar' }), { tom: 'perigo' })
      const daVez = !fila.andando && (tela.prompts.lista || []).filter(p => p.nome === vez.nome)
      return cartao(AZUL.borda, [
        forte(`Um a um · ${fila.pos + 1} de ${fila.itens.length}`, TEMA.texto, { size: 12 }),
        fila.andando ? pontas([
          texto(`${vez.titulo} em execução${fila.pos + 1 < fila.itens.length ? '. A próxima aparece com o relatório.' : ''}`, AZUL.texto),
          fila.pos + 1 < fila.itens.length && parar,
        ], { wrap: true }) : pontas([
          forte(`Próximo: ${vez.titulo}`, TEMA.texto),
          linha([
            chamada('proxima', 'Executar', () => pedir(dir, { acao: 'proxima', itens: curtos([vez]) })),
            botao('pular', 'Pular', () => pedir(dir, { acao: 'pular', itens: curtos([vez]) })),
            parar,
          ]),
        ], { wrap: true }),
        daVez && avisoDeOutro(daVez),
      ], fundo)
    }
    const lote = espera.filter(p => p.cabe).slice(0, LIMITE_LOTE)
    const fora = foraExecutar(tela)
    if (lote.length > 1 && opcao('fila') && !fora) {
      const fora = espera.filter(p => !lote.includes(p))
      return cartao(AZUL.borda, [
        pontas([forte(`${lote.length} prompts novos: ${nomes(lote)}`, TEMA.texto, { size: 12 }), texto('arquivo existe ✓', VERDE.texto)], { wrap: true }),
        fora.length > 0 && texto(`Ficam para depois: ${fora.map(p => `${p.titulo} (${p.cabe ? `além do limite de ${LIMITE_LOTE}` : p.bloqueio && p.bloqueio.regra === 'copia' ? p.bloqueio.texto : p.estado === 'gerado' ? 'em gravação' : p.estado === 'antigo' ? 'mais de 24 h' : p.estado})`).join(', ')}`, TEMA.suave),
        avisoDeOutro(lote),
        linha([
          chamada('todos', 'Executar todos (fila)', perguntar('executar', lote, 'todos')),
          botao('um-a-um', 'Um a um', perguntar('executar', lote, 'um a um')),
          botao('depois', 'Depois', adiar(lote)),
          botao('descartar-todos', 'Descartar', perguntar('descartar', lote), { tom: 'perigo' }),
        ], { wrap: true }),
      ], fundo)
    }
    const p = espera[0]
    if (!p) return null
    const alerta = ['alterado', 'inválido', 'sumiu'].includes(p.estado)
    return cartao(alerta ? VERMELHO.borda : AZUL.borda, [
      pontas([
        linha([forte(p.titulo, TEMA.texto, { size: 12 }), seloDe(p), existe(p)], { wrap: true }),
        espera.length > 1 && texto(`1 de ${espera.length}`, TEMA.suave, { tabular: true }),
      ], { wrap: true }),
      texto(so([dadosDe(p, agora), I.cru(p.projeto)]).join(' · '), TEMA.suave, { truncate: true }),
      p.travado !== '' && texto(`O automático não vai executar: ${p.travado}.`, TEMA.suave),
      p.motivo !== '' && texto(`Não pode executar: ${p.motivo}.`, VERMELHO.texto),
      p.bloqueio && (p.bloqueio.regra === 'copia' ? texto(`${protegido(p.bloqueio.texto)}: só executa com o seu clique.`, AMARELO) : texto(`Não pode executar: ${protegido(p.bloqueio.texto)}.`, VERMELHO.texto)),
      p.estado === 'alterado' && !p.bloqueio && texto('O arquivo mudou depois de aprovado. Precisa de nova aprovação.', VERMELHO.texto),
      p.estado === 'antigo' && texto('Mais de 24 h sem decisão.', AMARELO),
      p.estado === 'gerado' && !p.cabe && !p.bloqueio && texto('Conferindo se o arquivo terminou de ser gravado…', TEMA.suave),
      linha([
        fora && tela.revezamento.ligado && forte(`Quem executa: ${tela.revezamento.executar}`, AMARELO),
        fora && trocarRevezamento(tela),
        !fora && p.pode && (p.cabe || p.bloqueio || p.estado !== 'gerado') && chamada(`executar-${p.nome}`, 'Executar', perguntar('executar', [p], 'um a um')),
        botao('depois', 'Depois', adiar([p])),
        p.descarta && botao(`descartar-${p.nome}`, 'Descartar', perguntar('descartar', [p]), { tom: 'perigo' }),
      ], { wrap: true }),
    ], alerta ? { fill: cor('#2A1220') } : fundo)
  }

  const igual = (a, b) => a.replace(/\//g, '\\').toLowerCase() === b.replace(/\//g, '\\').toLowerCase()
  const sessaoNumaLinha = (dir, sessao, tela, agora) => {
    const esta = Sessions.Get(sessao)
    // Só a conversa em uso; sem ela à vista, a mais recente deste projeto.
    const s = [esta, ...[...Sessions.Open()].sort((a, b) => (b.updated || 0) - (a.updated || 0))].find(s => s && !s.parentId && igual(s.directory, dir))
    const situacao = !s ? '' : s.status === 'waiting-permission' || s.status === 'waiting-question' ? 'esperando você' : s.busy ? 'trabalhando' : 'parada'
    return !s ? texto('Nenhuma sessão aberta.', TEMA.suave) : pontas([
      linha([forte('OpenCode', AZUL.texto, { noWrap: true }), texto(s.title ? I.cru(s.title) : 'sem título', TEMA.texto, { truncate: true, shrink: true })], { shrink: true }),
      linha([
        situacao === 'trabalhando' ? animado('blink:1.6:0.35', [desenho('engrenagem', 18, 18, '●', 'trabalhando')]) : situacao === 'parada' && desenho('pausa', 18, 18, '‖', 'parada'),
        texto(`${situacao === 'esperando você' ? `● ${situacao} ` : ''}${s.updated ? R.quando(s.updated, agora) : ''}`, R.COR_SESSAO[situacao], { tabular: true, noWrap: true }),
      ], { gap: 5 }),
    ])
  }
  const cartaoDasSessoes = (...a) => cartao(TEMA.linha, [titulo('SESSÃO'), sessaoNumaLinha(...a)])

  const ficha = (key, conteudo, ligada, onPress, label) => botao(key, conteudo, onPress, { tom: ligada ? 'principal' : 'neutro', label })
  const nomeDoPeriodo = id => {
    const pronto = R.PERIODOS.find(p => p.id === id)
    return pronto ? pronto.nome : R.diaComAno((Number(id.slice(4)) + 0.5) * 86400000)
  }
  const filtros = (tela, padrao, antigos, comTodos = true) => {
    const dias = [...new Set([...tela.projeto.itens.map(i => i.quando), ...((tela.prompts && tela.prompts.lista) || []).filter(p => p.existe).map(p => p.mtimeMs)].sort((a, b) => b - a).map(R.numeroDoDia))]
    const mudar = id => () => {
      periodo = id
      escolhendo = false
      tela.historicoEm = 0
      mudou.Fire()
    }
    return [
      linha([
        ui.field({ key: 'busca', editor: busca, label: 'Pesquisar versão', placeholder: 'Versão', size: 'small', clearable: busca.Text() !== '', grow: 1 }),
        ficha('periodo', `${nomeDoPeriodo(periodo)} ${escolhendo ? '▴' : '▾'}`, false, () => {
          escolhendo = !escolhendo
          mudou.Fire()
        }, 'Período'),
        padrao ? comTodos && antigos > 0 && botao('ver-todos', `Ver todos (+${antigos})`, mudar('todas')) : botao('limpar', 'Limpar', () => {
          busca.SetText('')
          mudar('recentes')()
        }, { label: 'Limpar filtros' }),
      ], { w: 'full' }),
      escolhendo && linha([...R.PERIODOS.map(p => p.id), ...dias.slice(0, 40).map(d => `dia-${d}`)].map(id => ficha(`periodo-${id}`, nomeDoPeriodo(id), id === periodo, mudar(id))), { wrap: true }),
    ]
  }

  // Trocar o arquivo de uma versão já executada não executa nada: a lista mostra por quê.
  const trocado = (p, agora) => p.estado === 'executado' && !!p.bloqueio && p.bloqueio.regra === 'trocada' && agora - p.mtimeMs < 86400000
  // A versão que está com um chat do VS Code, com o tempo; ao terminar, "concluído" por uns segundos.
  const concluidaNoVsCode = (p, agora) => opcao('vscode') && p.por === 'VS Code' && p.estado === 'executado' && !!p.fim && agora - p.fim < BREVE
  const noVsCode = (tela, p, agora) => {
    if (!opcao('vscode') || p.por !== 'VS Code') return null
    const concluido = texto('VS Code: concluído ✓', VERDE.texto, { weight: 'semibold', noWrap: true })
    if (!p.andando) return concluidaNoVsCode(p, agora) && concluido
    const s = (tela.sessoes || []).find(q => q.id === p.chat)
    // Sem conseguir ler as sessões, vale o que o registro diz: a versão está com ele. Fora da lista, o chat fechou.
    if (tela.sessoes && !s) return null
    if (s && s.situacao === 'parada') return s.desde >= p.desde && agora - s.desde < BREVE && concluido
    return linha([
      animado('blink:1.6:0.35', [desenho('engrenagem', 18, 18, '●', 'trabalhando')]),
      forte(`VS Code processando…${p.desde ? ` · ${R.decorrido(agora - p.desde)}` : ''}`, AZUL.texto),
    ], { gap: 4 })
  }
  const listaDePrompts = (dir, tela, itens, agora) => itens.length > 0 && [
    titulo('PROMPTS'),
    ...itens.map(p => {
      if (p.estado === 'executado' || p.estado === 'descartado') return linha([forte(p.titulo, AZUL.texto, { noWrap: true }), seloDe(p), trocado(p, agora) ? texto(protegido(p.bloqueio.texto), AMARELO) : texto(dadosDe(p, agora), TEMA.suave, { truncate: true, shrink: true }), noVsCode(tela, p, agora)], { w: 'full' })
      const naFila = tela.prompts.fila && tela.prompts.fila.itens.some(i => i.nome === p.nome)
      return cartao(TEMA.linha, [
        pontas([linha([forte(p.titulo, AZUL.texto), seloDe(p)]), existe(p)], { wrap: true }),
        pontas([
          texto(dadosDe(p, agora), TEMA.suave, { tabular: true }),
          p.andando && linha([
            animado('blink:1.6:0.35', [desenho('cubo', 18, 18, '◆', 'Cubo de processamento')]),
            forte(`sem relatório${p.desde ? ` · ${R.decorrido(agora - p.desde)}` : ''}`, AZUL.texto),
          ], { gap: 4 }),
        ], { wrap: true }),
        noVsCode(tela, p, agora),
        p.andando && ciclo({ atual: 1 }),
        p.parada && !foraExecutar(tela) && !tela.pergunta && !tela.enviando && pontas([texto('Parou no meio, sem a linha no INDEX.md.', AMARELO), botao(`recomecar-${p.nome}`, 'Recomeçar', () => {
          tela.pergunta = { acao: 'recomecar', itens: [p] }
          mudou.Fire()
        }, { label: `Recomeçar a ${p.titulo}` })], { wrap: true }),
        ((p.andando && p.descarta) || p.comando) && p.existe && p.estado !== 'alterado' && !tela.pergunta && !tela.enviando && linha([
          p.comando && botao(`copiar-comando-${p.nome}`, 'Copiar comando', () => copiar(p.comando, false, 'Comando copiado'), { label: `Copiar comando da ${p.titulo}` }),
          p.andando && p.descarta && !naFila && botao(`tirar-${p.nome}`, 'Descartar', () => {
            tela.pergunta = { acao: 'descartar', itens: [p] }
            mudou.Fire()
          }, { tom: 'perigo', label: `Descartar a ${p.titulo}` }),
        ], { wrap: true }),
        p.espera && tela.adiados.includes(marcaDe(p)) && botao(`decidir-${p.nome}`, 'Decidir agora', () => {
          tela.adiados = tela.adiados.filter(a => a !== marcaDe(p))
          mudou.Fire()
        }, { label: `Decidir agora a ${p.titulo}` }),
      ])
    }),
  ]

  const naLista = (dir, tela, item, agora) => {
    const { projeto } = tela
    const novo = vistos.Get()[R.chave(projeto.pasta, item.nome)] !== item.mtimeMs
    const passo = opcao('leitura') ? R.passoDoItem(item) : null
    const espera = passo && !item.leitura ? situacaoDaLeitura(item, tela, agora) : ''
    const situacao = !passo ? '' : item.leitura ? item.leitura.ciclo : `aberto · ${espera}`
    const hora = R.quando(item.quando, agora)
    const livro = desenho('livro', 18, 18, '▤', 'Livro com lupa')
    return cartao(novo ? AZUL.borda : TEMA.linha, [
      pontas([
        linha([etiqueta(novo ? AZUL.faixa : TEMA.linha, `${novo ? '• ' : ''}${item.titulo}`), olhar(!novo)]),
        linha([texto(R.CURTO[item.selo], R.COR[item.selo]), texto(`· ${hora}`, TEMA.suave, { tabular: true })], { gap: 4 }),
      ], { wrap: true }),
      passo && pontas([
        ciclo(passo),
        linha([
          espera !== '' && (espera.startsWith('lendo') ? animado('blink:1.6:0.35', [livro]) : livro),
          !opcao('compacto') && recemLida(item, agora) && texto('leitura gravada ✓', LARANJA.texto),
          texto(item.leitura ? R.RESUMO_LEITURA[item.leitura.ciclo] : espera, item.leitura ? R.COR_CICLO[item.leitura.ciclo] : LARANJA.texto),
        ], { gap: 4 }),
      ], { wrap: true }),
    ], {
      key: item.nome,
      role: 'button',
      focusable: true,
      label: so([`${item.titulo}${novo ? ' (não visto)' : ' (visto)'}`, item.selo, situacao, hora]).join(' · '),
      hover: cor('#1B2740'),
      cursor: 'pointer',
      onPress: () => abrir(dir, projeto.pasta, item),
    })
  }

  const cartaoDoHistorico = (dir, tela, vezes, agora) => {
    if (vezes.length === 0) return null
    const { projeto } = tela
    const compacta = opcao('compacto')
    const em = compacta ? Math.min(tela.historicoEm, Math.floor((vezes.length - 1) / HISTORICO_POR_VEZ) * HISTORICO_POR_VEZ) : 0
    const naTela = [...vezes].reverse().slice(em, compacta ? em + HISTORICO_POR_VEZ : undefined)
    // O campo do adendo só ocupa espaço quando alguma linha na tela tem adendo ou parte.
    const comAdendo = naTela.some(vez => partida(vez.versao)[1])
    const ir = para => () => {
      tela.historicoEm = para
      mudou.Fire()
    }
    return cartao(TEMA.linha, [
      compacta && vezes.length > HISTORICO_POR_VEZ ? pontas([
        titulo(`HISTÓRICO · ${em + 1} a ${em + naTela.length} de ${vezes.length}`),
        linha([
          em > 0 && botao('historico-novos', '▴', ir(em - HISTORICO_POR_VEZ), { label: 'Mais novos' }),
          em + HISTORICO_POR_VEZ < vezes.length && botao('historico-antigos', '▾', ir(em + HISTORICO_POR_VEZ), { label: 'Mais antigos' }),
        ]),
      ]) : titulo('HISTÓRICO DE EXECUÇÕES'),
      ...naTela.map((vez, i) => {
        const ms = Date.parse(vez.hora)
        const item = projeto.itens.find(r => R.mesmaVersao(r.titulo, vez.versao))
        const visto = !!item && vistos.Get()[R.chave(projeto.pasta, item.nome)] === item.mtimeMs
        const [sinal, corDoSinal] = R.sinalDaVez(vez.resultado)
        const [versao, adendo] = partida(vez.versao)
        const coluna = (minW, filho, justify) => ui.row({ minW, justify: justify || 'start', align: 'center' }, [filho])
        return linha([
          coluna(38, item ? ui.row({
            key: `historico-${em + i}`, role: 'button', focusable: true, cursor: 'pointer', label: `Abrir o relatório da ${vez.versao} (${visto ? 'visto' : 'não visto'})`,
            onPress: () => abrir(dir, projeto.pasta, item),
          }, [forte(versao, AZUL.texto, { noWrap: true })]) : texto(versao, AZUL.texto, { noWrap: true })),
          comAdendo && coluna(60, texto(adendo, AZUL.texto, { noWrap: true })),
          coluna(74, item ? olhar(visto) : texto('sem relatório', TEMA.suave, { noWrap: true })),
          coluna(66, texto(Number.isNaN(ms) ? 'sem hora' : R.quando(ms, agora), TEMA.suave, { tabular: true, noWrap: true }), 'end'),
          coluna(60, texto(vez.hash, TEMA.suave, { mono: true, noWrap: true })),
          coluna(40, texto(R.vezCurta(vez.modo), TEMA.suave, { tabular: true, noWrap: true }), 'center'),
          ui.row({ help: protegido(vez.resultado), label: protegido(vez.resultado), shrink: true, minW: 0 }, [texto(sinal === '➤' ? sinal : `${sinal} ${protegido(vez.resultado)}`, corDoSinal, { truncate: true })]),
        ], { w: 'full' })
      }),
    ])
  }

  const opcoesDoAudio = (dir, qual, nomes) => nomes.map(([id, nome]) => {
    const escolhido = opcao('audio')[qual] === id
    return botao(`${qual}-${id}`, nome, mudarAudio(dir, { [qual]: id }), { tom: escolhido ? 'principal' : 'neutro', label: `${nome}${escolhido ? ' (escolhido)' : ''}` })
  })
  // Tela própria, no lugar da lista: no fim da página, os últimos botões ficavam fora da tela.
  const conteudoDoBackup = (dir, tela) => {
    const { estado, falhas, escolhido, nome, lista } = tela.backup
    const perguntarBackup = serie => () => {
      tela.trocandoBackup = serie
      mudou.Fire()
    }
    const novo = tela.trocandoBackup && lista.find(d => d.serie === tela.trocandoBackup)
    return [
      texto(ESTADO_DO_BACKUP[estado], estado === 'em dia' ? VERDE.texto : estado === 'conferindo' ? AZUL.texto : AMARELO),
      falhas > 0 && texto(`${falhas} arquivos ainda não copiados`, AMARELO),
      ...lista.map(d => ui.col({ key: `dispositivo-${d.letra}`, w: 'full', gap: 2 }, [
        pontas([texto(I.cru(`${d.nome} (${d.letra}:)`), TEMA.texto), d.serie !== '' && d.serie === escolhido ? forte('em uso', VERDE.texto, { noWrap: true })
          : d.impede ? texto(d.impede, TEMA.suave)
          : botao(`backup-${d.serie}`, 'Usar', perguntarBackup(d.serie), { label: `Usar no backup: ${I.cru(d.nome)}` })]),
        texto(`${d.livre} GB livres de ${d.total} GB`, TEMA.suave),
      ])),
      !lista.some(d => d.serie !== '' && d.serie === escolhido) && texto(nome ? `${I.cru(nome)} não está conectado` : 'Nenhum dispositivo escolhido', AMARELO),
      novo && cartao(AMARELO, [
        forte(`Passar o backup para ${I.cru(novo.nome)}?`, TEMA.texto),
        texto(AVISO_DA_TROCA, TEMA.texto),
        linha([
          botao('backup-confirmar', 'Trocar', async () => {
            tela.trocandoBackup = ''
            const { erro } = await chamar(dir, 'favoritos', { acao: 'backup', favorito: { id: novo.serie } }).catch(e => ({ erro: e instanceof Error ? e.message : String(e) }))
            if (erro) Toast.Error('Dispositivo não trocado', erro)
            await atualizar(dir)
          }, { tom: 'principal' }),
          botao('backup-desistir', 'Cancelar', perguntarBackup('')),
        ], { wrap: true }),
      ]),
    ]
  }
  const telaDosControles = (dir, tela, sessao) => {
    const auto = tela.prompts && tela.prompts.automatico
    const simples = (key, nome, estados = ['LIGADA', 'DESLIGADA']) => chave(key, nome, opcao(key), estados, () => escolher(key, !opcao(key)), PADRAO[key])
    const doServico = (key, nome, aoApertar = () => pedir(dir, { acao: 'escolher', nome: key, ligar: !opcao(key) })) => chave(key, nome, opcao(key), ['LIGADA', 'DESLIGADA'], aoApertar, PADRAO[key])
    const perguntarSeDesliga = valor => () => {
      tela.desligando = valor
      mudou.Fire()
    }
    const mudarConfirmar = () => {
      tela.desligando = false
      return pedir(dir, { acao: 'escolher', nome: 'confirmar', ligar: !opcao('confirmar') })
    }
    const semConfirmacao = !!auto && !!auto.semConfirmacao
    // Um cartão por assunto: cabeçalho de cor suave com ícone, nome e frase, que recolhe o bloco.
    const grupo = (nome, chaves) => {
      const { fundo, borda, letra, icone } = BLOCOS[nome]
      const fechado = tela.fechados.includes(nome)
      return cartao(borda, [
        ui.row({
          key: `grupo-${nome}`, role: 'button', focusable: true, cursor: 'pointer', label: `${fechado ? 'Abrir' : 'Recolher'} ${nome}`,
          onPress: () => {
            tela.fechados = fechado ? tela.fechados.filter(f => f !== nome) : [...tela.fechados, nome]
            mudou.Fire()
          },
          w: 'full', gap: 8, align: 'center', justify: 'between', px: 8, py: 5, radius: 5, fill: cor(fundo),
        }, [
          linha([desenho(`bloco-${icone}`, 16, 16, '', ''), forte(nome, letra, { size: 12, noWrap: true })], { gap: 6 }),
          // Fechado, a setinha pisca devagar para mostrar que abre. Sem o "essential", com os efeitos do Windows desligados ela congela apagada.
          fechado ? animado('blink:2.4:0.25:essential', [texto('▶\ufe0e', letra, { size: 14, noWrap: true })]) : texto('▼\ufe0e', letra, { size: 14, noWrap: true }),
        ]),
        !fechado && ui.col({ w: 'full', gap: 5, px: 4, py: 2 }, so(chaves)),
      ], { gap: 6, radius: 8 })
    }
    const masc = ['LIGADO', 'DESLIGADO']
    const plural = ['LIGADOS', 'DESLIGADOS']
    return [
      pontas([botao('voltar-controles', '← Voltar', mostrarControles(tela, false)), titulo('CONTROLES')]),
      avisoSemConfirmacao(tela),
      ...alertas(dir, tela),
      // A contagem do automático continua à vista, com o Cancelar.
      sozinho(tela.prompts) && cartaoDaFila(dir, sessao, tela, []),
      sozinho(tela.prompts) && cartaoDaVez(dir, sessao, tela, [], System.Now()),
      grupo('Execução', [
        // A mesma chave do topo; sem ela, a linha diz por quê.
        ...(chaveDoAutomatico(dir, tela, sessao) || [corpo('modo', 'Modo de execução', [
          forte('MANUAL', AZUL.texto, { noWrap: true }),
          texto('depende da permissão', TEMA.suave, { noWrap: true }),
        ])]),
        auto
          ? chave('semConfirmacao', 'Processar sem confirmação', semConfirmacao, ['LIGADA', 'DESLIGADA'], () => pedir(dir, { acao: 'sem-confirmacao', ligar: !semConfirmacao, sessao }), false)
          : corpo('semConfirmacao', 'Processar sem confirmação', [texto('depende do Modo automático', TEMA.suave, { noWrap: true })], false, TEMA.suave),
        ...(tela.prompts && tela.prompts.trava ? [
          chave('trava', 'Trava de segurança (um chat por vez)', tela.prompts.trava.ligada, ['LIGADA', 'DESLIGADA'], tela.prompts.trava.ligada ? perguntarDaTrava(tela, 'desligar') : mudarTrava(dir, tela, 'ligar'), true),
          tela.travando === 'desligar' && cartao(AMARELO, confirmarNaTrava(dir, tela, 'desligar', 'Mais de um chat poderá ficar com o automático ativo neste projeto, um prompt por vez e nunca o mesmo. Desligar?', 'Desligar')),
        ] : []),
        chave('permissao', 'Permitir que o YPanel execute', opcao('permissao'), ['LIGADA', 'DESLIGADA'], () => {
          escolher('permissao', !opcao('permissao'))
          if (!opcao('permissao')) voltarAConfirmar()
          // O automático depende dela.
          if (auto) return mudarModo(dir, 'manual')()
        }, true),
        simples('vscode', 'Mostrar a execução do VS Code'),
        doServico('confirmar', 'Confirmar antes de executar', opcao('confirmar') ? perguntarSeDesliga(true) : mudarConfirmar),
        opcao('confirmar') && tela.desligando && cartao(AMARELO, [
          forte('Sem confirmação, o automático envia sozinho após 10 s. Desligar?', TEMA.texto),
          linha([
            botao('desligar-confirma', 'Desligar', mudarConfirmar, { tom: 'perigo' }),
            botao('manter-confirma', 'Manter ligada', perguntarSeDesliga(false), { tom: 'principal' }),
          ], { wrap: true }),
        ]),
        doServico('fila', 'Fila de prompts'),
        doServico('git', 'Salvar cada versão no git (projeto novo)'),
      ]),
      grupo('Leitura', [
        ...(tela.leitura ? [
          tela.revezamento && tela.revezamento.ligado ? corpo('quemLe', 'Quem faz a leitura', [texto(`${tela.revezamento.ler} · definido pelo Modo Revezamento`, TEMA.suave, { noWrap: true })])
          : corpo('quemLe', 'Quem faz a leitura', Object.entries(tela.leitura.leitores).map(([id, nome]) => {
            const escolhido = id === tela.leitura.leitor
            return botao(`quem-le-${id}`, nome, () => !escolhido && pedir(dir, { acao: 'escolher', leitor: id }, 'leitura'), { tom: escolhido ? 'principal' : 'neutro', label: `Quem faz a leitura: ${nome}${escolhido ? ' (escolhido)' : ''}` })
          })),
          tela.leitura.leitor === 'opencode'
            ? chave('leituraAuto', 'Leitura automática', tela.leitura.automatica, ['LIGADA', 'DESLIGADA'], () => pedir(dir, { acao: 'automatica', ligar: !tela.leitura.automatica }, 'leitura'), false)
            : corpo('leituraAuto', 'Leitura automática', [texto('ligada no chat do Claude', TEMA.suave, { noWrap: true })]),
        ] : []),
        simples('leitura', 'Mostrar a leitura'),
        // Só a Original esconde os fechados: a lista das outras são sempre as últimas versões.
        opcao('leitura') && skinAtual() === 'classica' && simples('soAbertos', 'Mostrar só os em aberto e reabertos', masc),
      ]),
      // Aberto, o Modo Revezamento usa o desenho próprio dele.
      ...(!tela.revezamento ? [] : tela.revezamento.ilegivel || tela.fechados.includes('Modo Revezamento') ? [grupo('Modo Revezamento', tela.revezamento.ilegivel ? revezamentoIlegivel(dir, tela) : [])] : telaDoRevezamento(dir, tela)),
      grupo('Áudio', [
        chave('som', 'Som', voz.Get(), masc, mudarSom(dir), true),
        simples('repetir', 'Repetir o aviso até abrir', masc),
        corpo('quemFala', 'Voz', opcoesDoAudio(dir, 'quem', [['feminina', 'Feminina'], ['masculina', 'Masculina']])),
        texto(VOZ_DE_IA, TEMA.texto),
        texto(SO_AS_GRAVADAS, TEMA.suave),
        corpo('ritmo', 'Ritmo', opcoesDoAudio(dir, 'ritmo', [['calmo', 'Calmo'], ['normal', 'Normal'], ['rapido', 'Rápido']])),
        chave('gravada', 'Usar voz gravada quando faltar a do Windows', usaGravada(), ['LIGADA', 'DESLIGADA'], mudarGravada, true),
        corpo('ouvir', 'Testar a voz', [botao('ouvir-voz', 'Ouvir', testarVoz(dir), { tom: 'principal' })]),
      ]),
      grupo('Avisos e tela', [
        simples('avisar', 'Avisos na tela', plural),
        simples('avisosCards', 'Avisos dos cards de permissão', plural),
        simples('compacto', 'Layout compacto', masc),
        simples('animacoes', 'Animações dos ícones', ['LIGADAS', 'DESLIGADAS']),
        chave('pausar', 'Atualização', !parado, ['ATIVA', 'PAUSADA'], () => {
          parado = !parado
          // Sem atualização, a contagem não apareceria.
          if (parado && sozinho(tela.prompts)) return mudarModo(dir, 'pausar')()
          mudou.Fire()
        }, true),
      ]),
      tela.backup && grupo('Backup', conteudoDoBackup(dir, tela)),
    ]
  }

  // ---- Skins ----
  // Todas mostram as mesmas decisões, cards e avisos: muda só onde cada coisa fica. O mesmo arranjo está no YPanel do Claude Code.
  const pastilha = (fundo, letra, conteudo) => ui.row({ fill: cor(fundo), radius: 9, px: 7, py: 1, shrink: false }, [forte(conteudo, letra, { noWrap: true, size: 10 })])
  const ponto = () => forte('●', AMARELO, { noWrap: true })
  const comSkin = (dir, tela, agora, sessao, { gerados, padrao, vale, doPeriodo, daLista, historico, novo, espera, reaberto }) => {
    const { projeto, prompts } = tela
    const skin = skinAtual()
    const fases = (prompts && prompts.fases ? prompts.fases : []).filter(f => opcao('leitura') || f.tom === 'execucao')
    const passoDe = f => f.passos.findIndex(p => p.estado === 'agora')
    const naVez = fases.find(f => passoDe(f) > 0)
    const viva = naVez && (passoDe(naVez) === 1 ? 'executar' : 'ler')
    const vivaHa = naVez ? R.decorrido(agora - naVez.desde) : ''
    const terminado = p => p.estado === 'executado' || p.estado === 'descartado'
    const comAcao = p => p.parada || p.comando || (p.andando && p.descarta) || (p.espera && tela.adiados.includes(marcaDe(p)))
    const rodando = daLista.filter(p => p.andando && !comAcao(p))
    const temRelatorio = titulo => projeto.itens.some(i => R.mesmaVersao(titulo, i.titulo))
    const outros = daLista.filter(p => !rodando.includes(p) && !(p.estado === 'executado' && !trocado(p, agora) && temRelatorio(p.titulo)))
    const linhas = [
      ...projeto.itens.map(item => ({ titulo: item.titulo, quando: item.quando, item, novo: novo(item) })),
      // Execução sem relatório também conta; de cada versão, só a última tentativa.
      ...new Map(historico.filter(v => !temRelatorio(v.versao) && !rodando.some(p => R.mesmaVersao(v.versao, p.titulo)))
        .map(v => [v.versao, { titulo: v.versao, quando: Date.parse(v.hora) || 0, resultado: v.resultado }])).values(),
    ].filter(l => padrao || vale(l.titulo, l.quando)).sort((a, b) => b.quando - a.quando)
    const visiveis = padrao ? linhas.slice(0, NA_LISTA) : linhas
    const naoVistas = visiveis.filter(l => l.novo)
    const novas = doPeriodo.filter(novo).length
    const achados = linhas.length + outros.length
    const clicar = f => () => {
      f()
      mudou.Fire()
    }
    const barra = nome => [
      pontas([
        linha([titulo(nome), !padrao && texto(achados === 0 ? 'nada encontrado' : achados === 1 ? '1 encontrado' : `${achados} encontrados`, achados ? VERDE.texto : AMARELO), parado && texto('pausado', AMARELO)]),
        linha([
          naoVistas.length > 0 && botao('marcar-tudo', `Marcar ${naoVistas.length} como ${naoVistas.length === 1 ? 'visto' : 'vistos'}`, clicar(() => marcar(naoVistas.map(l => ({ pasta: projeto.pasta, item: l.item })))), { label: 'Marcar tudo como visto' }),
          padrao && botao('buscar', buscando ? 'Fechar busca' : 'Buscar', clicar(() => { buscando = !buscando })),
          padrao && linhas.length > visiveis.length && botao('ver-todos', `Todas (+${linhas.length - visiveis.length})`, clicar(() => { periodo = 'todas' })),
        ], { gap: 5 }),
      ], { wrap: true }),
      ...(buscando || !padrao ? filtros(tela, padrao, 0, false) : []),
    ]
    const abertosDele = doPeriodo.filter(i => i.leitura === null)
    const reabertos = doPeriodo.filter(reaberto).length
    const recados = [
      tela.git && tela.git.texto !== '' && !tela.git.erro && texto(tela.git.texto, VERDE.texto),
      projeto.situacao === 'ausente' && texto('Este projeto ainda não tem relatórios. A pasta nasce na primeira alteração de arquivo.', TEMA.suave),
      ...(opcao('leitura') && abertosDele.length > 0 ? avisosDaLeitura(tela) : []),
      projeto.leituras !== '' && texto(`Leituras: ${projeto.leituras}`, VERMELHO.texto),
      opcao('leitura') && reabertos > 0 && forte(`${reabertos} ${reabertos === 1 ? 'reaberto' : 'reabertos'}`, VERMELHO.texto),
      projeto.situacao === 'ok' && visiveis.length + rodando.length === 0 && texto(padrao ? 'nenhum relatório' : 'nada encontrado', TEMA.suave),
    ]
    const nomeDaLinha = l => (!l.item ? forte(l.titulo, AZUL.texto, { noWrap: true }) : ui.row({
      key: `linha-${l.item.nome}`, role: 'button', focusable: true, cursor: 'pointer', label: `Abrir o relatório da ${l.titulo} (${l.novo ? 'não visto' : 'visto'})`,
      onPress: () => abrir(dir, projeto.pasta, l.item),
    }, [forte(l.titulo, AZUL.texto, { noWrap: true })]))
    const resultadoDa = l => {
      if (l.item) return pastilha(...SELO_TESTES[l.item.selo])
      const [sinal, letra] = R.sinalDaVez(l.resultado)
      return ui.row({ help: protegido(l.resultado), shrink: true, minW: 0 }, [texto(`${sinal} ${protegido(l.resultado)}`, letra, { truncate: true })])
    }
    const leituraDa = l => {
      if (!opcao('leitura') || !l.item) return null
      const { leitura } = l.item
      return texto(leitura ? R.RESUMO_LEITURA[leitura.ciclo] : situacaoDaLeitura(l.item, tela, agora), leitura ? R.COR_CICLO[leitura.ciclo] : LARANJA.texto, { truncate: true })
    }
    const hora = l => texto(l.quando ? R.quando(l.quando, agora) : 'sem hora', TEMA.suave, { tabular: true, noWrap: true })
    const andamentoDe = p => noVsCode(tela, p, agora) || seloDe(p)
    const coluna = (minW, filho) => ui.row({ minW, shrink: false, align: 'center' }, [filho])
    const listaSimples = () => [
      ...rodando.map(p => linha([coluna(82, forte(p.titulo, AZUL.texto, { noWrap: true })), andamentoDe(p)])),
      ...visiveis.map(l => linha([
        coluna(82, nomeDaLinha(l)), coluna(62, hora(l)), resultadoDa(l),
        ui.row({ grow: 1, shrink: true, minW: 0, justify: 'end' }, so([leituraDa(l)])), ui.row({ w: 10, shrink: false }, l.novo ? [ponto()] : []),
      ], { w: 'full' })),
    ]
    const emFrase = fases.some(f => f !== naVez) && cartao(TEMA.linha, fases.filter(f => f !== naVez).map(f => texto(f.frase, { alerta: VERMELHO.texto, fechado: VERDE.texto, leitura: LARANJA.texto }[f.tom] || AZUL.texto)))
    const sessaoAqui = sessaoNumaLinha(dir, sessao, tela, agora)
    const r = tela.revezamento
    const revezando = !!r && (r.ligado || r.ilegivel)
    const revezar = mais => cartaoDoRevezamento(tela, espera.length === 0 || !foraExecutar(tela), mais)
    const decisoes = cartoesDeDecisao(dir, tela)
    const meio = [cartaoDasParadas(tela), prompts && cartaoDaFila(dir, sessao, tela, espera)]
    const daVez = prompts && (opcao('permissao') || prompts.fila || prompts.contagem || tela.pergunta) && cartaoDaVez(dir, sessao, tela, espera, agora)
    const listaDe = itens => listaDePrompts(dir, tela, itens, agora) || []
    const confirmadas = tela.respondidas || []
    const agoraEm = naVez && pontas([forte(`${naVez.titulo} ${viva === 'executar' ? 'em execução' : 'em leitura'}`, TEMA.texto), texto(`há ${vivaHa}`, TEMA.suave, { noWrap: true })])

    if (skin === 'A') return [
      ...decisoes, ...fases.map(f => quadroDeFases(f, agora)), ...meio, revezando ? revezar({ pe: sessaoAqui }) : cartao(TEMA.linha, [sessaoAqui]), daVez,
      ...listaDe(outros), cartao(TEMA.linha, [...barra('EXECUÇÕES'), ...recados, ...listaSimples()]), caixaDasConfirmacoes(tela),
    ]

    if (skin === 'B') {
      const conta = (nome, n) => `${nome}${n ? ` (${n})` : ''}`
      return [
        ...decisoes, ...fases.filter(f => f !== naVez).map(f => quadroDeFases(f, agora)), ...meio,
        revezando ? revezar({ viva, topo: agoraEm }) : agoraEm && cartao(AZUL.borda, [agoraEm]), daVez,
        cartao(TEMA.linha, [linha([['execucoes', conta('Execuções', novas)], ['prompts', conta('Prompts', outros.length)], ['confirmacoes', conta('Confirmações', confirmadas.length)], ['sessao', 'Sessão']].map(([id, nome]) =>
          botao(`aba-${id}`, nome, clicar(() => { aba = id }), { tom: id === aba ? 'principal' : 'neutro', label: `${nome}${id === aba ? ' (escolhido)' : ''}` })), { wrap: true, gap: 5 })]),
        ...(aba === 'prompts' ? (outros.length ? listaDe(outros) : [cartao(TEMA.linha, [texto('nenhum prompt esperando', TEMA.suave)])])
          : [cartao(TEMA.linha, aba === 'confirmacoes' ? (confirmadas.length ? confirmadas.flatMap(confirmacao) : [texto('nenhuma confirmação', TEMA.suave)])
            : aba === 'sessao' ? [sessaoAqui] : [...barra('EXECUÇÕES'), ...recados, ...listaSimples()])]),
      ]
    }

    if (skin === 'D') {
      const fichaDe = (nome, baixo, borda = TEMA.linha) => ui.col({ w: 'full', gap: 2, px: 6, py: 4, radius: 6, fill: cor(TEMA.cartao), border: cor(borda) }, [forte(nome, AZUL.texto, { truncate: true }), baixo])
      const criados = outros.filter(p => !terminado(p) && !p.andando)
      const executando = daLista.filter(p => p.andando)
      const lendo = opcao('leitura') ? abertosDele : []
      const dentro = {
        criar: [criados, p => fichaDe(p.titulo, linha([seloDe(p)])), 'nenhum prompt'],
        executar: [executando, p => fichaDe(p.titulo, linha([andamentoDe(p)]), AZUL.borda), 'nada rodando'],
        ler: [lendo, i => fichaDe(i.titulo, texto(situacaoDaLeitura(i, tela, agora), LARANJA.texto)), 'nada para ler'],
      }
      return [
        ...decisoes, ...meio, emFrase,
        ui.row({ key: 'colunas', w: 'full', gap: 6, align: 'stretch' }, QUEM_FAZ.map(([etapa, nome, figura, sinal, tom]) => {
          const [itens, ficha, vazio] = dentro[etapa]
          const modelo = r && r.modelos && r.modelos[etapa]
          return ui.col({ key: `coluna-${etapa}`, w: '33%', grow: 1, shrink: true, minW: 0, radius: 8, clip: true, fill: cor(TEMA.fundo), border: cor(viva === etapa ? BRANCO : tom.borda) }, [
            ui.col({ w: 'full', gap: 1, px: 8, py: 5, fill: cor(tom.fundo) }, so([
              ui.row({ gap: 5, align: 'center' }, [desenho(figura, 14, 14, sinal, nome), forte(`${nome} · ${itens.length}`, tom.letra, { noWrap: true, size: 10 })]),
              r && r.ligado && forte(I.cru(modelo ? modelo.nome : r[etapa]), TEMA.texto, { size: 13, truncate: true }),
              r && r.ligado && modelo && texto(r[etapa], TEMA.suave, { truncate: true }),
            ])),
            ui.col({ w: 'full', gap: 4, px: 5, py: 5 }, itens.length === 0 ? [texto(vazio, TEMA.suave)] : so([...itens.slice(0, 3).map(ficha), itens.length > 3 && texto(`e mais ${itens.length - 3}`, TEMA.suave)])),
          ])
        })),
        ...(revezando && (r.ilegivel || r.naoCombinam.length > 0 || r.criando) ? [revezar()] : []),
        daVez,
        // O que já está numa coluna só volta aqui quando há um botão para ele.
        ...listaDe(outros.filter(p => !(criados.includes(p) || executando.includes(p)) || comAcao(p))),
        cartao(TEMA.linha, [
          ...barra('CONCLUÍDAS'), ...recados,
          linha(visiveis.map(l => {
            const [sinal, letraDoSinal] = l.item ? [] : R.sinalDaVez(l.resultado)
            const [fundo, letra, dito] = l.item ? SELO_TESTES[l.item.selo] : [TEMA.linha, letraDoSinal, `${sinal} sem relatório`]
            return ui.row({ gap: 5, align: 'center', px: 7, py: 2, radius: 7, fill: cor(TEMA.fundo), border: cor(fundo) }, so([forte(l.item && l.item.selo !== 'sem número de teste' ? dito.split(' ')[0] : dito, letra, { noWrap: true }), nomeDaLinha(l), hora(l), l.novo && ponto()]))
          }), { wrap: true, gap: 5 }),
        ]),
        cartao(TEMA.linha, [sessaoAqui]), caixaDasConfirmacoes(tela),
      ]
    }

    if (skin === 'E') {
      const ultima = linhas[0]
      const [versao, adendo] = partida(naVez ? naVez.titulo : ultima ? ultima.titulo : '—')
      const tom = naVez ? (viva === 'ler' ? LARANJA.borda : AZUL.borda) : ultima && ultima.item && ultima.item.selo === 'falhas conhecidas' ? AMARELO : VERDE.texto
      const quem = viva && r && r.ligado && r.modelos && r.modelos[viva] ? I.cru(r.modelos[viva].nome) : ''
      const secao = (id, nome, resumo, conteudo, conta = '') => {
        const aberta = secoes.includes(id)
        return cartao(TEMA.linha, [
          ui.row({ key: `secao-${id}`, role: 'button', focusable: true, cursor: 'pointer', label: `${aberta ? 'Fechar' : 'Abrir'} ${nome}`, w: 'full', gap: 8, justify: 'between', align: 'center', onPress: clicar(() => { secoes = aberta ? secoes.filter(x => x !== id) : [...secoes, id] }) }, [
            linha([forte(nome, TEMA.texto, { noWrap: true }), conta !== '' && pastilha(AMARELO, TEMA.fundo, conta)]),
            linha([texto(resumo, TEMA.suave, { truncate: true, shrink: true }), texto(aberta ? '▾' : '▸', AZUL.texto, { noWrap: true })], { shrink: true, minW: 0 }),
          ]),
          ...(aberta ? conteudo : []),
        ])
      }
      return [
        cartao(naVez ? tom : TEMA.linha, [ui.row({ key: 'foco', w: 'full', gap: 12, align: 'center' }, [
          ui.col({ w: 84, h: 84, radius: 42, shrink: false, align: 'center', justify: 'center', fill: cor(TEMA.fundo), border: cor(tom) }, so([forte(versao, BRANCO, { size: versao.length > 5 ? 14 : 18, noWrap: true }), adendo !== '' && texto(adendo, TEMA.suave, { size: 10, noWrap: true })])),
          ui.col({ grow: 1, shrink: true, minW: 0, gap: 4 }, so([
            forte(naVez ? naVez.frase : 'Nada rodando agora', TEMA.texto, { size: 14 }),
            texto(naVez ? so([`etapa ${passoDe(naVez) + 1} de 3`, quem, `há ${vivaHa}`]).join(' · ') : ultima ? `última: ${ultima.titulo} · ${ultima.quando ? R.quando(ultima.quando, agora) : 'sem hora'}` : 'nenhum relatório', TEMA.suave),
            !naVez && ultima && ultima.item && linha([resultadoDa(ultima)]),
          ])),
        ])], { fill: cor('#15203D') }),
        ...decisoes, emFrase, ...meio, revezar({ viva }), daVez,
        secao('execucoes', 'Execuções', ultima ? `última: ${ultima.titulo}` : 'nenhum relatório', [...barra('EXECUÇÕES'), ...recados, ...listaSimples()], novas === 0 ? '' : novas === 1 ? '1 não visto' : `${novas} não vistos`),
        secao('prompts', 'Prompts', outros.length === 0 ? 'nenhum prompt esperando' : nomes(outros.slice(0, 3)), listaDe(outros), outros.length ? `${outros.length}` : ''),
        confirmadas.length > 0 && secao('confirmacoes', 'Confirmações', `${confirmadas.length}`, confirmadas.flatMap(confirmacao)),
        secao('sessao', 'Sessão', 'OpenCode', [sessaoAqui]),
      ]
    }

    // C, a padrão: números no topo e a linha do tempo.
    const numeros = [
      [gerados.filter(p => p.andando).length, 'em andamento', AZUL.texto], [novas, 'para você ver', AMARELO],
      [doPeriodo.filter(i => i.selo === 'testes ok').length, 'testes ok', VERDE.texto], [doPeriodo.filter(i => i.selo === 'falhas conhecidas').length, 'com falhas', LARANJA.texto],
    ]
    const caminho = passo => linha([['Prompt', BLOCOS.Áudio], ['Execução', BLOCOS.Execução], ['Leitura', BLOCOS.Leitura]].slice(0, opcao('leitura') ? 3 : 2).map(([nome, tom], i) => (
      i === 0 && passo.semPrompt ? pastilha(TEMA.fundo, TEMA.suave, 'sem prompt')
        : i > passo.atual ? pastilha(TEMA.fundo, TEMA.suave, `○ ${nome}`)
        : i === passo.atual && passo.reaberto ? pastilha(VERMELHO.faixa, BRANCO, `✗ ${nome}`)
        : pastilha(tom.fundo, tom.letra, `${i < passo.atual ? '✓' : '●'} ${nome}`)
    )), { gap: 4, shrink: false })
    const quantas = rodando.length + visiveis.length
    const risco = ligado => ui.row({ w: 2, grow: 1, fill: cor(ligado ? TEMA.linha : TEMA.cartao) }, [])
    const marco = (pos, hex, nome, embaixo, meioDele, fim) => ui.row({ w: 'full', h: 38, gap: 8, align: 'center' }, so([
      ui.col({ w: 12, h: 38, shrink: false, align: 'center' }, [risco(pos > 0), ui.row({ w: 9, h: 9, radius: 5, shrink: false, fill: cor(hex) }, []), risco(pos < quantas - 1)]),
      ui.col({ minW: 78, shrink: false }, [nome, embaixo]),
      meioDele,
      ui.row({ grow: 1, shrink: true, minW: 0, gap: 6, align: 'center', justify: 'end' }, so(fim)),
    ]))
    return [
      ...decisoes, emFrase, ...meio, revezar({ viva }), daVez,
      ui.row({ key: 'numeros', w: 'full', gap: 6 }, numeros.map(([n, nome, hex]) => ui.col({ key: `numero-${nome}`, w: '25%', grow: 1, shrink: true, minW: 0, px: 9, py: 5, radius: 8, fill: cor(TEMA.cartao), border: cor(n ? hex : TEMA.linha) }, [
        forte(`${n}`, n ? hex : TEMA.suave, { size: 18, tabular: true, noWrap: true }), texto(nome, TEMA.suave, { truncate: true }),
      ]))),
      ...listaDe(outros),
      cartao(TEMA.linha, [
        ...barra('LINHA DO TEMPO'), ...recados,
        ui.col({ key: 'linha-do-tempo', w: 'full' }, [
          ...rodando.map((p, i) => marco(i, AZUL.borda, forte(p.titulo, AZUL.texto, { noWrap: true }), texto('agora', TEMA.suave), caminho({ atual: 1 }), [andamentoDe(p)])),
          ...visiveis.map((l, i) => marco(rodando.length + i, !l.item || l.item.selo === 'sem número de teste' ? TEMA.suave : l.item.selo === 'testes ok' ? '#22C55E' : '#FACC15', nomeDaLinha(l), hora(l),
            l.item && caminho(R.passoDoItem(l.item) || { atual: 2 }), [l.novo && ponto(), resultadoDa(l)])),
        ]),
      ]),
      cartao(TEMA.linha, [sessaoAqui]), caixaDasConfirmacoes(tela),
    ]
  }

  const lista = (dir, tela, agora, sessao) => {
    const { projeto } = tela
    if (!projeto) return [cabecalho(dir, tela), cartaoDoIdioma(dir), ...alertas(dir, tela), tela.erro === '' && texto('Lendo os relatórios…', TEMA.suave)]
    const prompts = tela.prompts && tela.prompts.lista ? tela.prompts : null
    const gerados = prompts ? prompts.lista : []
    const procura = busca.Text()
    const padrao = periodo === 'recentes' && procura.trim() === ''
    const vale = R.filtro(periodo, procura, agora)
    const filtra = padrao && opcao('leitura') && opcao('soAbertos')
    const reaberto = i => !!i.leitura && i.leitura.ciclo === 'reaberto ✗'
    const doPeriodo = projeto.itens.filter(i => vale(i.titulo, i.quando))
    const itens = filtra ? doPeriodo.filter(i => !i.leitura || reaberto(i) || recemLida(i, agora)) : doPeriodo
    const aMostra = padrao ? itens.slice(0, NA_LISTA) : itens
    const encerrado = p => p.estado === 'executado' || p.estado === 'descartado'
    const daLista = gerados.filter(p => (padrao ? !encerrado(p) || trocado(p, agora) || concluidaNoVsCode(p, agora) : vale(p.titulo, p.mtimeMs)))
    const historico = prompts ? R.comAdendosAntigos(prompts.historico, projeto.itens) : []
    const vezes = padrao ? historico.slice(-NA_LISTA) : historico.filter(v => vale(v.versao, Date.parse(v.hora)))
    const lidos = vistos.Get()
    const novo = i => lidos[R.chave(projeto.pasta, i.nome)] !== i.mtimeMs
    const novos = itens.filter(novo).length
    const aMarcar = aMostra.filter(novo)
    const abertos = doPeriodo.filter(i => i.leitura === null).length
    const reabertos = doPeriodo.filter(reaberto).length
    const achados = itens.length + daLista.length
    const espera = prompts && opcao('permissao') ? prompts.pendentes.filter(p => !tela.adiados.includes(marcaDe(p))) : []
    const topo = [cabecalho(dir, tela), cartaoDosVideos(tela), avisoSemConfirmacao(tela), cartaoDoIdioma(dir), cartaoDasSkins(), faixaDoAutomatico(dir, tela, sessao), ...alertas(dir, tela)]
    if (skinAtual() !== 'classica') return [...topo, ...comSkin(dir, tela, agora, sessao, { gerados, padrao, vale, doPeriodo, daLista, historico, novo, espera, reaberto })]
    return [
      ...topo,
      ...cartoesDeDecisao(dir, tela),
      ...(prompts && prompts.fases ? prompts.fases : []).filter(f => opcao('leitura') || f.tom === 'execucao').map(f => quadroDeFases(f, agora)),
      cartaoDasParadas(tela),
      // Uma fila em andamento continua à vista mesmo com a permissão desligada: é por aqui que ela para.
      prompts && cartaoDaFila(dir, sessao, tela, espera),
      cartaoDoRevezamento(tela, espera.length === 0 || !foraExecutar(tela)),
      prompts && (opcao('permissao') || prompts.fila || prompts.contagem || tela.pergunta) && cartaoDaVez(dir, sessao, tela, espera, agora),
      cartaoDasSessoes(dir, sessao, tela, agora),
      ...(projeto.itens.length + gerados.length > 0 ? filtros(tela, padrao, projeto.itens.length - aMostra.length + gerados.filter(encerrado).length) : []),
      ...(listaDePrompts(dir, tela, daLista, agora) || []),
      ...[
        pontas([
          titulo(padrao ? 'RELATÓRIOS' : `RELATÓRIOS · ${(periodo === 'recentes' ? 'Todas as datas' : nomeDoPeriodo(periodo)).toUpperCase()}`),
          !padrao && texto(achados === 0 ? 'nada encontrado' : achados === 1 ? '1 encontrado' : `${achados} encontrados`, achados ? VERDE.texto : AMARELO),
          aMarcar.length > 0 && botao('marcar-tudo', `Marcar ${aMarcar.length} como ${aMarcar.length === 1 ? 'visto' : 'vistos'}`, () => {
            marcar(aMarcar.map(item => ({ pasta: projeto.pasta, item })))
            mudou.Fire()
          }, { label: 'Marcar tudo como visto' }),
          parado ? texto('pausado', AMARELO) : tela.verificado > 0 && texto(`às ${R.hora(tela.verificado)}`, TEMA.suave, { tabular: true }),
        ], { wrap: true }),
        pontas([
          forte(I.cru(projeto.rotulo), TEMA.texto, { size: 13, truncate: true }),
          projeto.situacao === 'ausente' && texto('sem a pasta relatorios_execucoes', TEMA.suave),
          projeto.situacao === 'ok' && linha([
            itens.length === 0 && texto(!padrao ? 'nenhum relatório' : filtra ? '✓' : 'nada hoje nem ontem', padrao && filtra ? VERDE.texto : TEMA.suave),
            novos > 0 && forte(novos === 1 ? '1 não visto' : `${novos} não vistos`, AMARELO),
            novos === 0 && itens.length > 0 && texto('todos vistos', TEMA.suave),
            opcao('leitura') && abertos > 0 && texto(`${abertos} em aberto`, LARANJA.texto),
            opcao('leitura') && reabertos > 0 && forte(`${reabertos} ${reabertos === 1 ? 'reaberto' : 'reabertos'}`, VERMELHO.texto),
          ]),
        ], { wrap: true }),
        tela.git && tela.git.texto !== '' && !tela.git.erro && texto(tela.git.texto, VERDE.texto),
        projeto.situacao === 'ausente' && texto('Este projeto ainda não tem relatórios. A pasta nasce na primeira alteração de arquivo.', TEMA.suave),
        ...(opcao('leitura') && abertos > 0 ? avisosDaLeitura(tela) : []),
        projeto.leituras !== '' && texto(`Leituras: ${projeto.leituras}`, VERMELHO.texto),
        ...aMostra.map(item => naLista(dir, tela, item, agora)),
      ],
      cartaoDoHistorico(dir, tela, vezes, agora),
      caixaDasConfirmacoes(tela),
    ]
  }

  const relatorio = (dir, tela, sessao) => {
    const { lido, projeto, aberto } = tela
    const item = projeto && projeto.itens.find(i => i.nome === aberto)
    const nome = item ? item.titulo : aberto
    const leitura = lido && lido.leitura
    const textoLeitura = leitura ? leitura.texto.slice(0, LIMITE_TELA_LEITURA) : ''
    const prompt = lido && lido.prompt
    const textoPrompt = prompt ? prompt.texto.slice(0, LIMITE_TELA_LEITURA) : ''
    const espaco = LIMITE_TELA - textoLeitura.length - textoPrompt.length
    const passo = item && opcao('leitura') ? R.passoDoItem(item) : null
    const horaDaLeitura = ms => {
      if (!ms) return 'leitura sem horário'
      return `leitura ${R.numeroDoDia(ms) === R.numeroDoDia(item.quando) ? '' : `em ${R.dia(ms)} `}às ${R.hora(ms)}`
    }
    const copiarTudo = () => {
      const falha = lido.falhaLeitura || lido.falhaPrompt
      if (falha) return Toast.Info(`Não foi possível copiar: ${falha}`)
      System.CopyText(R.partesJuntas(`# ${nome}\n${lido.quem ? `\n${lido.quem}` : ''}`, leitura, lido, prompt))
      Toast.Info([leitura, lido, prompt].some(p => p && p.cortado) ? 'Tudo copiado; do arquivo grande demais, só o começo' : 'Tudo copiado')
    }
    const tituloDoBloco = (fundo, nomeDele, copia, cor, quem) => ui.col({ gap: 3, w: 'full' }, so([pontas([etiqueta(fundo, nomeDele), copia], { wrap: true }), quem && forte(quem, cor, { size: 11 })]))
    // A lista vem da mais nova para a mais antiga: a seta da esquerda vai para a anterior, a da direita para a seguinte.
    const irmaos = projeto ? projeto.itens : []
    const aqui = irmaos.findIndex(i => i.nome === aberto)
    const seta = (key, sinal, nomeDela, alvo) => alvo
      ? botao(key, sinal, () => abrir(dir, projeto.pasta, alvo), { label: `${nomeDela}: ${alvo.titulo}` })
      : ui.row({ px: 10 }, [texto(sinal, TEMA.linha, { noWrap: true })])
    return [
      pontas([linha([botao('voltar', '← Voltar', () => {
        tela.aberto = ''
        tela.lido = null
        mudou.Fire()
      }), lido && !lido.erro && botao('copiar-tudo', 'Copiar tudo', copiarTudo)]),
      aqui >= 0 && irmaos.length > 1 && linha([
        seta('anterior', '<', 'Versão anterior', irmaos[aqui + 1]),
        texto(`${irmaos.length - aqui} de ${irmaos.length}`, TEMA.suave, { tabular: true, noWrap: true }),
        seta('proximo', '>', 'Próxima versão', irmaos[aqui - 1]),
      ])], { wrap: true }),
      cartao(TEMA.linha, [
        pontas([
          forte(nome, TEMA.texto, { size: 13 }),
          item && linha([
            texto(R.CURTO[item.selo], R.COR[item.selo]),
            texto(`· ${R.diaComAno(item.quando)}, ${R.hora(item.quando)}`, TEMA.suave, { tabular: true }),
          ], { gap: 4 }),
        ], { wrap: true }),
        passo && ciclo(passo),
        item && (item.commits || item.detalhe) && texto(I.cru(so([lido && lido.hash ? '' : item.commits, item.detalhe]).join(' · ')), TEMA.suave),
        item && passo && lido && !lido.erro && !lido.falhaLeitura && linha([
          texto(`Ciclo: execução gravada às ${R.hora(item.quando)} · ${leitura ? horaDaLeitura(leitura.quando) : 'aguardando leitura'} ·`, TEMA.suave),
          forte(leitura ? R.CICLO_LONGO[leitura.ciclo] : 'ABERTO', leitura ? R.COR_CICLO[leitura.ciclo] : TEMA.texto),
        ], { wrap: true, gap: 4 }),
        item && lido && lido.hash && texto(`Hash do commit: ${lido.hash}`, TEMA.suave, { selectable: true }),
      ]),
      passo && item.leitura === null && cartao(LARANJA.borda, [
        pontas([
          linha([desenho('livro', 20, 20, '▤', 'Livro com lupa'), forte(situacaoDaLeitura(item, tela, System.Now()), LARANJA.texto)]),
          tela.leitura && tela.leitura.leitor === 'opencode' && !tela.leitura.lendo && !tela.enviando
            && chamada('ler-agora', 'Ler agora', () => pedir(dir, { acao: 'ler', nome: item.nome, sessao }, 'leitura'), `Ler agora a ${nome} com o modelo desta conversa`),
        ], { wrap: true }),
        ...avisosDaLeitura(tela),
      ]),
      !lido && texto('Abrindo…', TEMA.suave),
      lido && lido.erro && texto(`Não foi possível abrir: ${lido.erro}`, VERMELHO.texto),
      lido && !lido.erro && opcao('leitura') && (leitura || lido.falhaLeitura) && cartao(LARANJA.borda, [
        tituloDoBloco(LARANJA.faixa, R.autorDaLeitura(leitura ? leitura.texto : ''), leitura && botao('copiar-leitura', 'Copiar leitura', () => copiar(leitura.texto, leitura.cortado, 'Leitura copiada')), LARANJA.texto, lido.etiquetas && lido.etiquetas.leitura),
        lido.falhaLeitura && texto(`Não foi possível abrir a leitura: ${lido.falhaLeitura}`, VERMELHO.texto),
        leitura && (leitura.cortado || leitura.texto.length > LIMITE_TELA_LEITURA) && texto('Leitura grande: a tela mostra só o começo.', AMARELO),
        leitura && texto(I.cru(textoLeitura), TEMA.texto, { size: 12, selectable: true, w: 'full' }),
      ]),
      lido && !lido.erro && cartao(AZUL.borda, [
        tituloDoBloco(AZUL.faixa, `Relatório da execução · ${nome}`, botao('copiar', 'Copiar relatório', () => copiar(lido.texto, lido.cortado, 'Relatório copiado')), AZUL.texto, lido.etiquetas && `Execução: ${lido.etiquetas.execucao}`),
        lido.etiquetas && forte(`Relatório: ${lido.etiquetas.relatorio}`, AZUL.texto, { size: 11 }),
        (lido.cortado || lido.texto.length > espaco) && texto('Relatório grande: a tela mostra só o começo.', AMARELO),
        // Texto puro: o conteúdo do arquivo nunca é interpretado como HTML ou Markdown.
        texto(I.cru(lido.texto.slice(0, espaco)) || '(arquivo vazio)', TEMA.texto, { size: 12, mono: true, selectable: true, w: 'full' }),
      ]),
      lido && !lido.erro && cartao(VIOLETA.borda, [
        tituloDoBloco(VIOLETA.faixa, `Prompt · ${nome}`, textoPrompt !== '' && botao('copiar-prompt', 'Copiar prompt', () => copiar(prompt.texto, prompt.cortado, 'Prompt copiado')), VIOLETA.texto, prompt && lido.etiquetas && (lido.etiquetas.prompt === 'prompt sem etiqueta' ? lido.etiquetas.prompt : I.cru(lido.etiquetas.prompt))),
        prompt && lido.etiquetas && texto(`Criado por: ${lido.etiquetas.criado === 'não informado' ? lido.etiquetas.criado : I.cru(lido.etiquetas.criado)}`, TEMA.suave),
        lido.falhaPrompt ? texto(`Não foi possível abrir o prompt: ${lido.falhaPrompt}`, VERMELHO.texto) : !prompt && texto('Prompt não encontrado', TEMA.suave),
        prompt && (prompt.cortado || prompt.texto.length > LIMITE_TELA_LEITURA) && texto('Prompt grande: a tela mostra só o começo.', AMARELO),
        prompt && texto(I.cru(textoPrompt) || '(arquivo vazio)', TEMA.texto, { size: 12, mono: true, selectable: true, w: 'full' }),
      ]),
    ]
  }

  ctx.AddPanel({
    id: PAINEL,
    title: 'YPanel',
    description: I.t('Relatórios de execução deste projeto'),
    icon: 'ypanel',
    tabTitle: sessao => `YPanel${rotulos[sessao] ? ` · ${rotulos[sessao]}` : ''}`,
    render: (view, props) => {
      atual = { dir: props.directory, sessao: props.sessionId }
      acertarIdioma()
      const tela = telaDe(props.directory)
      // Outra conversa da mesma pasta: o automático, a contagem e a pergunta eram da anterior.
      if (tela.sessao !== props.sessionId) {
        if (tela.sessao) Object.assign(tela, { pedido: 0, pergunta: null, desligando: false, travando: '', tentou: false, escolhas: null, contaAte: 0, prompts: tela.prompts && { ...tela.prompts, automatico: null, contagem: null } })
        tela.sessao = props.sessionId
      }
      if (tela.projeto) rotulos[props.sessionId] = tela.projeto.rotulo
      return view.Memo('ypanel', `${props.directory}|${mudou.Version()}|${busca.Version()}|${nomeDoFavorito.Version()}|${procuraModelo.Version()}|${vistos.Version()}|${voz.Version()}|${opcoes.Version()}`, () =>
        ui.col({ w: 'full', h: 'full', fill: cor(TEMA.fundo) }, so([
          ui.col({ key: tela.aberto ? 'relatorio' : tela.controles ? 'controles' : 'lista', w: 'full', grow: 1, minH: 0, gap: opcao('compacto') ? 6 : 12, pad: opcao('compacto') ? 8 : 12, scrollY: true },
            so(tela.aberto ? relatorio(props.directory, tela, props.sessionId) : tela.controles ? telaDosControles(props.directory, tela, props.sessionId) : lista(props.directory, tela, System.Now(), props.sessionId))),
          // Fora da rolagem: a explicação fica à vista e não cobre nem empurra os botões.
          !tela.aberto && tela.controles && ui.col({ w: 'full', h: 52, shrink: false, px: 12, py: 8, fill: cor(TEMA.cartao) }, [
            EXPLICA[explicada] ? texto(EXPLICA[explicada], TEMA.texto) : texto('Passe o mouse sobre um botão para ver o que ele faz.', TEMA.suave),
          ]),
        ])))
    },
  })

  // OpenCode sem este lugar: os botões ficam só no painel.
  try {
    ctx.AddSlot({
      id: 'decisoes',
      at: 'composer.before',
      render: (view, props) => {
        const sessao = props && props.sessionId
        const dir = sessao && (props.directory || (Sessions.Get(sessao) || {}).directory)
        conversa = dir ? { dir, sessao } : null
        if (!dir) return null
        acertarIdioma()
        return view.Memo('ypanel-decisoes', `${sessao}|${mudou.Version()}|${opcoes.Version()}`, () => naConversa(dir, sessao))
      },
    })
  } catch {}

  ctx.AddCommand({
    id: 'abrir',
    title: I.t('YPanel: abrir o painel de relatórios'),
    slash: { name: 'YPanel' },
    requiresSession: true,
    run: () => Layout.OpenPanel(PAINEL),
  })

  Object.assign(clique, { mudou: () => mudou.Fire(), agora: () => System.Now() })
  App.ReducedMotionChanged.Connect(() => mudou.Fire())
  ctx.Disposing.Connect(() => {
    fim = true
  })

  // Lê com o painel à vista. Com a voz ligada, também com ele atrás de outra aba; fechado, não há trabalho nenhum.
  task.spawn(async () => {
    while (!fim) {
      await task.wait(1)
      if (!fim && clique.id && !clique.correndo.has(clique.id) && System.Now() - clique.hora >= CONFIRMA_CLIQUE) {
        clique.id = ''
        mudou.Fire()
      }
      if (!fim && !parado && conversa && System.Now() - (telaDe(conversa.dir).decididas || 0) >= SEGUNDOS * 1000) await verDecisoes(conversa.dir)
      if (fim || parado || !atual) continue
      const estado = Layout.PanelState(PAINEL, atual.sessao)
      const tela = telaDe(atual.dir)
      if (estado === 'closed' || (estado !== 'visible' && !voz.Get() && !(tela.prompts && tela.prompts.automatico))) continue
      if (tela.recem && System.Now() >= tela.recem.ate) {
        tela.recem = null
        mudou.Fire()
      }
      // Os segundos da contagem.
      if (tela.contaAte > 0 && estado === 'visible') mudou.Fire()
      // Terminada a contagem, mostra logo o envio.
      if (tela.contaAte > 0 && System.Now() > tela.contaAte + 1000) {
        tela.contaAte = 0
        tela.pedido = 0
      }
      if (System.Now() - tela.pedido >= SEGUNDOS * 1000) await atualizar(atual.dir)
      // À parte da volta do painel: uma cópia pequena passa em poucos segundos.
      else if (estado === 'visible' && tela.backup && System.Now() - (tela.backupEm || 0) >= 2000) {
        tela.backupEm = System.Now()
        const { backup } = await chamar(atual.dir, 'favoritos', { acao: 'ver-backup' }).catch(() => ({}))
        if (backup && JSON.stringify(backup) !== JSON.stringify(tela.backup)) {
          tela.backup = backup
          mudou.Fire()
        }
      }
    }
  })
})
