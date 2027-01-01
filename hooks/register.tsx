import { atom, read, update } from 'claude-code'
import type { ButtonProps, EngineInterface, FsReadTextOptions, Register, RenderChildren } from 'claude-code'

import type { Alerta, Escolha, Etapa, Favorito, Modelo, Montagem, Pergunta, UmAUm, Aberto, Automatico, Ciclo, Contagem, EstadoPrompt, Gravado, Item, Lote, Painel, Pedidas, Pedido, Projeto, Prompt, Prompts, Programa, Registro, Revezamento, Selo, Sessao, Trava } from '../types'
import { abrirLeitura, abrirPrompt, comLeituras, dentroDe, lerArquivo, lerSessoes, listar, mascarar, projetoEm, raizDaPasta, versaoDe } from './leitura'
import { RESOLVI, abertaNoVizinho, abertasNoVizinho, citadosEm, decidirNoDisco, lerDecisoes, lerRespondidas, textoDaConfirmada, raizesDosProjetos, respondidaAntes, respostaAoChat, respostaNoChat, textoDaRespondida, textoDoVizinho } from './dejavu'
import type { AcaoDaDecisao, Decisao, NoChat, Respondida } from './dejavu'
import type { Leitor } from './leitura'
import type { Backup } from './favoritos'
import { DEEPSEEK, MODELOS_CLAUDE, escolherDispositivo, lerBackup, lerFavoritos, lerModelos, mesmaCombinacao, quemFaz, removerFavorito, salvarFavorito } from './favoritos'
import { anotarAutores, arquivosCitados, etiquetasDe, lerAutores, montador, partesJuntas, quemFez } from './completos'
import { anotarBloqueio, ehPedidoDeLeitura, semQuemEnviou, comNomeProtegido, conferirColado, corrigirNomes, envioFalhou, falaDoBloqueio, pareceColado, podeDescartar, podeRecomecar, repeticaoDe, textoDaRecusa, fasesDe, emLeitura, gravarLendo, registroDaVersao, antigoParaFila, acaoDaTrava, avancarUm, chatAberto, comPrompts, ESPERA_DA_RESERVA, foiEnviada, lerTrava, loteDe, mudarTrava, parouNoMeio, passoDaTrava, perdeuEste, rastroDe, reservar, reservarLeitura, sairDaTrava, SemVez, temVez, textoDoBloqueio, LEITURA_ANTIGA, LIMITE_LOTE, andamentoDe, tempoComum, anotar, cabeNaFila, comandoDe, filaNoDisco, pedidoDeLeitura, podePedirLeitura, emExecucao, esperaDecisao, gravarRegistro, lerPrompts, passoDoItem, podeExecutar, trava, versaoDoRegistro, LEITORES, gravarQuemLe, lerQuemLe, ETAPAS, PROGRAMAS, claudeFechado, etiquetaNaoCombina, foraDaEtapa, lerRevezamento, mudarRevezamento } from './prompts'
import type { AcaoDaTrava, Escritor, Eu, PassoDoCiclo, QuemLe, Recusa } from './prompts'
import { DO_CHAT, gravarChave, gravarCommit, guardarChat, lerChat, lerCommit, mudarChat, quemLeSozinho } from './escolhas'
import { comandoGit, pastaVazia, preparar, projetoValido, regraDosRelatorios, temGit } from './preparo'
import { avisoDosDeFora, hashDaVersao, marcasDe, salvarVersao } from './salvar'
import type { Git } from './salvar'
import { audioDe, AVISO_GRAVADA, CAMINHO_DA_VOZ, COMANDO_CONFIGURAR, COMANDO_VIDEO, COMANDO_IDIOMA, COMANDO_VOZ, FALTA_VOZ, falado, falaDaLeitura, falasDosPrompts, frase, paradasDe, pedidosDe, SEM_VOZ, SO_GRAVADA, sonsDe, variaveisDaVoz, VOZ_ESPANHOLA } from './voz'
import type { Abrir, Audio, Fala, Parada } from './voz'
import { LOGO } from './logo'
import { CHAVE, MINIATURA, anel, pontoDaLinha, LOGO_LADO, NOME, OLHO, ICONE_CLICADO, botaoIcone, LAPIS, SINAL_BACKUP, iconeDoBloco, pilula, seloRedondo, topo, lerFases, lerTermometro, quadroDeFases, termometro } from './botoes'
import type { Bloco, Tom, Termometro } from './botoes'
import { HOLOFOTE } from './holofote'
import { cru, IDIOMAS, idiomaAtual, idiomaDe, t, usarIdioma } from './idiomas'
import type { Idioma } from './idiomas'
import { CUBO, ENGRENAGEM, LIVRO, PAUSA, setaDoBloco } from './icones'

// Todo aviso rápido passa por aqui: é onde ele é traduzido.
const mostrarAviso = ($: EngineInterface, texto: string) => $.ui.toast(t(texto))

const PANE = 'relatorios'
const COMANDOS = ['relatorios', 'YPanel'] as const
const PASSO = 5_000
const PISCA = 800
const INTERVALO = 10_000
const INTERVALO_AUSENTE = 15_000
// Um desenho aceita 100.000 caracteres no total.
const LIMITE_TELA = 90_000
const LIMITE_TELA_LEITURA = 30_000
// Pasta comum das leituras, do pastas.json; vazia, elas ficam em relatorios_execucoes\leituras do projeto.
let leiturasComuns = ''
const SEGUNDOS = 10
// Por quanto tempo aparecem "concluído ✓" e "leitura gravada ✓".
const BREVE = 20_000
const LEITURA_BREVE = 60_000
// "lendo…" fica ao menos este tempo, mesmo que a leitura seja instantânea.
const LENDO_MINIMO = 5_000
// Fundo próprio, sempre escuro: toda cor de texto abaixo é legível nele, com o aplicativo claro ou escuro.
const TEMA = { fundo: '#0B1220', cartao: '#131C2E', linha: '#33445F', texto: '#E6EDF7', suave: '#A3B3C9' }
// Azul é sempre a execução (prompt e relatório); laranja, a leitura; violeta, o automático.
const AZUL = { faixa: '#1D4ED8', borda: '#3B82F6', texto: '#7DB4FF' }
const LARANJA = { faixa: '#C2410C', borda: '#F97316', texto: '#FDA65B' }
const VERDE = { faixa: '#15803D', texto: '#4ADE80' }
const VERMELHO = { faixa: '#B91C1C', borda: '#F87171', texto: '#FCA5A5' }
const VIOLETA = { faixa: '#6D28D9', borda: '#A78BFA', texto: '#C4B5FD' }
const AMARELO = '#FDE047'
const BRANCO = '#FFFFFF'
const CINZA = '#475569'
const PASSOS = ['Prompt', 'Execução', 'Leitura', 'Fechado']
const SELO_PROMPT: Record<EstadoPrompt, [string, string]> = {
  gerado: [AZUL.faixa, '⏳ gerado'],
  antigo: [CINZA, '⌛ antigo'],
  aprovado: [VERDE.faixa, '✓ aprovado'],
  'aprovado (todos)': [VERDE.faixa, '✓ aprovado (todos)'],
  'aprovado (um a um)': [VERDE.faixa, '✓ aprovado (um a um)'],
  executando: [AZUL.faixa, '▶ executando'],
  'executando automaticamente': [VIOLETA.faixa, '▶ automático'],
  executado: [VERDE.faixa, '✓ executado'],
  descartado: [CINZA, '– descartado'],
  sumiu: [VERMELHO.faixa, '✗ sumiu'],
  alterado: [VERMELHO.faixa, '! alterado'],
  'inválido': [VERMELHO.faixa, '! inválido'],
  'do OpenCode': [CINZA, 'do OpenCode, aguardando execução'],
}
const COR_SESSAO: Record<Sessao['situacao'], string> = {
  'esperando você': AMARELO,
  trabalhando: VERDE.texto,
  parada: TEMA.suave,
  desconhecida: TEMA.suave,
}
const COR: Record<Selo, string> = {
  'testes ok': VERDE.texto,
  'falhas conhecidas': AMARELO,
  'sem número de teste': TEMA.suave,
}
const CURTO: Record<Selo, string> = {
  'testes ok': '✓ ok',
  'falhas conhecidas': '! falhas conhecidas',
  'sem número de teste': 'sem teste',
}
const COR_CICLO: Record<Ciclo, string> = {
  'fechado ✔': VERDE.texto,
  'fechado ⚠': AMARELO,
  'reaberto ✗': VERMELHO.texto,
  'fechado ?': TEMA.suave,
}
const CICLO_LONGO: Record<Ciclo, string> = {
  'fechado ✔': 'FECHADO',
  'fechado ⚠': 'FECHADO COM RESSALVA',
  'reaberto ✗': 'REABERTO',
  'fechado ?': 'FECHADO, SITUAÇÃO DESCONHECIDA',
}
const RESUMO_LEITURA: Record<Ciclo, string> = {
  'fechado ✔': 'lida ✓',
  'fechado ⚠': 'lida ✓ · ressalva',
  'reaberto ✗': 'lida ✗ · reaberto',
  'fechado ?': 'lida · sem situação',
}
// O resultado dos testes num selo que se lê de longe: fundo, letra e texto.
const SELO_TESTES: Record<Selo, [string, string, string]> = {
  'testes ok': ['#14532D', '#86EFAC', '✓ testes ok'],
  'falhas conhecidas': ['#4A3410', AMARELO, '! falhas conhecidas'],
  'sem número de teste': [TEMA.linha, TEMA.texto, 'sem teste'],
}
// Os desenhos da tela principal. Vale para todos os chats, como o idioma.
type Skin = keyof typeof MINIATURA
const SKINS: [Skin, string, string][] = [
  ['C', 'Linha do tempo', 'Números no topo e o caminho de cada versão. É a padrão.'],
  ['A', 'Organizada', 'Tudo à vista, numa lista só.'],
  ['B', 'Abas', 'Uma lista por vez, com a etapa de agora acesa.'],
  ['D', 'Colunas', 'Cada versão anda de uma etapa para a outra.'],
  ['E', 'Foco', 'O que acontece agora; o resto abre com um clique.'],
  ['classica', 'Original', 'O desenho de antes, com todos os detalhes.'],
]
// Layout compacto: linhas do histórico por vez e espaço vertical entre blocos.
const HISTORICO_POR_VEZ = 6
// "v31 adendo 1" vira "v31" e "adendo 1".
const partida = (versao: string) => [versao.split(' ', 1)[0]!, versao.split(' ').slice(1).join(' ')] as const
const NA_LISTA = 5
const RENTE = 0.25
const DIA = 86_400_000
// v167: chave nova; a antiga ('avisar') guardava um desligado de teste e não é mais lida.
const PREFERENCIA = 'avisosLigados'

const painel = atom({ plugin: 'ypanel-claude-code', key: 'painel' } as const, { erro: '', projetos: [] } as Painel, { shape: '3' })
const sessoes = atom({ plugin: 'ypanel-claude-code', key: 'sessoes' } as const, [] as Sessao[] | null, { shape: '1' })
const vistos = atom({ plugin: 'ypanel-claude-code', key: 'vistos' } as const, {} as Record<string, number>, { shape: '1' })
const avisar = atom({ plugin: 'ypanel-claude-code', key: 'avisar' } as const, true as boolean, { shape: '1' })
const mostrarLeitura = atom({ plugin: 'ypanel-claude-code', key: 'mostrarLeitura' } as const, true as boolean, { shape: '1' })
const soAbertos = atom({ plugin: 'ypanel-claude-code', key: 'soAbertos' } as const, false as boolean, { shape: '1' })
const pausado = atom({ plugin: 'ypanel-claude-code', key: 'pausado' } as const, false as boolean, { shape: '1' })
const busca = atom({ plugin: 'ypanel-claude-code', key: 'busca' } as const, '' as string, { shape: '1' })
const periodo = atom({ plugin: 'ypanel-claude-code', key: 'periodo' } as const, 'recentes' as string, { shape: '1' })
const controles = atom({ plugin: 'ypanel-claude-code', key: 'controles' } as const, false as boolean, { shape: '1' })
const compacto = atom({ plugin: 'ypanel-claude-code', key: 'compacto' } as const, true as boolean, { shape: '1' })
// O que cada chave dos Controles faz, no espaço fixo no fim da tela.
const EXPLICA: Record<string, string> = {
  'pedir-permissao': 'Ligada, prompt novo abre um card e espera a sua escolha. Desligada, ele só aparece na lista, e o automático deste chat não funciona.',
  'confirmar-antes': 'Ligado, nenhum prompt sai sem a sua escolha, a não ser com Processar sem confirmação. Desligado, o automático envia sozinho após 10 s.',
  'sem-confirmacao': 'Ligada, prompt novo executa sem o seu clique. Atenção: qualquer programa que grave um prompt válido na pasta prompts inicia uma execução.',
  'fila-prompts': 'Ligada, vários prompts saem em ordem, um depois do outro. Desligada, vale um por vez, a não ser que você escolha Executar todos.',
  'mostrar-vscode': 'Mostra o que está em execução no VS Code. Não muda a execução, só o que aparece aqui.',
  automatico: 'Ligado, os prompts novos vão para este chat. Não muda o dos outros chats. Pausar e Cancelar também valem só aqui.',
  trava: 'Vale para todo o projeto, nos três programas. Ligada, só um chat por vez fica com o automático ativo; os outros esperam. O clique em Executar não depende dela.',
  'mostrar-leitura': 'Mostra se cada relatório já foi lido e conferido.',
  'quem-le': 'Só o escolhido lê este projeto. OpenCode usa o modelo da conversa dele; Claude, o do chat com a leitura ligada.',
  'so-abertos': 'Esconde os relatórios já fechados. Ficam só os em aberto e os reabertos.',
  'leitor-auto': 'Ligada, cada relatório novo é lido e conferido por este chat, um por vez. Dois chats nunca leem a mesma versão.',
  compacto: 'Linhas menores, para caber mais na tela. Desligado, volta o desenho maior.',
  avisar: 'Mostra um aviso rápido na tela quando chega novidade, como um relatório novo.',
  'avisos-cards': 'Avisa na tela quando um prompt espera a sua escolha. Depende de Avisos na tela.',
  voz: 'Fala em voz alta cada etapa do ciclo: prompt, execução, leitura e fechamento. Vale em todos os chats, como o alto-falante no topo.',
  'repetir-voz': 'Enquanto o programa pedido não abre, a voz lembra a cada 3 minutos, mais baixo. Vale em todos os chats.',
  'quem-fala': 'Vozes que já vêm no Windows, no idioma do painel, sem internet. Valem em todos os chats.',
  ritmo: 'A velocidade da fala, em todos os chats.',
  'voz-gravada': 'A gravação não fala o número da versão.',
  ouvir: 'Fala uma frase com a voz e o ritmo escolhidos, mesmo com o som desligado.',
  'commit-auto': 'Em projeto novo, guarda no git deste computador só os arquivos que o relatório da versão cita. Não envia ao GitHub. Vale para todo o projeto.',
  animacoes: 'Movimento dos ícones, das bolinhas e das setinhas. Desligadas, eles ficam parados.',
  pausar: 'O painel procura novidades a cada 10 s. Pausada, ele não muda até você retomar.',
}
const videosAbertos = atom({ plugin: 'ypanel-claude-code', key: 'videosAbertos' } as const, false as boolean, { shape: '1' })
// Os vídeos da Ajuda: arquivo em videos/<idioma>/, ícone, nome e cor. O mesmo conteúdo vai no YPanel do OpenCode.
const VIDEOS: [string, string, string, string][] = [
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
// Os blocos dos Controles: fundo do cabeçalho, moldura e texto.
const BLOCOS: Record<Bloco, { fundo: string; borda: string; texto: string }> = {
  Execução: { fundo: '#1A2D52', borda: AZUL.borda, texto: AZUL.texto },
  Leitura: { fundo: '#38281F', borda: LARANJA.borda, texto: LARANJA.texto },
  'Modo Revezamento': { fundo: '#12343A', borda: '#14B8A6', texto: '#5EEAD4' },
  Áudio: { fundo: '#2B2650', borda: VIOLETA.borda, texto: VIOLETA.texto },
  'Avisos e tela': { fundo: '#173529', borda: '#22C55E', texto: VERDE.texto },
  Backup: { fundo: '#12304A', borda: '#0EA5E9', texto: '#7DD3FC' },
}
const ESTADO_DO_BACKUP: Record<Backup['estado'], string> = {
  'em dia': 'Em dia: cada mudança é copiada na hora.',
  conferindo: 'Conferindo e copiando os arquivos.',
  parado: 'Parado: o dispositivo escolhido não está pronto.',
  desligada: 'A Sincronia está desligada: nada está sendo copiado.',
}
const AVISO_DA_TROCA = 'A primeira cópia é completa e pode demorar. O dispositivo atual guarda o que já tem, mas para de ser atualizado.'
// O VS Code só aceita texto no botão. O \ufe0e pede o sinal de um traço, não o emoji colorido.
const SINAL = { Skins: '\u{1f3a8}', Som: '\u{1f50a}', Mudo: '\u{1f507}', Idioma: '\u{1f310}', Controles: '\u2699\ufe0e', Pausar: '\u23f8\ufe0e', Retomar: '\u25b6\ufe0e', Vídeos: '\u{1f526}\u{1f3ac}' }
// Lá o interruptor também é texto: a bolinha colorida mostra o lado e a cor.
const INTERRUPTOR = { ligado: '━🟢', desligado: '🔴━', espera: '━🟡' }
// O que o interruptor já mostra não se repete em palavra.
const OBVIO = /^((DES)?LIGAD[AO]S?|ATIVA|PAUSADA)$/
const SEM_CONFIRMACAO = 'Sem confirmação: prompt novo roda sozinho em 10 s'
// Fica sempre à vista, junto da escolha da voz.
const VOZ_DE_IA = 'Voz gerada por inteligência artificial.'
const SO_AS_GRAVADAS = 'O aviso fala das vozes gravadas, não da voz do Windows.'
const SEM_LEITOR = 'Nenhuma conversa do Claude está com a leitura automática ligada neste projeto. Ligue numa delas ou escolha outro leitor, nos Controles.'
// O nome vem do próprio arquivo: cada leitor assina na segunda linha.
const autorDaLeitura = (texto: string) => /^Leitura do [^·\n]{1,40}(?= ·)/m.exec(texto)?.[0] ?? 'Leitura'
const LINK_EXPLICA = 'https://ypanel.invalid/ver-explicacao'
const explicando = atom({ plugin: 'ypanel-claude-code', key: 'explicando' } as const, '', { shape: '1' })
// Os Controles abrem sempre com todos os blocos fechados; enquanto a tela está aberta, vale o que a pessoa abrir ou fechar.
const FECHADOS_AO_ABRIR: Bloco[] = ['Execução', 'Leitura', 'Modo Revezamento', 'Áudio', 'Avisos e tela', 'Backup']
const ETAPA = { criar: 'Criar', executar: 'Executar', ler: 'Ler' }
// As cores do desenho aprovado do Modo Revezamento.
const REVEZA = { cartao: '#0C172B', borda: '#24406B', dentro: '#070E1C', campo: '#3A64A3', faixa: '#12306B', uso: '#0D2540', bordaUso: '#5FE3A1', rotulo: '#9DB0CF' }
// Quantos modelos do OpenCode aparecem por vez: ele pode ter centenas.
const MODELOS_NA_LISTA = 8
const MONTAGEM: Montagem = { id: '', nome: '', aberta: '', procura: '', removendo: false, criar: 'Claude Desktop', executar: 'VS Code', ler: 'Claude Desktop' }
const RESUMO_DO_REVEZAMENTO = (r: Revezamento) => `Cria: ${quemFaz(r, 'criar')} → Executa: ${quemFaz(r, 'executar')} → Lê: ${quemFaz(r, 'ler')}`
const ESTA_CRIANDO = (r: Revezamento) => `Este chat está criando com o ${r.modelos?.criar?.nome}.`
const REVEZAMENTO_ILEGIVEL = 'O Modo Revezamento está ilegível: ninguém executa nem lê até você escolher de novo.'
const gruposFechados = atom({ plugin: 'ypanel-claude-code', key: 'gruposFechados' } as const, FECHADOS_AO_ABRIR as string[], { shape: '1' })
const historicoEm = atom({ plugin: 'ypanel-claude-code', key: 'historicoEm' } as const, 0 as number, { shape: '1' })
const aberto = atom({ plugin: 'ypanel-claude-code', key: 'aberto' } as const, null as Aberto, { shape: '1' })
const prompts = atom({ plugin: 'ypanel-claude-code', key: 'prompts' } as const, { pasta: '', erro: '', itens: [], historico: [], lendo: null } as Prompts, { shape: '2' })
const decisoes = atom({ plugin: 'ypanel-claude-code', key: 'decisoes' } as const, { pasta: '', lista: [], respondidas: [], vizinhas: [] } as { pasta: string; lista: Decisao[]; respondidas: Respondida[]; vizinhas: NoChat[] }, { shape: '4' })
// As confirmações que acabaram de chegar: à vista por 5 segundos. Depois, só na caixa, que abre com o clique.
const RECEM = 5_000
const recemConfirmadas = atom({ plugin: 'ypanel-claude-code', key: 'recemConfirmadas' } as const, [] as string[], { shape: '1' })
const verConfirmacoes = atom({ plugin: 'ypanel-claude-code', key: 'verConfirmacoes' } as const, false as boolean, { shape: '1' })
// As decisões que as respostas deste chat citaram, as 10 últimas.
const citados = atom({ plugin: 'ypanel-claude-code', key: 'citados' } as const, [] as string[], { shape: '1' })
const pedirPermissao = atom({ plugin: 'ypanel-claude-code', key: 'pedirPermissao' } as const, true as boolean, { shape: '1' })
const avisosCards = atom({ plugin: 'ypanel-claude-code', key: 'avisosCards' } as const, true as boolean, { shape: '1' })
const repetir = atom({ plugin: 'ypanel-claude-code', key: 'repetir' } as const, true as boolean, { shape: '1' })
const vozGravada = atom({ plugin: 'ypanel-claude-code', key: 'vozGravada' } as const, true as boolean, { shape: '1' })
const voz = atom({ plugin: 'ypanel-claude-code', key: 'voz' } as const, true as boolean, { shape: '1' })
const audio = atom({ plugin: 'ypanel-claude-code', key: 'audio' } as const, audioDe(null) as Audio, { shape: '1' })
const amostra = (quem: Audio['quem']) => `Olá! Esta é a voz ${quem} do YPanel. Vou avisar quando cada etapa começar e terminar: prompt, execução, leitura e ciclo fechado.`
const idioma = atom({ plugin: 'ypanel-claude-code', key: 'idioma' } as const, { escolha: 'windows', windows: 'pt' } as { escolha: 'windows' | Idioma; windows: Idioma }, { shape: '1' })
const skin = atom({ plugin: 'ypanel-claude-code', key: 'skin' } as const, 'C' as Skin, { shape: '1' })
const escolhendoSkin = atom({ plugin: 'ypanel-claude-code', key: 'escolhendoSkin' } as const, false as boolean, { shape: '1' })
const abaDaTela = atom({ plugin: 'ypanel-claude-code', key: 'abaDaTela' } as const, 'execucoes' as string, { shape: '1' })
const secoesAbertas = atom({ plugin: 'ypanel-claude-code', key: 'secoesAbertas' } as const, [] as string[], { shape: '1' })
const buscando = atom({ plugin: 'ypanel-claude-code', key: 'buscando' } as const, false as boolean, { shape: '1' })
const escolhendoIdioma = atom({ plugin: 'ypanel-claude-code', key: 'escolhendoIdioma' } as const, false as boolean, { shape: '1' })
const automatico = atom({ plugin: 'ypanel-claude-code', key: 'automatico' } as const, null as Automatico, { shape: '1' })
const semTrava: Trava = { ligada: true, ativo: null, espera: [] }
const travaAtual = atom({ plugin: 'ypanel-claude-code', key: 'trava' } as const, semTrava as Trava, { shape: '1' })
const revezamento = atom({ plugin: 'ypanel-claude-code', key: 'revezamento' } as const, { ligado: false } as Revezamento, { shape: '1' })
const montagem = atom({ plugin: 'ypanel-claude-code', key: 'montagem' } as const, MONTAGEM as Montagem, { shape: '1' })
const favoritos = atom({ plugin: 'ypanel-claude-code', key: 'favoritos' } as const, { lista: [] } as { lista: Favorito[]; ilegivel?: true }, { shape: '1' })
const doOpenCode = atom({ plugin: 'ypanel-claude-code', key: 'doOpenCode' } as const, [] as Modelo[], { shape: '1' })
// O modelo que a pessoa mandou este chat usar para criar prompts; '' é o do chat.
const criandoCom = atom({ plugin: 'ypanel-claude-code', key: 'criandoCom' } as const, '' as string, { shape: '1' })
const contagem = atom({ plugin: 'ypanel-claude-code', key: 'contagem' } as const, null as Contagem, { shape: '1' })
const backup = atom({ plugin: 'ypanel-claude-code', key: 'backup' } as const, null as Backup | null, { shape: '1' })
const confirmando = atom({ plugin: 'ypanel-claude-code', key: 'confirmando' } as const, '' as string, { shape: '1' })
// Nunca liga sozinha: padrão desligada, e ilegível conta como desligada.
const filaPrompts = atom({ plugin: 'ypanel-claude-code', key: 'filaPrompts' } as const, false as boolean, { shape: '1' })
// Padrão ligada; ilegível conta como ligada: sem a escolha do usuário nada é enviado.
const confirmarAntes = atom({ plugin: 'ypanel-claude-code', key: 'confirmarAntes' } as const, true as boolean, { shape: '1' })
const desligandoConfirma = atom({ plugin: 'ypanel-claude-code', key: 'desligandoConfirma' } as const, false as boolean, { shape: '1' })
const umAUm = atom({ plugin: 'ypanel-claude-code', key: 'umAUm' } as const, null as UmAUm, { shape: '1' })
const pergunta = atom({ plugin: 'ypanel-claude-code', key: 'pergunta' } as const, null as Pergunta, { shape: '1' })
const pulso = atom({ plugin: 'ypanel-claude-code', key: 'pulso' } as const, 0 as number, { shape: '1' })
// O botão que a pessoa acabou de clicar, como "chave|texto".
const clicado = atom({ plugin: 'ypanel-claude-code', key: 'clicado' } as const, '' as string, { shape: '1' })
const apagado = atom({ plugin: 'ypanel-claude-code', key: 'apagado' } as const, false as boolean, { shape: '1' })
const loteAtual = atom({ plugin: 'ypanel-claude-code', key: 'lote' } as const, null as Lote, { shape: '1' })
const confirmaFila = atom({ plugin: 'ypanel-claude-code', key: 'confirmaFila' } as const, [] as Prompt[], { shape: '1' })
const avisoFila = atom({ plugin: 'ypanel-claude-code', key: 'avisoFila' } as const, '' as string, { shape: '1' })
const adiados = atom({ plugin: 'ypanel-claude-code', key: 'adiados' } as const, [] as string[], { shape: '1' })
const ligando = atom({ plugin: 'ypanel-claude-code', key: 'ligando' } as const, false as boolean, { shape: '1' })
const semEnvio = atom({ plugin: 'ypanel-claude-code', key: 'semEnvio' } as const, '' as string, { shape: '1' })
const brilho = atom({ plugin: 'ypanel-claude-code', key: 'brilho' } as const, 2 as number, { shape: '1' })
const mostrarVscode = atom({ plugin: 'ypanel-claude-code', key: 'mostrarVscode' } as const, true as boolean, { shape: '1' })
const animacoes = atom({ plugin: 'ypanel-claude-code', key: 'animacoes' } as const, true as boolean, { shape: '1' })
const reduzido = atom({ plugin: 'ypanel-claude-code', key: 'reduzido' } as const, false as boolean, { shape: '1' })
const concluidas = atom({ plugin: 'ypanel-claude-code', key: 'concluidas' } as const, {} as Record<string, number>, { shape: '1' })
const commitAuto = atom({ plugin: 'ypanel-claude-code', key: 'commitAuto' } as const, true as boolean, { shape: '1' })
const alertas = atom({ plugin: 'ypanel-claude-code', key: 'alertas' } as const, [] as Alerta[], { shape: '1' })
// A pasta que estava vazia quando esta conversa abriu. Fica no estado porque recarregar o painel não pode mudar a resposta.
const projetoNovo = atom({ plugin: 'ypanel-claude-code', key: 'projetoNovo' } as const, '' as string, { shape: '1' })
// A pasta de relatórios que não existia quando esta conversa abriu: se o Claude a criar pelo terminal, ela também fica fora do git.
const semPasta = atom({ plugin: 'ypanel-claude-code', key: 'semPasta' } as const, '' as string, { shape: '1' })
const versao = atom({ plugin: 'ypanel-claude-code', key: 'versao' } as const, '' as string, { shape: '1' })
const exibindo = atom({ plugin: 'ypanel-claude-code', key: 'exibindo' } as const, {} as Record<string, number>, { shape: '1' })
const quemLe = atom({ plugin: 'ypanel-claude-code', key: 'quemLe' } as const, 'claude' as QuemLe, { shape: '1' })
const semLeitor = atom({ plugin: 'ypanel-claude-code', key: 'semLeitor' } as const, false as boolean, { shape: '1' })
const leitorAuto = atom({ plugin: 'ypanel-claude-code', key: 'leitorAuto' } as const, '' as '' | 'aqui', { shape: '2' })
// Versões terminadas que não fecham sozinhas, com o que fazer.
const paradas = atom({ plugin: 'ypanel-claude-code', key: 'paradas' } as const, [] as Parada[], { shape: '1' })
const pedidosAbrir = atom({ plugin: 'ypanel-claude-code', key: 'pedidosAbrir' } as const, [] as Pedido[], { shape: '1' })
const pedidas = atom({ plugin: 'ypanel-claude-code', key: 'pedidas' } as const, {} as Pedidas, { shape: '1' })

const chave = (pasta: string, nome: string) => `${pasta}|${nome}`
const data = (ms: number, opcoes: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', ...opcoes })
const diaDe = (ms: number) => data(ms, { dateStyle: 'short' })
// shortcut: ontem = agora menos 24 h, certo enquanto São Paulo não tiver horário de verão.
const PERIODOS = [
  { value: 'recentes', label: 'Hoje e ontem', dias: 2 },
  { value: 'hoje', label: 'Só hoje', dias: 1 },
  { value: '7', label: 'Últimos 7 dias', dias: 7 },
  { value: '30', label: 'Últimos 30 dias', dias: 30 },
  { value: 'todas', label: 'Todas as datas', dias: 0 },
]
// Um valor fora da lista é um dia, como "24/12/2026".
const noPeriodo = (qual: string, agora: number) => {
  if (qual === 'todas') return () => true
  const quantos = PERIODOS.find(p => p.value === qual)?.dias
  const dias = quantos ? Array.from({ length: quantos }, (_, i) => diaDe(agora - i * DIA)) : [qual]
  return (ms: number) => dias.includes(diaDe(ms))
}
const recentes = (projetos: Projeto[], agora: number) => {
  const vale = noPeriodo('recentes', agora)
  return projetos.map(p => ({ ...p, itens: p.itens.filter(i => vale(i.quando)) }))
}
// "173", "v173" e "173 adendo 2" acham pelo começo de cada palavra do título.
const palavras = (texto: string) =>
  texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean).map(t => t.replace(/^v(?=\d|$)/, '')).filter(Boolean)
const combina = (procura: string) => {
  const termos = palavras(procura)
  return (titulo: string) => {
    const partes = palavras(titulo)
    return termos.every(t => partes.some(p => p.startsWith(t)))
  }
}
const emAberto = (i: Item) => i.leitura === null
const reaberto = (i: Item) => i.leitura?.ciclo === 'reaberto ✗'
// O recém-fechado fica mais um pouco, para dar tempo de ver "leitura gravada ✓".
const pendentes = (projetos: Projeto[], agora: number) =>
  projetos.map(p => ({ ...p, itens: p.itens.filter(i => !i.leitura || reaberto(i) || (agora >= i.leitura.mtimeMs && agora - i.leitura.mtimeMs < LEITURA_BREVE)) }))
const contarCiclo = (itens: Item[]) => {
  const reabertos = itens.filter(reaberto).length
  return { abertos: itens.filter(emAberto).length, reabertos, textoReabertos: `${reabertos} ${reabertos === 1 ? 'reaberto' : 'reabertos'}` }
}
const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e))

const leitor = ($: EngineInterface): Leitor => ({
  read: ((caminho: string, opcoes: FsReadTextOptions) => $.fs.read(caminho, opcoes)) as Leitor['read'],
  list: caminho => $.fs.list(caminho),
  stat: (caminho, opcoes) => $.fs.stat(caminho, opcoes),
  ...relogioDe($),
})

const semSufixo = (pasta: string) => pasta.replace(/[\\/]relatorios_execucoes[\\/]?$/i, '')
const nomeDaPasta = (pasta: string) => semSufixo(pasta).split(/[\\/]/).filter(Boolean).at(-1) ?? ''
const leiturasDe = (pasta: string) => (leiturasComuns ? `${leiturasComuns}\\${nomeDaPasta(pasta)}` : `${pasta}\\leituras`)

// Só o projeto deste chat, para não misturar os relatórios; vazio fora de um projeto.
const lerConfig = async ($: EngineInterface) => {
  // Onde o chat foi aberto; um comando que mude de pasta não altera.
  const chat = await $.session.root()
  const texto = await $.fs.read(`${$.plugin.root}/pastas.json`).catch((e: Error) => {
    if (/ENOENT/.test(e.message)) return null
    throw e
  })
  // Sem pastas.json, o projeto é a pasta em que o chat foi aberto.
  if (texto === null) {
    leiturasComuns = ''
    const projeto = semSufixo(chat).replace(/[\\/]$/, '')
    return [{ rotulo: nomeDaPasta(projeto), pasta: `${projeto}\\relatorios_execucoes` }]
  }
  const lista: unknown = JSON.parse(texto)
  if (!Array.isArray(lista)) throw new Error('esperada uma lista')
  const pastas: { rotulo: string; pasta: string; leituras?: unknown }[] = []
  for (const p of lista) {
    if (typeof p?.raiz === 'string') {
      const achado = projetoEm(p.raiz, chat)
      if (achado) pastas.push({ ...achado, leituras: p.leituras })
    } else if (typeof p?.rotulo === 'string' && typeof p?.pasta === 'string') {
      if (dentroDe(chat, semSufixo(p.pasta))) pastas.push(p)
    } else throw new Error('cada item precisa de "raiz", ou de "rotulo" e "pasta"')
  }
  // O item escrito à mão vem antes do descoberto e vale no lugar dele.
  const [projeto] = pastas
  leiturasComuns = typeof projeto?.leituras === 'string' ? projeto.leituras.replace(/[\\/]$/, '') : ''
  if (projeto) return [projeto]
  // Fora das raízes, vale a pasta do chat. Dentro delas, a própria raiz e as pastas de apoio continuam sem projeto.
  const daqui = semSufixo(chat).replace(/[\\/]$/, '')
  if (lista.some(p => typeof p.raiz === 'string' && dentroDe(chat, p.raiz))) return []
  const casa = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? ''
  return projetoValido(daqui, casa) ? [{ rotulo: nomeDaPasta(daqui), pasta: `${daqui}\\relatorios_execucoes` }] : []
}

const abrir = async ($: EngineInterface) => {
  const [projeto] = await lerConfig($).catch(() => [])
  await $.ui.open({ id: PANE, title: `YPanel · ${projeto ? projeto.rotulo : t('sem projeto')}` })
}

// Uma vez por carga: a janela que chega depois não reabre o painel que a pessoa fechou.
let faltaAbrir = false
const abrirAoIniciar = ($: EngineInterface) => {
  if (!faltaAbrir) return
  faltaAbrir = false
  void abrir($)
}

const examinar = async ($: EngineInterface, rotulo: string, pasta: string, antes?: Projeto): Promise<Projeto> => {
  const base = { rotulo, pasta, detalhe: '', verificadoEm: await $.clock.now(), leituras: antes?.leituras ?? null }
  try {
    const raiz = await raizDaPasta(leitor($), pasta)
    if (!raiz) return { ...base, situacao: 'ausente', itens: [] }
    const itens = await comPrompts(leitor($), raiz, await listar(leitor($), raiz))
    if (!(await read($, mostrarLeitura))) return { ...base, situacao: 'ok', itens, leituras: null }
    const velhos = antes?.itens ?? []
    return await comLeituras(leitor($), leiturasDe(pasta), itens, velhos).then(
      lidos => ({ ...base, situacao: 'ok' as const, itens: lidos, leituras: '' }),
      // Falha só nas leituras: os relatórios continuam na tela, com o último ciclo conhecido.
      e => ({
        ...base,
        situacao: 'ok' as const,
        itens: itens.map(i => ({ ...i, leitura: velhos.find(v => v.nome === i.nome)?.leitura || undefined })),
        leituras: motivo(e),
      }),
    )
  } catch (e) {
    return { ...base, situacao: 'erro', detalhe: motivo(e), itens: antes?.itens ?? [] }
  }
}

const mostrarLendo = async ($: EngineInterface, nomes: string[]) => {
  const ate = (await $.clock.now()) + LENDO_MINIMO
  await update($, exibindo, () => Object.fromEntries(nomes.map(n => [n, ate])))
  await $.clock.sleep(LENDO_MINIMO)
  await update($, exibindo, atual => Object.fromEntries(Object.entries(atual).filter(([, fim]) => fim > ate)))
}

// ---- Alertas ----
const alertar = async ($: EngineInterface, id: string, texto: string, explicacao: string, daVoz?: Alerta['voz']) => {
  const detalhe = mascarar(explicacao)
  await update($, alertas, a => [{ id, texto, detalhe, ...(daVoz && { voz: daVoz }) }, ...a.filter(x => x.id !== id)])
  mostrarAviso($, `${texto}: ${detalhe}`)
}

const semAlerta = ($: EngineInterface, id: string) => update($, alertas, a => (a.some(x => x.id === id) ? a.filter(x => x.id !== id) : a))

// ---- Idioma ----
// A escolha da pessoa vale para todos os chats; "windows" segue o idioma do computador, guardado na última vez que foi visto.
const lerIdioma = async ($: EngineInterface) => {
  const gravada = await $.store.get('idioma').catch(() => undefined)
  const windows = idiomaDe(String((await $.store.get('idiomaWindows').catch(() => undefined)) ?? ''))
  const novo = { escolha: IDIOMAS.find(([id]) => id === gravada)?.[0] ?? ('windows' as const), windows }
  usarIdioma(novo.escolha === 'windows' ? windows : novo.escolha)
  if (JSON.stringify(novo) !== JSON.stringify(await read($, idioma))) await update($, idioma, () => novo)
}
const verWindows = async ($: EngineInterface) => {
  const { exitCode, stdout } = await $.process.run(COMANDO_IDIOMA, { timeoutMs: 10_000 })
  const codigo = stdout.trim()
  if (exitCode !== 0 || !/^[a-z]{2,3}(-[a-z0-9-]+)?$/i.test(codigo)) return
  await $.store.set('idiomaWindows', codigo)
  await lerIdioma($)
}
const lerSkin = async ($: EngineInterface) => {
  const gravada = await $.store.get('skin').catch(() => undefined)
  const nova = SKINS.find(([id]) => id === gravada)?.[0] ?? 'C'
  if (nova !== await read($, skin)) await update($, skin, () => nova)
}
const mudarSkin = async ($: EngineInterface, nova: Skin) => {
  await $.store.set('skin', nova).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
  await update($, skin, () => nova)
  await update($, escolhendoSkin, () => false)
}
const mudarIdioma = async ($: EngineInterface, escolha: 'windows' | Idioma) => {
  await $.store.set('idioma', escolha).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
  await lerIdioma($)
  await update($, escolhendoIdioma, () => false)
  // O aviso de voz que falta era do outro idioma.
  vozFalhou = false
  await semAlerta($, 'voz')
  dizer($, 'Idioma alterado.', ['idioma-alterado'])
}

// ---- Voz ----
let filaDaVoz: Promise<unknown> = Promise.resolve()
let vozFalhou = false
const lerAudio = async ($: EngineInterface) => audioDe(await $.store.get('audio').catch(() => undefined))
// Os idiomas em que a pessoa já dispensou o aviso; vale até a voz do Windows voltar.
const lerCientes = async ($: EngineInterface) => {
  const gravados = await $.store.get('vozCiente').catch(() => undefined)
  return Array.isArray(gravados) ? gravados : []
}
const faltaVoz = async ($: EngineInterface, qual: Idioma, tipo: 'falta' | 'gravada') => {
  // A pessoa já trocou de idioma: o aviso seria do outro.
  if (qual !== idiomaAtual()) return
  if ((await lerCientes($)).includes(qual)) return semAlerta($, 'voz')
  if ((await read($, alertas)).some(a => a.id === 'voz' && a.voz === tipo)) return
  if (tipo === 'falta') return alertar($, 'voz', 'Avisos por voz indisponíveis', `${FALTA_VOZ}. O painel continua funcionando sem a voz.`, tipo)
  await update($, alertas, a => [{ id: 'voz', texto: AVISO_GRAVADA, detalhe: '', voz: tipo }, ...a.filter(x => x.id !== 'voz')])
}
const vozVoltou = async ($: EngineInterface, qual: Idioma) => {
  await semAlerta($, 'voz')
  const cientes = await lerCientes($)
  if (cientes.includes(qual)) await $.store.set('vozCiente', cientes.filter(i => i !== qual))
}
const dispensarAlerta = async ($: EngineInterface, { id, voz: daVoz }: Alerta) => {
  await semAlerta($, id)
  if (daVoz) await $.store.set('vozCiente', [...(await lerCientes($)).filter(i => i !== idiomaAtual()), idiomaAtual()]).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
}
const configurarVoz = async ($: EngineInterface) => {
  const { exitCode } = await $.process.run(COMANDO_CONFIGURAR, { timeoutMs: 30_000 }).catch(() => ({ exitCode: 1 }))
  if (exitCode !== 0) mostrarAviso($, 'Não foi possível abrir as Configurações.')
}
const abrirVideo = async ($: EngineInterface, id: string) => {
  const { exitCode } = await $.process.run(COMANDO_VIDEO, { env: { YPANEL_VIDEO: `${$.plugin.root}/videos/${idiomaAtual()}/${id}.mp4` }, timeoutMs: 30_000 }).catch(() => ({ exitCode: 1 }))
  if (exitCode !== 0) mostrarAviso($, 'Não foi possível abrir o vídeo.')
}
const dizer = ($: EngineInterface, texto: string, sons: string[], sempre = false, suave = false) => {
  filaDaVoz = filaDaVoz.then(async () => {
    // Desligado enquanto esperava a vez: não fala.
    if (!sempre && !(await lerEscolha($, 'voz', true))) return
    const qual = idiomaAtual()
    const gravadas = (await lerEscolha($, 'vozGravada', true)) ? sons : []
    const { exitCode } = await $.process.run(COMANDO_VOZ, { env: variaveisDaVoz(t(texto), await lerAudio($), qual, suave, gravadas, `${$.plugin.root}/vozes`), timeoutMs: 90_000 })
    if (exitCode === SEM_VOZ || exitCode === SO_GRAVADA) return faltaVoz($, qual, exitCode === SEM_VOZ ? 'falta' : 'gravada')
    if (exitCode !== 0) throw new Error(`código ${exitCode}`)
    vozFalhou = false
    await vozVoltou($, qual)
  }).catch(async e => {
    const primeira = !vozFalhou
    vozFalhou = true
    if (primeira) await alertar($, 'voz', 'Avisos por voz indisponíveis', `${motivo(e)}. O painel continua funcionando sem a voz.`)
  })
}
// O primeiro chat que registra a etapa é o que fala; os outros se calam.
const falar = async ($: EngineInterface, falas: Fala[]) => {
  if (falas.length === 0 || !(await lerEscolha($, 'voz', true))) return
  const agora = await $.clock.now()
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { value, version } = await $.store.get('falas', { isVersioned: true })
    const ditas = Object.fromEntries(Object.entries((value ?? {}) as Record<string, number>).filter(([, hora]) => agora - hora < DIA))
    const minhas = falas.filter(f => !(f.id in ditas))
    if (minhas.length === 0) return
    const { isSet } = await $.store.set('falas', { ...ditas, ...Object.fromEntries(minhas.map(f => [f.id, agora])) }, { ifVersion: version })
    if (isSet) return dizer($, frase(minhas), sonsDe(minhas), false, minhas.every(f => f.suave))
  }
}

// ---- Arquivo único por versão ----
const montadores = new Map<string, { montar: ReturnType<typeof montador>; falha: string }>()
const montarCompletos = async ($: EngineInterface, { pasta, itens }: Projeto) => {
  const m = montadores.get(pasta) ?? { montar: montador(), falha: '' }
  montadores.set(pasta, m)
  const raiz = await raizDaPasta(leitor($), pasta)
  const falha = raiz ? await m.montar(leitor($), escritor($), raiz, leiturasDe(pasta), itens) : null
  // Um aviso por motivo, não um a cada verificação.
  if (falha === null || falha === m.falha) return
  m.falha = falha
  await (falha ? alertar($, 'completos', 'Arquivo completo não montado', `${falha}. O painel tenta de novo sozinho.`) : semAlerta($, 'completos'))
}

const verificar = async ($: EngineInterface) => {
  const lidos = ((await $.store.get('vistos').catch(() => undefined)) ?? {}) as Record<string, number>
  // Outra sessão pode ter aberto relatórios: o registro de vistos é comum a todas.
  if (JSON.stringify(lidos) !== JSON.stringify(await read($, vistos))) await update($, vistos, () => lidos)

  const atual = await read($, painel)
  let config
  try {
    config = await lerConfig($)
  } catch (e) {
    await update($, painel, p => ({ ...p, erro: `pastas.json inválido: ${motivo(e)}` }))
    return
  }
  const agora = await $.clock.now()
  const avisos: string[] = []
  const projetos: Projeto[] = []
  const lidosAgora: string[] = []
  const falas: Fala[] = []
  // Com uma leitura em andamento, confere a cada passo: "lendo…" só sai quando a leitura aparece.
  // Também logo depois de uma execução: o quadro das fases passa para a leitura sem demora.
  const { lendo } = await read($, prompts)
  const comPressa = (!!lendo && agora - lendo.mtimeMs <= LEITURA_ANTIGA && !!emLeitura(lendo, atual.projetos.flatMap(p => p.itens))) || (await read($, prompts)).itens.some(p => p.estado === 'executado' && agora - (p.relatorio ?? 0) < 2 * 60_000) || Object.values(await read($, pedidas)).some(p => agora - p.hora <= LEITURA_ANTIGA)
  for (const { rotulo, pasta } of config) {
    const antes = atual.projetos.find(p => p.pasta === pasta)
    const espera = antes?.situacao === 'ausente' ? INTERVALO_AUSENTE : INTERVALO
    const acabouDeLigar = antes?.situacao === 'ok' && antes.leituras === null && (await read($, mostrarLeitura))
    if (antes && !acabouDeLigar && !comPressa && agora - antes.verificadoEm < espera) {
      projetos.push({ ...antes, rotulo })
      continue
    }
    const depois = await examinar($, rotulo, pasta, antes)
    projetos.push(depois)
    if (depois.situacao === 'ok') montarCompletos($, depois).catch(() => undefined)
    const chegaram = depois.itens.filter(
      i =>
        lidos[chave(pasta, i.nome)] !== i.mtimeMs &&
        !antes?.itens.some(a => a.nome === i.nome && a.mtimeMs === i.mtimeMs),
    )
    // Na primeira verificação da sessão tudo parece novo: só o selo avisa.
    if (atual.projetos.length > 0 && chegaram.length > 0)
      avisos.push(`${rotulo}: relatório novo (${chegaram.slice(0, 3).map(i => i.titulo).join(', ')}${chegaram.length > 3 ? '…' : ''})`)
    // Ligar a chave ou voltar de uma falha não conta como leitura nova.
    if (antes?.leituras !== '' || depois.leituras !== '') continue
    const mudaram = depois.itens.flatMap(i => {
      const velha = antes.itens.find(a => a.nome === i.nome)?.leitura
      if (!i.leitura || velha?.mtimeMs === i.leitura.mtimeMs) return []
      if (velha === null) lidosAgora.push(i.nome)
      falas.push(falaDaLeitura(i.nome, i.leitura.mtimeMs, i.leitura.ciclo))
      return velha?.ciclo === i.leitura.ciclo ? `leitura do ${i.titulo} atualizada` : `${i.titulo} ${i.leitura.ciclo}`
    })
    if (mudaram.length > 0) avisos.push(`${rotulo}: ${mudaram.slice(0, 3).join(', ')}${mudaram.length > 3 ? '…' : ''}`)
  }
  if (lidosAgora.length > 0) mostrarLendo($, lidosAgora).catch(() => undefined)
  await update($, painel, () => ({ erro: '', projetos }))
  if (avisos.length > 0 && (await read($, avisar))) mostrarAviso($, avisos.join(' · '))
  falar($, falas).catch(() => undefined)
}

const verificarSessoes = async ($: EngineInterface) => {
  const antes = await read($, sessoes)
  const casa = await $.env.get('USERPROFILE')
  const [projeto] = await lerConfig($).catch(() => [])
  const chat = await $.session.root()
  // Fora de um projeto, só as sessões abertas na mesma pasta.
  const deste = (cwd: string) =>
    projeto ? dentroDe(cwd, semSufixo(projeto.pasta)) : dentroDe(cwd, chat) && dentroDe(chat, cwd)
  const depois = await lerSessoes(leitor($), `${casa}\\.claude\\sessions`, deste).catch(() => null)
  if (JSON.stringify(antes) === JSON.stringify(depois)) return
  await update($, sessoes, () => depois)
  if (!antes || !depois) return
  const terminaram = depois.filter(s => s.situacao === 'parada' && antes.find(a => a.id === s.id)?.situacao === 'trabalhando')
  if (terminaram.length > 0) {
    const fim = await $.clock.now()
    await update($, concluidas, () => Object.fromEntries(terminaram.map(s => [s.id, fim])))
  }
  if (!(await read($, avisar))) return
  // A própria sessão não avisa: quem está nela já vê que terminou.
  const propria = await $.session.id()
  for (const s of depois) {
    const trabalhava = antes.find(a => a.id === s.id)?.situacao === 'trabalhando'
    if (!trabalhava || s.id === propria) continue
    if (s.situacao === 'parada') mostrarAviso($, `${cru(s.projeto)} (${s.programa}): terminou`)
    if (s.situacao === 'esperando você') mostrarAviso($, `${cru(s.projeto)} (${s.programa}): esperando você`)
  }
}

const marcar = async ($: EngineInterface, itens: { pasta: string; item: Item }[]) => {
  const novos = Object.fromEntries(itens.map(({ pasta, item }) => [chave(pasta, item.nome), item.mtimeMs]))
  await update($, vistos, v => ({ ...v, ...novos }))
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const { value, version } = await $.store.get('vistos', { isVersioned: true })
    const { isSet } = await $.store.set('vistos', { ...(value as object | undefined), ...novos }, { ifVersion: version })
    if (isSet) return true
  }
  return false
}

const marcarTudo = async ($: EngineInterface, itens: { pasta: string; item: Item }[]) => {
  const gravou = await marcar($, itens).catch(() => false)
  const quantos = itens.length === 1 ? '1 relatório marcado como visto' : `${itens.length} relatórios marcados como vistos`
  mostrarAviso($, gravou ? quantos : 'Não foi possível gravar os vistos. Tente de novo.')
}

const gravarEscolha = ($: EngineInterface, qual: string, valor: boolean) =>
  (DO_CHAT.includes(qual) ? gravarChave($, qual, valor) : $.store.set(qual, valor)).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))

const ligarAviso = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, PREFERENCIA, valor)
  await update($, avisar, () => valor)
}
const ligarLeitura = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'mostrarLeitura', valor)
  await update($, mostrarLeitura, () => valor)
}
const ligarFiltro = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'soAbertos', valor)
  await update($, soAbertos, () => valor)
}

const ligarPermissao = async ($: EngineInterface, valor: boolean) => {
  if (!valor) {
    await update($, contagem, () => null)
    await update($, loteAtual, () => null)
    // Sem a permissão, "Processar sem confirmação" não sobra ligada neste chat; a dos outros não muda.
    await mudarChat($, c => ({ ...c, automatico: Object.fromEntries(Object.entries(c.automatico).map(([p, { semConfirmacao: _, ...a }]) => [p, a])) })).catch(e => mostrarAviso($, motivo(e)))
    await update($, automatico, a => a && { aqui: a.aqui, pausado: a.pausado })
  }
  await gravarEscolha($, 'pedirPermissao', valor)
  await update($, pedirPermissao, () => valor)
}
const ligarAvisosCards = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'avisosCards', valor)
  await update($, avisosCards, () => valor)
}

const ligarCommit = async ($: EngineInterface, valor: boolean) => {
  await gravarCommit($, await pastaDoProjeto($), valor).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
  await update($, commitAuto, () => valor)
  if (!valor) await semAlerta($, 'commit')
}
const ligarVoz = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'voz', valor)
  await update($, voz, () => valor)
  if (valor) dizer($, 'Som ligado.', ['som-ligado'])
}
const ligarRepetir = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'repetirVoz', valor)
  await update($, repetir, () => valor)
}
const ligarGravada = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'vozGravada', valor)
  await update($, vozGravada, () => valor)
  // O aviso era da escolha anterior: a próxima fala diz qual vale.
  await semAlerta($, 'voz')
}
const mudarAudio = async ($: EngineInterface, novo: Partial<Audio>) => {
  const escolhido = { ...(await lerAudio($)), ...novo }
  await $.store.set('audio', escolhido).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
  await update($, audio, () => escolhido)
  dizer($, amostra(escolhido.quem), ['amostra'], true)
}

const ligarVscode = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'mostrarVscode', valor)
  await update($, mostrarVscode, () => valor)
}
const ligarAnimacoes = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'animacoes', valor)
  await update($, animacoes, () => valor)
}

const ligarFila = async ($: EngineInterface, valor: boolean) => {
  // Qualquer troca interrompe o que ainda não foi enviado.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, avisoFila, () => '')
  await gravarEscolha($, 'filaPrompts', valor)
  await update($, filaPrompts, () => valor)
}
const ligarConfirmar = async ($: EngineInterface, valor: boolean) => {
  // Qualquer troca interrompe a contagem, a fila e o um a um.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, confirmando, () => '')
  await update($, umAUm, () => null)
  await update($, pergunta, () => null)
  await update($, desligandoConfirma, () => false)
  await gravarEscolha($, 'confirmarAntes', valor)
  await update($, confirmarAntes, () => valor)
}
const ligarCompacto = async ($: EngineInterface, valor: boolean) => {
  await gravarEscolha($, 'compacto', valor)
  await update($, compacto, () => valor)
}

// A escolha gravada; `senao` quando não há uma, ou quando a gravação está ilegível.
const lerEscolha = async ($: EngineInterface, qual: string, senao: boolean) => {
  const valor = await (DO_CHAT.includes(qual) ? lerChat($).then(c => c.chaves[qual]) : $.store.get(qual)).catch(() => undefined)
  return typeof valor === 'boolean' ? valor : senao
}

const lerPreferencias = async ($: EngineInterface, abrindo: boolean) => {
  await lerIdioma($)
  // Sem conseguir guardar, valem os valores seguros até a próxima verificação.
  await guardarChat($, abrindo).catch(() => undefined)
  // Primeiro o que está na tela, depois o gravado: um clique no meio não é desfeito aqui.
  const [a, m, f] = [await read($, avisar), await read($, mostrarLeitura), await read($, soAbertos)]
  const [pp, ac, vs, an] = [await read($, pedirPermissao), await read($, avisosCards), await read($, mostrarVscode), await read($, animacoes)]
  const [cp, fl, cf] = [await read($, compacto), await read($, filaPrompts), await read($, confirmarAntes)]
  // Lido uma vez para todas as chaves do chat.
  const chaves = await lerChat($).then(c => c.chaves, () => undefined)
  const gravada = (qual: string, senao: boolean) => (typeof chaves?.[qual] === 'boolean' ? chaves[qual] : senao)
  const aviso = gravada(PREFERENCIA, abrindo || a)
  const mostra = gravada('mostrarLeitura', abrindo || m)
  const filtra = gravada('soAbertos', !abrindo && f)
  if (aviso !== a) await update($, avisar, () => aviso)
  if (mostra !== m) await update($, mostrarLeitura, () => mostra)
  if (filtra !== f) await update($, soAbertos, () => filtra)
  const pede = gravada('pedirPermissao', abrindo || pp)
  const cards = gravada('avisosCards', abrindo || ac)
  if (pede !== pp) await update($, pedirPermissao, () => pede)
  if (cards !== ac) await update($, avisosCards, () => cards)
  const execucao = gravada('mostrarVscode', abrindo || vs)
  const anima = gravada('animacoes', abrindo || an)
  if (execucao !== vs) await update($, mostrarVscode, () => execucao)
  if (anima !== an) await update($, animacoes, () => anima)
  const compacta = gravada('compacto', abrindo || cp)
  if (compacta !== cp) await update($, compacto, () => compacta)
  const enfileira = gravada('filaPrompts', false)
  if (enfileira !== fl) await update($, filaPrompts, () => enfileira)
  const confirmar = gravada('confirmarAntes', true)
  if (confirmar !== cf) await update($, confirmarAntes, () => confirmar)
  const vz = await read($, voz)
  const fala = await lerEscolha($, 'voz', true)
  if (fala !== vz) await update($, voz, () => fala)
  const repete = await lerEscolha($, 'repetirVoz', true)
  if (repete !== (await read($, repetir))) await update($, repetir, () => repete)
  const comGravacao = await lerEscolha($, 'vozGravada', true)
  if (comGravacao !== (await read($, vozGravada))) await update($, vozGravada, () => comGravacao)

  await lerSkin($)
  const au = await lerAudio($)
  if (JSON.stringify(au) !== JSON.stringify(await read($, audio))) await update($, audio, () => au)
  const [projeto] = await lerConfig($).catch(() => [])
  const cm = await read($, commitAuto)
  const salva = await lerCommit($, projeto?.pasta ?? '')
  if (salva !== cm) await update($, commitAuto, () => salva)
  // Modo ilegível conta como manual.
  const modo = projeto ? await lerAutomatico($, projeto.pasta).catch(() => null) : null
  if (JSON.stringify(modo) !== JSON.stringify(await read($, automatico))) await update($, automatico, () => modo)
}

// Relê a configuração: um relatório de pasta retirada da lista deixa de abrir.
const carregar = async ($: EngineInterface, { pasta, nome }: NonNullable<Aberto>) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  const raiz = await raizDaPasta(leitor($), pasta)
  if (!raiz) throw new Error('a pasta não existe mais')
  const { texto, cortado } = await lerArquivo(leitor($), raiz, nome)
  return { texto: mascarar(texto), cortado }
}

const carregarLeitura = async ($: EngineInterface, { pasta, nome }: NonNullable<Aberto>) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  return abrirLeitura(leitor($), leiturasDe(pasta), nome)
}

const carregarPrompt = async ($: EngineInterface, { pasta, nome }: NonNullable<Aberto>) =>
  abrirPrompt(leitor($), await raizPermitida($, pasta), nome)

const contarNovos = (projetos: Projeto[], lidos: Record<string, number>) =>
  projetos.flatMap(({ pasta, itens }) =>
    itens.filter(i => lidos[chave(pasta, i.nome)] !== i.mtimeMs).map(item => ({ pasta, item })),
  )

// ---- Prompts: descoberta, decisão, envio e modo automático ----

const raizPermitida = async ($: EngineInterface, pasta: string) => {
  if (!(await lerConfig($)).some(p => p.pasta === pasta)) throw new Error('pasta fora da configuração')
  const raiz = await raizDaPasta(leitor($), pasta)
  if (!raiz) throw new Error('a pasta não existe mais')
  return raiz
}
const escritor = ($: EngineInterface): Escritor => ({
  write: ((caminho: string, texto: string, opcoes: { ifVersion: number }) => $.fs.write(caminho, texto, opcoes)) as Escritor['write'],
})
// A pasta de relatórios do projeto deste chat, ou '' quando ele não está num projeto.
const pastaDoProjeto = async ($: EngineInterface) => {
  const [projeto] = await lerConfig($).catch(() => [])
  const casa = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? ''
  return projeto && projetoValido(semSufixo(projeto.pasta), casa) ? projeto.pasta : ''
}
// Na abertura da conversa, antes de qualquer alteração. Na dúvida, o projeto não é novo.
const verSeEhNovo = async ($: EngineInterface) => {
  const pasta = await pastaDoProjeto($)
  const projeto = semSufixo(pasta)
  if (pasta && (await raizDaPasta(leitor($), pasta).then(r => !r, () => false))) await update($, semPasta, () => pasta)
  if (projeto && (await pastaVazia(leitor($), projeto).catch(() => false))) await update($, projetoNovo, () => projeto)
}
const gitDe = ($: EngineInterface, projeto: string): Git => (...args) => $.process.run(comandoGit(projeto, ...args), { cwd: $.plugin.root, timeoutMs: 30_000 })
// O commit sai no fim da resposta: sem hash, procura de novo a cada 30 s.
const hashes = new Map<string, { hash: string; ate: number }>()
const hashDe = async ($: EngineInterface, pasta: string, item: Item, agora: number) => {
  const qual = `${chave(pasta, item.nome)}|${item.quando}|${item.commits}`
  const visto = hashes.get(qual)
  if (visto && (visto.hash || visto.ate > agora)) return visto.hash
  const hash = await hashDaVersao(gitDe($, semSufixo(pasta)), item).catch(() => '')
  hashes.set(qual, { hash, ate: agora + 30_000 })
  return hash
}
const criarGit = async ($: EngineInterface, projeto: string) => {
  if ((await read($, projetoNovo)) !== projeto || (await temGit(leitor($), projeto))) return false
  const git = gitDe($, projeto)
  // A marca fica no próprio repositório: só o git criado aqui recebe commit do painel.
  for (const args of [['init', '--quiet'], ['config', '--local', 'ypanel.criado', 'true']]) {
    const { exitCode, stderr } = await git(...args)
    if (exitCode !== 0) throw new Error(stderr.trim().slice(0, 200) || `código ${exitCode}`)
  }
  return true
}
// No fim da resposta, quando o INDEX.md ganhou uma versão que ainda não foi salva.
const salvarNoGit = async ($: EngineInterface) => {
  const pasta = await pastaDoProjeto($)
  if (!(await lerCommit($, pasta))) return
  const projeto = semSufixo(pasta)
  if (!pasta || !(await $.fs.stat(`${projeto}\\.git`).then(() => true, () => false))) return
  const git = gitDe($, projeto)
  const { criado, ultima } = await marcasDe(git)
  if (!criado) return
  const raiz = await raizDaPasta(leitor($), pasta)
  const versaoNova = raiz ? (await listar(leitor($), raiz)).find(i => i.commits !== '') : undefined
  const marca = versaoNova ? `${versaoNova.nome}|${versaoNova.quando}` : ''
  if (!raiz || !versaoNova || marca === ultima) return
  const qual = versaoNova.titulo
  const r = await salvarVersao(git, leitor($).stat, projeto, `${qual} — ${versaoNova.selo} (YPanel)`, (await lerArquivo(leitor($), raiz, versaoNova.nome)).texto)
  if (r.fim === 'ocupado') return
  if (r.fim === 'salvo' || r.fim === 'nada') {
    await git('config', '--local', 'ypanel.ultima', marca)
    if (r.fora.length > 0) return alertar($, 'commit', 'Arquivos fora do git', `${avisoDosDeFora(qual, r)}.`)
    await semAlerta($, 'commit')
    if (r.fim === 'salvo') mostrarAviso($, `${qual} salva no git deste computador`)
    return
  }
  const deNovo = 'O painel tenta de novo no fim da próxima resposta.'
  if (r.fim === 'demais') return alertar($, 'commit', 'Arquivos demais: não salvo no git', `${qual} tem ${r.quantos} arquivos novos ou alterados. Ponha no .gitignore as pastas geradas. ${deNovo}`)
  const nome = r.arquivo.split('/').at(-1)!
  const curto = nome.length > 28 ? `${nome.slice(0, 27)}…` : nome
  return r.fim === 'pesado'
    ? alertar($, 'commit', `Arquivo pesado bloqueado: ${curto}`, `${qual} não foi salva no git. ${r.arquivo} passa de 10 MB: ponha-o no .gitignore. ${deNovo}`)
    : alertar($, 'commit', `Dados sensíveis bloqueados: ${curto}`, `${qual} não foi salva no git. Tire a senha ou a chave de ${r.arquivo}, ou ponha o arquivo no .gitignore. ${deNovo}`)
}
const preparadas = new Set<string>()
// Na primeira alteração de um arquivo do projeto. Quem só abre ou consulta não ganha a pasta.
const prepararProjeto = async ($: EngineInterface, arquivo: string) => {
  const pasta = await pastaDoProjeto($)
  if (!pasta || preparadas.has(pasta) || !dentroDe(arquivo, semSufixo(pasta))) return
  preparadas.add(pasta)
  try {
    const criados = await preparar(leitor($), escritor($), pasta, nome => $.fs.read(`${$.plugin.root}/modelos/${nome}`), (await read($, semPasta)) === pasta)
    if (criados.length > 0) mostrarAviso($, `${nomeDaPasta(pasta)}: pasta de relatórios pronta`)
  } catch (e) {
    preparadas.delete(pasta)
    await alertar($, 'pasta', 'Pasta de relatórios não criada', `${motivo(e)}. O painel tenta de novo na próxima alteração de arquivo.`)
  }
  try {
    if (await criarGit($, semSufixo(pasta))) mostrarAviso($, `${nomeDaPasta(pasta)}: histórico git criado neste computador`)
  } catch (e) {
    const falta = /ENOENT|not found/i.test(motivo(e))
    await alertar($, 'git', falta ? 'Git não encontrado' : 'Git não criado', `${falta ? 'este projeto ficou sem histórico' : motivo(e)}. O trabalho segue normal. Com o Git instalado, peça ao Claude para rodar "git init" nesta pasta.`)
  }
}

// O Claude também grava pelo terminal, sem passar por Edit ou Write: se esta resposta deixou relatório, o preparo acontece no fim dela.
const prepararSeHaRelatorio = async ($: EngineInterface, duracaoMs: number) => {
  const pasta = await pastaDoProjeto($)
  if (!pasta || preparadas.has(pasta)) return
  const inicio = (await $.clock.now()) - duracaoMs - 2_000
  const raiz = await raizDaPasta(leitor($), pasta)
  if (raiz && (await listar(leitor($), raiz)).some(i => i.mtimeMs >= inicio)) await prepararProjeto($, `${pasta}\\INDEX.md`)
}

const aposAlterar = async <R extends { deny?: unknown; isError?: unknown }>($: EngineInterface, arquivo: string, r: R) => {
  if (r.deny === undefined && r.isError !== true) await prepararProjeto($, arquivo).catch(() => undefined)
  return r
}

const agoraISO = async ($: EngineInterface) => new Date(await $.clock.now()).toISOString()

// ---- Quem é este chat, e a trava de segurança ----
const euAqui = async ($: EngineInterface) => {
  const id = await $.session.id()
  const s = (await read($, sessoes))?.find(q => q.id === id)
  const por = s?.programa === 'VS Code' || s?.programa === 'Claude Desktop' ? { por: s.programa } as const : {}
  return { id, nome: s?.titulo || s?.projeto || '', programa: s?.programa ?? 'Claude', ...por }
}
const vivosDe = async ($: EngineInterface) => ((await read($, sessoes)) ?? []).map(s => s.id)
const relogioDe = ($: EngineInterface) => ({ agora: () => $.clock.now(), dormir: (ms: number) => $.clock.sleep(ms) })
// A lista de sessões só prova que um chat fechou quando ela traz pelo menos este.
const quemParou = async ($: EngineInterface) => {
  const [lista, eu, t, agora] = [(await read($, sessoes)) ?? [], await $.session.id(), await read($, travaAtual), await $.clock.now()]
  return (p: Prompt) => parouNoMeio(p, agora, lista, lista.some(s => s.id === eu), t)
}
const travaDe = async ($: EngineInterface, pasta: string) => {
  const raiz = await raizDaPasta(leitor($), pasta).catch(() => undefined)
  return raiz ? lerTrava(leitor($), raiz) : semTrava
}
const revezamentoDe = async ($: EngineInterface, pasta: string): Promise<Revezamento> => {
  const raiz = await raizDaPasta(leitor($), pasta).catch(() => undefined)
  return raiz ? lerRevezamento(leitor($), raiz) : { ligado: false }
}
// Enviadas e sem a linha no INDEX.md: enquanto houver uma, a vez não muda.
const seguram = (itens: Prompt[]) => itens.filter(p => emExecucao(p) && foiEnviada(p))

// O automático deste chat neste projeto. aqui: a vez é dele; ligado sem ela, fica em espera.
const lerAutomatico = async ($: EngineInterface, pasta: string): Promise<Automatico> => {
  const deste = (await lerChat($)).automatico[pasta]
  if (!deste) return null
  const t = await travaDe($, pasta)
  const eu = await $.session.id()
  const fora = foraDaEtapa(await revezamentoDe($, pasta), 'executar', (await euAqui($)).por)
  const aqui = !fora && (!t.ligada || t.ativo?.id === eu || (!t.ilegivel && !t.ativo && t.espera.every(c => c.id === eu)))
  return { aqui, pausado: deste.pausado !== false, ...(typeof deste.semConfirmacao === 'number' && deste.semConfirmacao > 0 && { semConfirmacao: deste.semConfirmacao }) }
}
// A cada verificação: entra na espera, dá sinal de vida e passa a vez, ou sai dela com o automático desligado.
const verificarTrava = async ($: EngineInterface) => {
  const [projeto] = await lerConfig($).catch(() => [])
  if (!projeto) return
  const { pasta } = projeto
  const raiz = await raizDaPasta(leitor($), pasta).catch(() => undefined)
  // Escolha ilegível: não entra nem sai. Sem a permissão o automático não funciona, e não segura a vez de ninguém.
  const auto = await lerChat($).then(c => (c.chaves.pedirPermissao === false ? null : c.automatico[pasta] ?? null), () => undefined)
  if (raiz && auto !== undefined) {
    const { id, nome, programa, por } = await euAqui($)
    // Fora do programa escolhido, este chat não segura a vez de ninguém.
    const r = await lerRevezamento(leitor($), raiz)
    const deFora = r.ligado && !!por && r.executar !== por
    const [agora, vivos, andando] = [await $.clock.now(), await vivosDe($), seguram((await read($, prompts)).itens)]
    await mudarTrava(leitor($), escritor($), raiz, t => auto && !deFora
      ? passoDaTrava(t, { id, nome, programa, hora: auto.desde }, agora, vivos, chat => andando.some(p => p.registro!.chat !== chat))
      : sairDaTrava(t, id)).catch(() => undefined)
  }
  const t = raiz ? await lerTrava(leitor($), raiz) : semTrava
  if (JSON.stringify(t) !== JSON.stringify(await read($, travaAtual))) await update($, travaAtual, () => t)
  const r = await revezamentoDe($, pasta)
  if (JSON.stringify(r) !== JSON.stringify(await read($, revezamento))) await update($, revezamento, () => r)
  const f = await pastaPessoal($).then(p => lerFavoritos(leitor($), p), () => ({ lista: [] }))
  if (JSON.stringify(f) !== JSON.stringify(await read($, favoritos))) await update($, favoritos, () => f)
  await verBackup($)
  const criar = (await modeloDeCriar($, pasta, r).catch(() => undefined))?.id ?? ''
  if (criar !== (await read($, criandoCom))) await update($, criandoCom, () => criar)
  const modo = await lerAutomatico($, pasta).catch(() => null)
  if (JSON.stringify(modo) !== JSON.stringify(await read($, automatico))) await update($, automatico, () => modo)
}
const agirNoRevezamento = async ($: EngineInterface, pasta: string, acao: Parameters<typeof mudarRevezamento>[3], favorito?: Favorito) => {
  try {
    await mudarRevezamento(leitor($), escritor($), await raizPermitida($, pasta), acao, favorito)
  } catch (e) {
    mostrarAviso($, `Escolha não gravada: ${motivo(e)}`)
  }
  await update($, confirmando, () => '')
  await verificarTrava($)
  await verificarLeitor($)
}
// A única pasta fora do projeto em que o painel do Claude mexe, e nela só em favoritos.json e backup-destino.json.
const pastaPessoal = async ($: EngineInterface) => {
  const casa = await $.env.get('USERPROFILE')
  if (!casa) throw new Error('a pasta pessoal não foi encontrada')
  return `${casa}\\.ypanel`
}
const guardarFavorito = async ($: EngineInterface, acao: (pessoal: string) => Promise<unknown>) => {
  try {
    await acao(await pastaPessoal($))
    await update($, montagem, () => MONTAGEM)
  } catch (e) {
    mostrarAviso($, `Favorito não gravado: ${motivo(e)}`)
  }
  await verificarTrava($)
}

// À parte da volta do painel: uma cópia pequena passa em poucos segundos.
const verBackup = async ($: EngineInterface) => {
  const b = await pastaPessoal($).then(p => lerBackup(leitor($), p), () => null)
  if (JSON.stringify(b) !== JSON.stringify(await read($, backup))) await update($, backup, () => b)
}
const trocarBackup = async ($: EngineInterface, serie: string) => {
  await pastaPessoal($).then(p => escolherDispositivo(leitor($), escritor($), p, serie)).catch(e => mostrarAviso($, `Dispositivo não trocado: ${motivo(e)}`))
  await update($, confirmando, () => '')
  await verificarTrava($)
}

// ---- O modelo de cada etapa, só neste chat e só na conversa principal; o modelo do chat e o padrão da pessoa não mudam ----

const modeloDeCriar = async ($: EngineInterface, pasta: string, r: Revezamento) => {
  const pedido = (await lerChat($)).criar?.[pasta]
  const modelo = r.ligado && r.criar === (await euAqui($)).por ? r.modelos?.criar : undefined
  return modelo && modelo.id === pedido ? modelo : undefined
}
const usarParaCriar = async ($: EngineInterface, pasta: string, modelo?: Modelo) => {
  await mudarChat($, c => ({ ...c, criar: { ...c.criar, [pasta]: modelo?.id ?? '' } })).catch(x => mostrarAviso($, motivo(x)))
  await verificarTrava($)
}
// A versão em andamento guarda o modelo com que começou: a troca nos Controles vale da próxima em diante.
// shortcut: na memória; se o painel recarregar no meio, vale o que estiver escolhido na hora.
let daVersao: { nome: string; modelo?: Modelo } | null = null
// respondeu: os modelos desta resposta, na ordem. citados: os relatórios e leituras em que ela mexeu, e com qual modelo.
let turno: { id: string; modelo?: Modelo; inicio: number; respondeu: string[]; citados: Map<string, string[]> } | null = null
const LIMITE_DA_TAREFA = 12 * 60 * 60_000
const modeloDaVez = async ($: EngineInterface, texto: string): Promise<Modelo | undefined> => {
  texto = semQuemEnviou(texto)
  const pasta = await pastaDoProjeto($)
  if (!pasta) return undefined
  const [r, { id, por }] = [await revezamentoDe($, pasta), await euAqui($)]
  const doModo = (etapa: Etapa) => (r.ligado && r[etapa] === por ? r.modelos?.[etapa] : undefined)
  if (ehPedidoDeLeitura(texto)) return doModo('ler')
  if (pareceColado(texto)) {
    daVersao = { nome: '', modelo: doModo('executar') }
    return daVersao.modelo
  }
  // Uma resposta da pessoa no meio da versão continua a mesma tarefa.
  const agora = await $.clock.now()
  const andando = (await read($, prompts)).itens.find(p => emExecucao(p) && p.registro?.chat === id && agora - Date.parse(p.registro.enviado ?? p.registro.hora) < LIMITE_DA_TAREFA)
  if (!andando) return modeloDeCriar($, pasta, r)
  if (!daVersao || (daVersao.nome && daVersao.nome !== andando.nome)) daVersao = { nome: andando.nome, modelo: doModo('executar') }
  daVersao.nome = andando.nome
  return daVersao.modelo
}
// O registro passa a dizer o modelo que respondeu de verdade.
const anotarQuemRespondeu = async ($: EngineInterface) => {
  const { modelo, respondeu: todos = [], citados, inicio = 0 } = turno ?? {}
  turno = null
  const respondeu = todos.at(-1)
  if (!respondeu) return
  const daqui = await pastaDoProjeto($)
  const onde = daqui && (await raizDaPasta(leitor($), daqui))
  if (onde && citados) await anotarAutores(leitor($), escritor($), onde, leiturasDe(daqui), (await euAqui($)).por ?? 'Claude', new Map([...citados].map(([a, m]) => [a, m.map(nomeDoModelo)])), todos.map(nomeDoModelo), inicio).catch(() => undefined)
  if (!modelo) return
  const real = nomeDoModelo(respondeu)
  if (!respondeu.toLowerCase().includes(modelo.id)) mostrarAviso($, `O modelo escolhido era o ${modelo.nome}, e quem respondeu foi o ${real}`)
  const pasta = await pastaDoProjeto($)
  const raiz = pasta && (await raizDaPasta(leitor($), pasta))
  if (!raiz) return
  const eu = await $.session.id()
  const p = (await lerPrompts(leitor($), raiz, (await read($, prompts)).itens, await $.clock.now())).itens.filter(q => q.registro?.chat === eu && q.registro.enviado).sort((a, b) => a.registro!.enviado!.localeCompare(b.registro!.enviado!)).at(-1)
  if (!p || p.registro!.modelo !== modelo.nome) return
  const seguinte = await versaoDoRegistro(leitor($), raiz, p.nome)
  const atual = await registroDaVersao(leitor($), raiz, p.nome)
  if (atual?.chat === eu && atual.modelo === modelo.nome) await gravarRegistro(leitor($), escritor($), raiz, p.nome, seguinte, { ...atual, modelo: real })
}
const agirNaTrava = async ($: EngineInterface, pasta: string, acao: AcaoDaTrava) => {
  try {
    const raiz = await raizPermitida($, pasta)
    const { id, nome, programa } = await euAqui($)
    const [agora, vivos, parou] = [await $.clock.now(), await vivosDe($), await quemParou($)]
    const emCurso = seguram((await lerPrompts(leitor($), raiz, (await read($, prompts)).itens, agora)).itens)
    await mudarTrava(leitor($), escritor($), raiz, t => acaoDaTrava(t, acao, { id, nome, programa }, agora, vivos, emCurso.length > 0, emCurso.some(p => !parou(p))))
  } catch (e) {
    mostrarAviso($, motivo(e))
  }
  await update($, confirmando, () => '')
  await verificarTrava($)
}

const mudarModo = async ($: EngineInterface, pasta: string, valor: 'manual' | 'ligar' | 'pausar' | 'retomar' | 'sem confirmação' | 'com confirmação') => {
  // Qualquer troca de modo interrompe a contagem e a fila na hora.
  await update($, contagem, () => null)
  await update($, loteAtual, () => null)
  await update($, confirmaFila, () => [])
  await update($, umAUm, () => null)
  await update($, pergunta, () => null)
  await update($, ligando, () => false)
  try {
    const agora = await $.clock.now()
    await mudarChat($, c => {
      const { [pasta]: antes, ...outros } = c.automatico
      if (valor === 'sem confirmação' && !antes) throw new Error('ligue antes o Modo automático neste chat')
      if (valor === 'manual' || (!antes && valor !== 'ligar')) return { ...c, automatico: outros }
      // Pausar e retomar não mudam a escolha.
      const desde = valor === 'sem confirmação' ? agora : valor === 'com confirmação' ? undefined : antes?.semConfirmacao
      const pausa = valor === 'pausar' || (valor.endsWith('confirmação') && antes?.pausado !== false)
      return { ...c, automatico: { ...outros, [pasta]: { desde: antes?.desde ?? agora, pausado: pausa, ...(desde && { semConfirmacao: desde }) } } }
    })
  } catch (e) {
    mostrarAviso($, motivo(e))
  }
  const agora = await lerAutomatico($, pasta).catch(() => null)
  await update($, automatico, () => agora)
  await verificarTrava($)
}

// Um clique liga; o aviso completo fica à vista só até o primeiro "Entendi" de cada projeto.
const ligarAutomatico = async ($: EngineInterface, pasta: string) => {
  await mudarModo($, pasta, 'ligar')
  const cientes = ((await $.store.get('avisoAutomatico').catch(() => undefined)) ?? {}) as Record<string, boolean>
  await update($, ligando, () => !cientes[pasta])
}
const entenderAutomatico = async ($: EngineInterface, pasta: string) => {
  await update($, ligando, () => false)
  const cientes = ((await $.store.get('avisoAutomatico').catch(() => undefined)) ?? {}) as Record<string, boolean>
  await $.store.set('avisoAutomatico', { ...cientes, [pasta]: true }).catch(() => mostrarAviso($, 'Não foi possível gravar a escolha.'))
}

// Relido do disco na hora: outra sessão pode ter pausado ou desligado.
const automaticoVale = async ($: EngineInterface, pasta: string) => {
  if ((await read($, pausado)) || (await read($, semEnvio)) !== '') return false
  if (!(await lerEscolha($, 'pedirPermissao', true))) return false
  const modo = await lerAutomatico($, pasta).catch(() => null)
  return !!modo?.aqui && !modo.pausado && temVez(await travaDe($, pasta), await $.session.id(), await $.clock.now()) && (!!modo.semConfirmacao || !(await lerEscolha($, 'confirmarAntes', true)))
}
// A hora em que "Processar sem confirmação" foi ligada; 0 quando não vale neste projeto e neste chat.
const semConfirmacaoDesde = async ($: EngineInterface, pasta: string) => {
  const modo = await lerAutomatico($, pasta).catch(() => null)
  return modo?.aqui && !modo.pausado ? modo.semConfirmacao ?? 0 : 0
}

const historiar = async ($: EngineInterface, raiz: string, p: Prompt, modo: string, resultado: string) =>
  anotar(leitor($), escritor($), raiz, { hora: await agoraISO($), versao: p.titulo, hash: p.sha.slice(0, 8), modo, resultado })
    .catch(e => mostrarAviso($, motivo(e)))

// Relê o prompt no disco e grava a decisão só se ele for o mesmo da tela e ninguém tiver decidido antes.
const decidir = async (
  $: EngineInterface, pasta: string, alvo: Prompt, registro: Omit<Registro, 'hora' | 'hash'>,
  aceita: (p: Prompt, todos: Prompt[], agora: number) => string,
) => {
  const raiz = await raizPermitida($, pasta)
  const versao = await versaoDoRegistro(leitor($), raiz, alvo.nome)
  const agora = await $.clock.now()
  const { itens } = await lerPrompts(leitor($), raiz, [alvo], agora, true)
  const p = itens.find(i => i.nome === alvo.nome)
  if (!p || p.sha !== alvo.sha || p.existe !== alvo.existe) throw new Error(`o arquivo da ${alvo.titulo} mudou: confira de novo`)
  const recusa = p.gravando ? 'registro em .estado ilegível' : aceita(p, itens, agora)
  if (recusa) throw new Error(`${alvo.titulo} não foi alterada: ${recusa}`)
  const hash = p.existe ? p.sha.slice(0, 8) : p.registro?.hash ?? ''
  const gravou = await gravarRegistro(leitor($), escritor($), raiz, p.nome, versao, { ...registro, ...(registro.estado === 'descartado' && rastroDe(p)), hora: await agoraISO($), hash })
  if (!gravou) throw new Error(`a ${alvo.titulo} já foi decidida em outra sessão`)
  return { raiz, p, seguinte: await versaoDoRegistro(leitor($), raiz, p.nome) }
}

// ---- Mesma versão, nunca duas vezes ----
// Faixa até o "Entendi", fala e uma linha no histórico. Duas iguais em 10 segundos contam como uma.
const alertarBloqueio = async ($: EngineInterface, raiz: string, r: Recusa, eu: Eu) => {
  const agora = await $.clock.now()
  if (!(await anotarBloqueio(leitor($), escritor($), raiz, r.versao, eu, !!r.repetida, agora).catch(() => true))) return
  const id = `bloqueio|${r.versao}`
  const texto = textoDaRecusa(r, eu, cru)
  await update($, alertas, a => [{ id, texto, detalhe: '' }, ...a.filter(x => x.id !== id)])
  mostrarAviso($, texto)
  if (r.repetida) falar($, [falaDoBloqueio(`${id}|${eu.id}|${agora}`, falado(r.versao))]).catch(() => undefined)
}
// O envio do próprio painel também passa pela conferência do que a pessoa cola: cada um é reconhecido uma única vez.
const saindo = new Set<string>()
// null: não é daqui, e passa. Uma falha da conferência nunca segura a mensagem.
const conferirMensagem = async ($: EngineInterface, texto: string) => {
  const [projeto] = await lerConfig($)
  const raiz = projeto && (await raizDaPasta(leitor($), projeto.pasta))
  if (!raiz) return null
  const eu = await euAqui($)
  const modelo = nomeDoModelo(await $.session.model().catch(() => ''))
  const r = await conferirColado(leitor($), escritor($), raiz, texto, eu, relogioDe($), await quemParou($), modelo ? { modelo } : {})
  if (r && 'recusa' in r) await alertarBloqueio($, raiz, r.recusa, eu).catch(() => undefined)
  return r && ('recusa' in r ? { drop: t(textoDaRecusa(r.recusa, eu, cru)) } : r)
}

const modoDaEscolha = (escolha: Escolha, fila: string) => (escolha === 'todos' ? `todos · fila ${fila}` : `um a um · ${fila}`)

// O histórico na tela: a posição na fila diz mais que "todos"; o enviado vira só o sinal, e o que falhou mantém o motivo.
const vezCurta = (modo: string) => /\d+\/\d+/.exec(modo)?.[0] ?? modo
// Adendo com relatório e sem envio registrado (feito fora do painel, ou já fora do limite do histórico) também entra, pela hora do relatório.
const SEM_ENVIO = 'sem registro de envio'
const comAdendosAntigos = (historico: Prompts['historico'], itens: Item[]) => {
  const registradas = new Set(historico.map(v => versaoDe(v.versao)))
  const antigos = itens.map(i => ({ hora: new Date(i.quando).toISOString(), versao: versaoDe(i.nome), hash: '', modo: '', resultado: SEM_ENVIO })).filter(v => v.versao.includes(' adendo') && !registradas.has(v.versao))
  return antigos.length ? [...historico, ...antigos].sort((a, b) => (Date.parse(a.hora) || 0) - (Date.parse(b.hora) || 0)) : historico
}
const sinalDaVez = (resultado: string): [string, string] =>
  resultado === SEM_ENVIO ? ['·', TEMA.suave] :
  resultado.startsWith('enviado') ? ['➤', VERDE.texto] : resultado.startsWith('pulado') ? ['↷', AMARELO] : ['✕', resultado === 'não enviado' ? VERMELHO.texto : TEMA.suave]

const nomeDoModelo = (id: string) => id.replace(/^claude-([a-z])([a-z]*)-(\d+)(?:-(\d{1,2})(?!\d))?.*$/, (_, a: string, resto: string, n: string, m?: string) => `${a.toUpperCase()}${resto} ${n}${m ? `.${m}` : ''}`)

const modeloDaEtapa = async ($: EngineInterface, pasta: string, etapa: Etapa) => {
  const r = await revezamentoDe($, pasta)
  return r.ligado ? r.modelos?.[etapa] : undefined
}

// vez: a posição na fila, quando o envio faz parte de um lote. Devolve o motivo se o envio falhou.
const executar = async ($: EngineInterface, pasta: string, alvo: Prompt, modo: 'manual' | 'automático', vez?: { lote: string; fila: string }, escolha?: Escolha, { ainda, recomeco = false }: { ainda?: () => Promise<boolean>; recomeco?: boolean } = {}) => {
  if (!(await lerEscolha($, 'pedirPermissao', true))) throw new Error('a permissão para executar está desligada')
  // Relida do disco a cada envio: vale para todos os caminhos, inclusive os do automático.
  const desde = modo === 'automático' ? await semConfirmacaoDesde($, pasta) : 0
  if (!escolha && !desde && (await lerEscolha($, 'confirmarAntes', true))) throw new Error('falta a sua escolha no painel')
  // O lote começa no clique: é a hora da escolha.
  const decisao = escolha && { escolha, escolhida: vez!.lote }
  const eu = await euAqui($)
  const auto = modo === 'automático'
  const modelo = (await modeloDaEtapa($, pasta, 'executar'))?.nome ?? nomeDoModelo(await $.session.model().catch(() => ''))
  const dados = { estado: auto ? 'executando automaticamente' as const : escolha ? `aprovado (${escolha})` as const : 'aprovado' as const, ...(modelo && { modelo }), ...vez, ...decisao }
  const raiz = await raizPermitida($, pasta)
  const parou = await quemParou($)
  // Primeiro a reserva no disco: dois chats nunca enviam o mesmo prompt, nem dois prompts ao mesmo tempo.
  const { p, base, enviado, seguinte } = await reservar(leitor($), escritor($), raiz, alvo, eu, dados, relogioDe($), {
    aceita: (p, todos, agora) => recomeco ? (!p.deOutro && podeRecomecar(p, parou(p)) ? '' : `estado: ${p.estado}`)
      : auto ? trava(p, todos, agora, vez?.lote, desde) : (vez && !(escolha === 'um a um' && vez.fila === '1/1') ? p.estado === 'gerado' : podeExecutar(p)) ? '' : `estado: ${p.estado}`,
    // O conteúdo igual ao de outra versão só passa quando a pessoa viu o aviso antes de confirmar.
    barra: p => !p.bloqueio || (p.bloqueio.regra === 'copia' && !auto && alvo.bloqueio?.regra === 'copia') || (p.bloqueio.regra === 'parou' && recomeco) ? '' : textoDoBloqueio(p.bloqueio),
    parou, ainda,
  }).catch(async x => {
    // O automático que só espera a vez não é tentativa de repetir, nem quem espera outra versão terminar.
    const repetida = auto || (x instanceof SemVez && !perdeuEste(x, alvo.nome)) ? null : await repeticaoDe(leitor($), raiz, alvo.titulo, await $.clock.now(), eu.id).catch(() => null)
    if (repetida) await alertarBloqueio($, raiz, { versao: alvo.titulo, motivo: '', repetida }, eu).catch(() => undefined)
    throw x
  })
  const text = comandoDe(raiz, p)
  const saida = `${eu.id}|${text}`
  saindo.add(saida)
  // Vai só o comando com o hash, nunca o texto do prompt. O consentimento só existe quando houve o clique, e um clique vale para um envio: a fila vai sem ele.
  const envio = $.prompt
    .submit(auto || (vez && escolha !== 'um a um') ? { text } : { text, consent: `Clicou em "${escolha ? 'Executar' : 'Só esta'}" no painel: ${p.titulo}` })
    .then(r => r.drop ?? '', motivo)
    .finally(() => saindo.delete(saida))
  // A confirmação pode nunca voltar, quando o aplicativo junta o pedido a outra mensagem.
  // O relatório no INDEX, ou o cancelamento da fila, também encerra a espera.
  let voltou = false
  const semVolta = async () => {
    while (!voltou) {
      await $.clock.sleep(PASSO)
      if (voltou) break
      if (vez && (await read($, loteAtual))?.id !== vez.lote) break
      const { itens } = await lerPrompts(leitor($), raiz, [], await $.clock.now()).catch(() => ({ itens: [] as Prompt[] }))
      if (itens.some(i => i.nome === p.nome && i.estado === 'executado')) break
    }
    return ''
  }
  const falha = await Promise.race([envio, semVolta()]).finally(() => { voltou = true })
  await update($, semEnvio, () => falha)
  const regravar = async (registro: Omit<Registro, 'hora' | 'hash'>) =>
    gravarRegistro(leitor($), escritor($), raiz, p.nome, seguinte, { hora: await agoraISO($), hash: p.sha.slice(0, 8), ...registro })
  if (falha) {
    // Sem envio, o automático devolve o prompt ao card; o manual fica aprovado, com o comando para copiar.
    // Sem o envio registrado, a versão não conta como executada; a que recomeçava volta ao registro de antes.
    await regravar(foiEnviada(p) ? p.registro! : auto ? { estado: 'gerado', manual: true, falhou: true } : { ...dados, ...(eu.por && { por: eu.por }) })
    falar($, [{ id: `falha|${p.nome}|${await $.clock.now()}`, texto: `Atenção: o envio da ${falado(p.nome)} falhou`, som: 'envio-falhou' }]).catch(() => undefined)
    mostrarAviso($, `Não foi possível enviar a ${p.titulo} a este chat${auto || foiEnviada(p) ? '' : ': use "Copiar comando"'}`)
  } else if (!auto) await regravar({ ...base, estado: 'executando', enviado })
  await historiar($, raiz, p, escolha ? modoDaEscolha(escolha, vez!.fila) : vez ? `${modo} · fila ${vez.fila}` : modo, falha ? 'não enviado' : 'enviado ao chat')
  return falha
}

const tentar = async ($: EngineInterface, acao: () => Promise<unknown>) => {
  try {
    await acao()
  } catch (e) {
    if (motivo(e)) mostrarAviso($, motivo(e))
  }
  await update($, confirmando, () => '')
  await verificarPrompts($).catch(() => undefined)
}

const descartar = ($: EngineInterface, pasta: string, alvo: Prompt) =>
  tentar($, async () => {
    const parou = await quemParou($)
    const { raiz, p } = await decidir($, pasta, alvo, { estado: 'descartado' }, p =>
      podeDescartar({ ...p, estavel: true }, parou(p)) ? '' : `estado: ${p.estado}`)
    await historiar($, raiz, p, 'manual', 'descartado')
  })

const cancelarContagem = async ($: EngineInterface, pasta: string, alvo: Prompt) => {
  await update($, contagem, () => null)
  await tentar($, async () => {
    try {
      const { raiz, p } = await decidir($, pasta, alvo, { estado: 'gerado', manual: true }, p => (podeExecutar(p) ? '' : `estado: ${p.estado}`))
      await historiar($, raiz, p, 'automático', 'cancelado')
    } catch (e) {
      // Sem registrar o cancelamento, a contagem voltaria sozinha: melhor pausar.
      await mudarModo($, pasta, 'pausar')
      throw e
    }
  })
}

const copiarComando = async ($: EngineInterface, pasta: string, alvo: Prompt, surface: Parameters<EngineInterface['ui']['copy']>[0]['surface']) => {
  try {
    const raiz = await raizPermitida($, pasta)
    const { isCopied } = await $.ui.copy({ text: comandoDe(raiz, alvo), surface })
    mostrarAviso($, isCopied ? 'Comando copiado' : 'Não foi possível copiar')
  } catch (e) {
    mostrarAviso($, `Não foi possível copiar: ${motivo(e)}`)
  }
}

let contando = false
const contar = async ($: EngineInterface, pasta: string, alvo: Prompt) => {
  if (contando) return
  contando = true
  try {
    await update($, contagem, () => ({ nome: alvo.nome, sha: alvo.sha, falta: SEGUNDOS }))
    // O último segundo da contagem é o da reserva, dentro de executar.
    for (let falta = SEGUNDOS - 1; falta > 0; falta--) {
      await $.clock.sleep(1_000)
      // Cancelar, pausar ou trocar de modo apaga a contagem; nada aqui a recria.
      if ((await read($, contagem))?.sha !== alvo.sha || !(await automaticoVale($, pasta))) return
      await update($, contagem, c => c && { ...c, falta })
    }
    if (!(await read($, contagem))) return
    await executar($, pasta, alvo, 'automático', undefined, undefined, { ainda: async () => (await read($, contagem))?.sha === alvo.sha && (await automaticoVale($, pasta)) })
  } catch (e) {
    if (motivo(e)) mostrarAviso($, motivo(e))
  } finally {
    contando = false
    await update($, contagem, () => null)
    await verificarPrompts($).catch(() => undefined)
  }
}

// Envia os prompts da fila em ordem, cada um como mensagem própria; a sessão ocupada os enfileira.
// Apagar ou trocar o lote (Cancelar, Pausar, troca de modo) impede o próximo envio.
const enfileirar = async ($: EngineInterface, pasta: string, itens: Prompt[], auto: boolean, escolha?: 'todos') => {
  if (contando) return
  contando = true
  const id = await agoraISO($)
  const segue = async () =>
    (await read($, loteAtual))?.id === id && !(await read($, pausado)) && (!!escolha || (await lerEscolha($, 'filaPrompts', false))) &&
    (auto ? await automaticoVale($, pasta) : await lerEscolha($, 'pedirPermissao', true))
  const pulados: string[] = []
  try {
    await update($, avisoFila, () => '')
    await update($, loteAtual, () => ({ id, auto, itens, falta: auto ? SEGUNDOS : 0 }))
    for (let falta = SEGUNDOS - 1; auto && falta > 0; falta--) {
      await $.clock.sleep(1_000)
      if (!(await segue())) return
      await update($, loteAtual, l => l && { ...l, falta })
    }
    for (const [i, alvo] of itens.entries()) {
      // O segundo da reserva mantém a ordem e dá tempo de cancelar.
      if (!(await segue())) return
      // Sem confirmação, cada um só sai depois da linha do anterior no INDEX.md.
      while (auto && (await semConfirmacaoDesde($, pasta)) && (await read($, prompts)).itens.some(emExecucao)) {
        await $.clock.sleep(PASSO)
        if (!(await segue())) return
      }
      const vez = { lote: id, fila: `${i + 1}/${itens.length}` }
      try {
        const falha = await executar($, pasta, alvo, auto ? 'automático' : 'manual', vez, escolha, { ainda: segue })
        if (falha) {
          await update($, avisoFila, () => `Fila parada na ${alvo.titulo}: o envio falhou. As seguintes não foram enviadas.`)
          return
        }
      } catch (e) {
        if (e instanceof SemVez) {
          if (motivo(e)) mostrarAviso($, motivo(e))
          // Só este ficou com outro chat: segue para o próximo. Com outro prompt em execução, todos esperam.
          if (perdeuEste(e, alvo.nome)) continue
          if (e.rival && !auto) await update($, avisoFila, () => `${motivo(e)}. As seguintes não foram enviadas.`)
          return
        }
        // Mudou, sumiu ou já foi decidido: pula só este.
        pulados.push(alvo.titulo)
        await historiar($, await raizPermitida($, pasta), alvo, escolha ? modoDaEscolha(escolha, vez.fila) : `${auto ? 'automático' : 'manual'} · fila ${vez.fila}`, `pulado: ${motivo(e)}`)
      }
      await verificarPrompts($).catch(() => undefined)
    }
  } catch (e) {
    mostrarAviso($, motivo(e))
  } finally {
    contando = false
    if (pulados.length > 0) await update($, avisoFila, a => [`Fila: ${pulados.join(', ')} não foi enviada, porque mudou ou já foi decidida.`, a].filter(Boolean).join(' '))
    await update($, loteAtual, l => (l?.id === id ? null : l))
    await verificarPrompts($).catch(() => undefined)
  }
}

// ---- Escolha do usuário, com a confirmação ligada ----

const executarTodos = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, pergunta, () => null)
  await enfileirar($, pasta, itens, false, 'todos')
}
const executarUnico = ($: EngineInterface, pasta: string, alvo: Prompt) =>
  tentar($, async () => executar($, pasta, alvo, 'manual', { lote: await agoraISO($), fila: '1/1' }, 'um a um'))

// A que parou no meio: só com o clique e a confirmação, e nunca sozinha.
const recomecar = ($: EngineInterface, pasta: string, alvo: Prompt) =>
  tentar($, async () => executar($, pasta, alvo, 'manual', { lote: await agoraISO($), fila: '1/1' }, 'um a um', { recomeco: true }))

const conferirUm = async ($: EngineInterface, itens: Prompt[]) => {
  const antes = await read($, umAUm)
  if (!antes) return
  const { u, pulados } = avancarUm(antes, itens)
  if (u?.pos === antes.pos && u.envio === antes.envio) return
  if (pulados.length > 0) await update($, avisoFila, () => `Um a um: ${pulados.join(', ')} ficou de fora, porque mudou ou já foi decidida.`)
  const proximo = u && u.pos !== antes.pos ? u.itens[u.pos] : undefined
  if (proximo) falar($, [{ id: `um|${u!.id}|${u!.pos}`, texto: `Próxima: ${falado(proximo.nome)}. Aguardando a sua confirmação`, som: 'proxima' }]).catch(() => undefined)
  await update($, umAUm, atual => (atual?.id === antes.id && atual.pos === antes.pos && atual.envio === antes.envio ? u : atual))
}
const executarUm = async ($: EngineInterface, pasta: string) => {
  const u = await read($, umAUm)
  const alvo = u?.itens[u.pos]
  if (!u || !alvo || u.envio) return
  const passar = (envio: 'indo' | 'sim' | '', pos = u.pos) => update($, umAUm, a => (a?.id === u.id && a.pos === u.pos ? { ...a, pos, envio } : a))
  await passar('indo')
  await update($, avisoFila, () => '')
  try {
    const falha = await executar($, pasta, alvo, 'manual', { lote: u.id, fila: `${u.pos + 1}/${u.itens.length}` }, 'um a um')
    if (falha) await update($, avisoFila, () => `Um a um: o envio da ${alvo.titulo} falhou.`)
    await passar(falha ? '' : 'sim', falha ? u.pos + 1 : u.pos)
  } catch (e) {
    // Mudou ou já foi decidido: não envia e passa ao próximo, que também espera a confirmação.
    await update($, avisoFila, () => `Um a um: ${motivo(e)}`)
    await passar('', e instanceof SemVez && !perdeuEste(e, alvo.nome) ? u.pos : u.pos + 1)
  }
  await verificarPrompts($).catch(() => undefined)
}
const pularUm = async ($: EngineInterface) => {
  await update($, umAUm, u => (!u || u.envio ? u : u.pos + 1 < u.itens.length ? { ...u, pos: u.pos + 1 } : null))
  await verificarPrompts($).catch(() => undefined)
}
const descartarTodos = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, pergunta, () => null)
  for (const p of itens) await descartar($, pasta, p)
}

// "Todas": envia as pendentes e liga o automático neste chat, para as próximas não perguntarem.
const executarTodas = async ($: EngineInterface, pasta: string, itens: Prompt[]) => {
  await update($, confirmando, () => '')
  await ligarFila($, true)
  await mudarModo($, pasta, 'ligar')
  await enfileirar($, pasta, itens, false)
}

const cancelarFila = async ($: EngineInterface, pasta: string) => {
  const lote = await read($, loteAtual)
  await update($, loteAtual, () => null)
  if (!lote?.auto) return
  // Sem registrar, o automático contaria de novo os que não foram enviados.
  try {
    const { itens } = await lerPrompts(leitor($), await raizPermitida($, pasta), (await read($, prompts)).itens, await $.clock.now())
    for (const alvo of lote.itens.filter(l => itens.some(p => p.nome === l.nome && p.sha === l.sha && p.estado === 'gerado'))) {
      const { raiz, p } = await decidir($, pasta, alvo, { estado: 'gerado', manual: true }, p => (podeExecutar(p) ? '' : `estado: ${p.estado}`))
      await historiar($, raiz, p, 'automático · fila', 'cancelado')
    }
  } catch (e) {
    await mudarModo($, pasta, 'pausar')
    mostrarAviso($, motivo(e))
  }
  await verificarPrompts($).catch(() => undefined)
}

// Entrada discreta do card: três tons de borda, uma vez só.
const acender = async ($: EngineInterface) => {
  for (const nivel of [0, 1, 2]) {
    await update($, brilho, () => nivel)
    await $.clock.sleep(140)
  }
}

const verificarPrompts = async ($: EngineInterface) => {
  const antes = await read($, prompts)
  const [projeto] = await lerConfig($).catch(() => [])
  if (!projeto) return
  const { pasta, rotulo } = projeto
  const pede = await read($, pedirPermissao)
  let depois: Prompts
  const agora = await $.clock.now()
  try {
    const raiz = await raizDaPasta(leitor($), pasta)
    const { itens, historico, lendo } = raiz ? await lerPrompts(leitor($), raiz, antes.itens, agora) : { itens: [], historico: [], lendo: null }
    // A cópia com o nome certo aparece na próxima verificação.
    if (raiz) await corrigirNomes(leitor($), escritor($), raiz, itens).catch(() => undefined)
    for (const p of itens) {
      // Sem o registro da descoberta, um arquivo apagado sumiria sem deixar rastro.
      if (!raiz || p.registro || !p.estavel || !['gerado', 'antigo'].includes(p.estado)) continue
      const registro: Registro = { estado: 'gerado', hora: await agoraISO($), hash: p.sha.slice(0, 8) }
      if (await gravarRegistro(leitor($), escritor($), raiz, p.nome, 0, registro).catch(() => false)) p.registro = registro
    }
    // O que ainda não abre fica como estava na tela.
    depois = { pasta, erro: '', itens, historico: historico ?? antes.historico, lendo: lendo?.ilegivel ? antes.lendo : lendo }
  } catch (e) {
    depois = { ...antes, pasta, erro: motivo(e) }
  }
  // Com algo no termômetro, redesenha a cada passo.
  if (filaNoDisco(depois.itens, agora) || filaNoDisco(antes.itens, agora - PASSO)) await update($, pulso, () => agora)
  if (JSON.stringify(antes) !== JSON.stringify(depois)) await update($, prompts, () => depois)
  if (!depois.erro) await conferirUm($, depois.itens)
  // Na primeira verificação tudo parece novo: não fala.
  if (!depois.erro && antes.pasta === pasta) {
    const trabalhando = !!(await read($, sessoes))?.some(s => s.situacao === 'trabalhando')
    falar($, falasDosPrompts(antes, depois, agora, trabalhando).filter(f => pede || !f.novo)).catch(() => undefined)
  }
  await verificarTrava($)
  await verificarDecisoes($, pasta, depois.erro ? undefined : await raizDaPasta(leitor($), pasta).catch(() => undefined)).catch(() => undefined)
  if (depois.erro || !pede) return
  const chegaram = depois.itens.filter(
    p => esperaDecisao(p) && !antes.itens.some(a => a.nome === p.nome && a.sha === p.sha && a.estado === p.estado),
  )
  const primeira = antes.pasta !== pasta
  if (chegaram.length > 0) {
    // "Depois" vale até o próximo aviso.
    await update($, adiados, () => [])
    acender($).catch(() => undefined)
    if (!primeira && (await read($, avisar)) && (await read($, avisosCards)))
      mostrarAviso($, `${cru(rotulo)}: ${chegaram.slice(0, 3).map(p => p.titulo).join(', ')} aguardando sua decisão`)
  }
  if (contando || depois.itens.some(p => p.gravando) || !(await automaticoVale($, pasta))) return
  const desde = await semConfirmacaoDesde($, pasta)
  if (await lerEscolha($, 'filaPrompts', false)) {
    // Espera quem ainda está sendo gravado, para ir tudo no mesmo lote.
    if (depois.itens.some(p => p.estado === 'gerado' && !p.estavel)) return
    const prontos = depois.itens.filter(p => trava(p, depois.itens, agora, undefined, desde) === '').slice(0, LIMITE_LOTE)
    if (prontos.length > 0) enfileirar($, pasta, prontos, true).catch(() => undefined)
    return
  }
  const pronto = depois.itens.find(p => trava(p, depois.itens, agora, undefined, desde) === '')
  if (pronto) contar($, pasta, pronto).catch(() => undefined)
}

// ---- Decisões que esperam a pessoa, e o déjà vu ----

const verificarDecisoes = async ($: EngineInterface, pasta: string, raiz: string | undefined) => {
  const itens = (await read($, painel)).projetos.find(p => p.pasta === pasta)?.itens ?? []
  const antes = await read($, decisoes)
  // Sem conseguir ler os cliques, fica o que já estava na tela.
  const lista = raiz ? await lerDecisoes(leitor($), raiz, leiturasDe(pasta), itens).catch(() => (antes.pasta === pasta ? antes.lista : [])) : []
  const respondidas = raiz ? await lerRespondidas(leitor($), raiz, lista, await $.clock.now()).catch(() => (antes.pasta === pasta ? antes.respondidas : [])) : []
  // As de outro projeto só aparecem acima da caixa de mensagem, e só se este chat as citou.
  const codigos = (await read($, citados)).filter(c => !lista.some(d => d.codigo === c) && !respondidas.some(r => r.codigo === c))
  const outras = codigos.length === 0 ? [] : await $.fs.read(`${$.plugin.root}/pastas.json`).catch(() => null).then(c => raizesDosProjetos(leitor($), c, raiz ?? '')).catch(() => [])
  const vizinhas = await abertasNoVizinho(leitor($), outras.filter(x => x !== raiz), codigos, await $.clock.now())
  const agora = await $.clock.now()
  const recem = antes.pasta !== pasta ? [] : respondidas.filter(r => agora - r.quando < 60_000 && !antes.respondidas.some(a => a.codigo === r.codigo && a.quando === r.quando)).map(r => r.codigo)
  if (recem.length > 0) {
    await update($, recemConfirmadas, l => [...l, ...recem])
    $.clock.after(RECEM, () => update($, recemConfirmadas, l => l.filter(c => !recem.includes(c))))
  }
  const novo = { pasta, lista, respondidas, vizinhas }
  if (JSON.stringify(antes) !== JSON.stringify(novo)) await update($, decisoes, () => novo)
}

// Respondida digitando neste chat: gravada antes do envio, para dois chats nunca passarem juntos; os botões somem nos outros.
// A que já foi respondida em outro chat é barrada aqui. null: não é resposta de decisão, e passa.
const conferirResposta = async ($: EngineInterface, texto: string): Promise<{ drop: string } | { desfazer: () => Promise<unknown> } | null> => {
  if (texto.length > 80) return null
  const pasta = await pastaDoProjeto($).catch(() => '')
  const raiz = (pasta && (await raizDaPasta(leitor($), pasta).catch(() => ''))) || ''
  const eu = await euAqui($)
  const config = await $.fs.read(`${$.plugin.root}/pastas.json`).catch(() => null)
  const ver = async () => {
    const itens = raiz ? await comLeituras(leitor($), leiturasDe(pasta), await listar(leitor($), raiz), []) : []
    return { itens, lista: raiz ? await lerDecisoes(leitor($), raiz, leiturasDe(pasta), itens) : [] }
  }
  const raizes = await raizesDosProjetos(leitor($), config, raiz)
  const barrar = async (lista: Decisao[]) => {
    const antes = await respondidaAntes(leitor($), raizes, texto, eu, await $.clock.now(), lista)
    if (!antes) return null
    const id = `respondida|${antes.codigo}`
    const aviso = textoDaRespondida(antes, cru)
    await update($, alertas, a => [{ id, texto: aviso, detalhe: '' }, ...a.filter(x => x.id !== id)])
    mostrarAviso($, aviso)
    return { drop: t(aviso) }
  }
  const { itens, lista } = await ver()
  const r = respostaNoChat(texto, lista)
  if (!r) {
    const barrada = await barrar(lista)
    const v = barrada ? null : await abertaNoVizinho(leitor($), raizes.filter(x => x !== raiz), texto, await $.clock.now())
    if (!v) return barrada
    try {
      const { desfazer } = await decidirNoDisco(leitor($), escritor($), v.raiz, '', v.itens, v.decisao, 'responder', v.opcao, eu.nome, eu.id, eu.por, 'chat')
      mostrarAviso($, textoDoVizinho(v.decisao.codigo, v.raiz, cru))
      return { desfazer }
    } catch {
      return barrar(lista)
    }
  }
  try {
    const { desfazer } = await decidirNoDisco(leitor($), escritor($), raiz, leiturasDe(pasta), itens, r.decisao, 'responder', r.opcao, eu.nome, eu.id, eu.por, 'chat')
    return { desfazer }
  } catch {
    // Outro chat respondeu neste instante, ou o disco falhou: quem diz é o que ficou gravado.
    return barrar((await ver()).lista)
  }
}

let decidindo = false
const decidirDaqui = async ($: EngineInterface, pasta: string, d: Decisao, acao: AcaoDaDecisao, opcao = '', vizinha = '') => {
  if (decidindo) return
  decidindo = true
  try {
    if (acao === 'responder' && !(await lerEscolha($, 'pedirPermissao', true))) throw new Error('a permissão para executar está desligada')
    const raiz = vizinha || await raizPermitida($, pasta)
    const leituras = vizinha ? '' : leiturasDe(pasta)
    // Relido na hora: outro chat pode ter acabado de resolver.
    const listados = await listar(leitor($), raiz)
    const itens = !vizinha && (await read($, mostrarLeitura)) ? await comLeituras(leitor($), leituras, listados, []) : listados
    const eu = await euAqui($)
    const { decisao, desfazer } = await decidirNoDisco(leitor($), escritor($), raiz, leituras, itens, d, acao, opcao, eu.nome, eu.id, eu.por)
    if (acao !== 'responder') return
    const falha = await $.prompt
      .submit({ text: respostaAoChat(raiz, leituras, decisao, opcao), consent: `Clicou em "${opcao}" no painel: ${decisao.pergunta}` })
      .then(r => r.drop ?? '', motivo)
    if (falha) {
      await desfazer().catch(() => false)
      throw new Error(`a resposta não chegou ao chat: ${falha}`)
    }
  } catch (e) {
    mostrarAviso($, `Não foi feito: ${motivo(e)}`)
  } finally {
    decidindo = false
    await verificarPrompts($).catch(() => undefined)
  }
}

// ---- Leitura pedida a este chat: por clique ou, com a chave ligada aqui, ao chegar um relatório ----

const TENTATIVAS = 3
// Pedido gravado antes da 0.43.0 conta como um.
const vezesDe = (p: Pedidas[string] | undefined, item: Item) => (p?.mtimeMs === item.mtimeMs ? p.vezes ?? 1 : 0)
const desistidas = new Set<string>()

let pedindo = false
const pedirLeitura = async ($: EngineInterface, pasta: string, item: Item, clique: boolean) => {
  if (pedindo) return
  pedindo = true
  try {
    if (!podePedirLeitura(item.nome)) throw new Error('nome de arquivo fora do padrão')
    const raiz = await raizPermitida($, pasta)
    // Relido na hora: outro programa pode ter trocado quem lê.
    const { leitor: quem } = await lerQuemLe(leitor($), raiz)
    if (quem !== 'claude') throw new Error(`quem lê este projeto é o ${LEITORES[quem]}`)
    const { id: eu, por } = await euAqui($)
    const fora = foraDaEtapa(await lerRevezamento(leitor($), raiz), 'ler', por)
    if (fora) throw new Error(fora)
    const daqui = (await read($, painel)).projetos.filter(p => p.pasta === pasta).flatMap(p => p.itens)
    // A reserva vale para os três programas. Sem conseguir gravar o sinal, valem só os pedidos do Claude, logo abaixo.
    if (!(await reservarLeitura(leitor($), escritor($), raiz, item.nome, eu, daqui, relogioDe($), por).catch(() => true))) {
      if (clique) mostrarAviso($, `A leitura da ${item.titulo} ficou com outro chat`)
      return
    }
    const hora = await $.clock.now()
    const qual = chave(pasta, item.nome)
    // Primeiro o registro: sem ele, o mesmo pedido se repetiria a cada verificação. Se outro chat gravou antes, relê e confere.
    for (let tentativa = 0; ; tentativa++) {
      if (tentativa === 5) throw new Error('não foi possível registrar o pedido')
      const { value, version } = await $.store.get('leiturasPedidas', { isVersioned: true })
      const antes = (value ?? {}) as Pedidas
      const feita = antes[qual]
      if (feita?.mtimeMs === item.mtimeMs && feita.chat && feita.chat !== eu && hora - feita.hora <= LEITURA_ANTIGA) {
        if (clique) mostrarAviso($, `A leitura da ${item.titulo} ficou com outro chat`)
        return
      }
      const depois = { ...Object.fromEntries(Object.entries(antes).filter(([, p]) => hora - p.hora < 90 * DIA)), [qual]: { mtimeMs: item.mtimeMs, hora, vezes: vezesDe(feita, item) + 1, chat: eu } }
      const { isSet } = await $.store.set('leiturasPedidas', depois, { ifVersion: version })
      if (!isSet) continue
      await update($, pedidas, () => depois)
      break
    }
    const text = pedidoDeLeitura(raiz, leiturasDe(pasta), item.nome, por)
    const falha = await $.prompt
      .submit(clique ? { text, consent: `Clicou em "Ler agora" no painel: ${item.titulo}` } : { text })
      .then(r => r.drop ?? '', motivo)
    if (falha) {
      await gravarLendo(leitor($), escritor($), raiz, '', '').catch(() => false)
      mostrarAviso($, `Não foi possível pedir a leitura da ${item.titulo}: ${falha}`)
    }
  } catch (e) {
    mostrarAviso($, `Não foi possível pedir a leitura: ${motivo(e)}`)
  } finally {
    pedindo = false
  }
}

// A hora em que a leitura automática foi ligada neste chat; 0, desligada.
const lerLeitor = async ($: EngineInterface, pasta: string) => Number((await lerChat($)).leitor[pasta]) || 0
const mudarLeitor = async ($: EngineInterface, pasta: string, ligar: boolean) => {
  try {
    // Dali em diante, o que ficar pronto é lido, por mais que demore.
    const agora = await $.clock.now()
    await mudarChat($, c => {
      const { [pasta]: _, ...outros } = c.leitor
      return { ...c, leitor: ligar ? { ...outros, [pasta]: agora } : outros }
    })
  } catch (e) {
    mostrarAviso($, motivo(e))
  }
  await verificarLeitor($)
}

const mudarQuemLe = async ($: EngineInterface, pasta: string, quem: QuemLe) => {
  try {
    await gravarQuemLe(leitor($), escritor($), await raizPermitida($, pasta), { leitor: quem, automatica: false, desde: 0 })
  } catch (e) {
    mostrarAviso($, `Escolha não gravada: ${motivo(e)}`)
  }
  await verificarLeitor($)
}

const verificarLeitor = async ($: EngineInterface) => {
  const [config] = await lerConfig($).catch(() => [])
  if (!config) return
  // Escolha ilegível conta como desligada.
  const desde = await lerLeitor($, config.pasta).catch(() => 0)
  const onde = desde ? 'aqui' as const : '' as const
  if (onde !== (await read($, leitorAuto))) await update($, leitorAuto, () => onde)
  // Sem conseguir ler a escolha, a tela fica como está e ninguém lê sozinho.
  const escolha = await raizDaPasta(leitor($), config.pasta).then(raiz => (raiz ? lerQuemLe(leitor($), raiz) : { leitor: 'claude' as const, automatica: false, desde: 0 })).catch(() => null)
  const quem = escolha?.leitor ?? null
  if (quem && quem !== (await read($, quemLe))) await update($, quemLe, () => quem)
  const abertas = await read($, sessoes)
  const donos = await quemLeSozinho($, config.pasta).catch((): string[] => [])
  const r = await revezamentoDe($, config.pasta)
  const fora = foraDaEtapa(r, 'ler', (await euAqui($)).por)
  const ninguem = quem === 'claude' && (onde !== 'aqui' || fora !== '') && abertas !== null && !abertas.some(s => donos.includes(s.id) && (!r.ligado || s.programa === r.ler))
  if (ninguem !== (await read($, semLeitor))) await update($, semLeitor, () => ninguem)
  const feitas = (await $.store.get('leiturasPedidas').catch(() => undefined)) as Pedidas | undefined
  if (JSON.stringify(feitas ?? {}) !== JSON.stringify(await read($, pedidas))) await update($, pedidas, () => feitas ?? {})
  const agora = await $.clock.now()
  const { lendo, itens: gerados } = await read($, prompts)
  const daqui = (await read($, painel)).projetos.filter(p => p.pasta === config.pasta && p.leituras === '').flatMap(p => p.itens)
  const lendoAgora = !!lendo && agora - lendo.mtimeMs <= LEITURA_ANTIGA && !!emLeitura(lendo, daqui)
  const mostra = await read($, mostrarLeitura)
  // Com alguém executando ou lendo, o leitor pode só estar ocupado.
  const ocupados = lendoAgora || gerados.some(emExecucao)
  const leitorFechado = claudeFechado(r, 'ler', abertas)
  const ler: Abrir | null = ocupados || !mostra ? null
    : leitorFechado ? { quem: 'claude', desde: agora - 2 * DIA, programa: leitorFechado }
    : quem === 'opencode' ? { quem, desde: escolha!.automatica ? escolha!.desde : agora - LEITURA_ANTIGA }
      : ninguem && donos.length > 0 ? { quem: 'chat', desde: agora - 2 * DIA } : null
  // shortcut: daqui não dá para saber se o OpenCode já está aberto; vale até ele deixar um sinal no disco.
  // Com o revezamento, falta abrir o programa escolhido para executar, e nenhum outro.
  const executorFechado = claudeFechado(r, 'executar', abertas)
  const abrir = pedidosDe(daqui, gerados, ler, ocupados ? '' : executorFechado ? 'claude' : r.ligado && r.executar !== 'OpenCode' ? '' : 'opencode', agora, await read($, repetir), executorFechado)
  if (JSON.stringify(abrir) !== JSON.stringify(await read($, pedidosAbrir))) await update($, pedidosAbrir, () => abrir)
  const aviso = mostra ? paradasDe(daqui, agora) : []
  if (JSON.stringify(aviso) !== JSON.stringify(await read($, paradas))) await update($, paradas, () => aviso)
  falar($, [...aviso, ...abrir.filter(p => p.fala)].map(p => ({ id: p.id, texto: p.fala, som: p.som, suave: 'suave' in p && p.suave }))).catch(() => undefined)
  if (quem !== 'claude' || onde !== 'aqui' || fora || !mostra || lendoAgora) return
  const recente = noPeriodo('recentes', agora)
  // Hoje e ontem, e tudo o que ficou pronto depois de ligar. A hora do INDEX.md vem sem os segundos.
  const abertos = daqui.filter(i => emAberto(i) && podePedirLeitura(i.nome) && (recente(i.quando) || (i.mtimeMs >= desde && i.quando >= desde - 60_000)))
  for (const a of await read($, alertas)) if (a.id.startsWith('leitura|') && !abertos.some(i => a.id === `leitura|${i.nome}`)) await semAlerta($, a.id)
  const pedida = (i: Item) => {
    const p = feitas?.[chave(config.pasta, i.nome)]
    return p?.mtimeMs === i.mtimeMs ? p : undefined
  }
  // Com a execução neste chat, a leitura espera: juntos, os dois pedidos chegam numa mensagem só.
  const executando = ((await read($, automatico))?.aqui || (await read($, umAUm))?.envio) && (await read($, prompts)).itens.some(p => emExecucao(p) && agora - Date.parse(p.registro?.hora ?? '') <= LEITURA_ANTIGA)
  if (contando || executando) return
  // Uma leitura por vez; sem resposta no prazo, a mesma versão do arquivo é pedida até 3 vezes.
  if (abertos.some(i => agora - (pedida(i)?.hora ?? 0) <= LEITURA_ANTIGA)) return
  const eu = await $.session.id()
  const trabalhando = !!abertas?.some(s => s.id === eu && s.situacao === 'trabalhando')
  const vezes = (i: Item) => vezesDe(pedida(i), i)
  for (const i of trabalhando ? [] : abertos.filter(i => vezes(i) >= TENTATIVAS)) {
    const id = `desistiu|${i.nome}|${i.mtimeMs}`
    if (desistidas.has(id)) continue
    desistidas.add(id)
    await alertar($, `leitura|${i.nome}`, 'Leitura não feita', `${i.titulo}: foram ${TENTATIVAS} tentativas. Abra a versão e use Ler agora.`)
    falar($, [{ id, texto: `Atenção: a leitura da ${falado(i.nome)} falhou 3 vezes`, som: 'leitura-falhou' }]).catch(() => undefined)
  }
  // Primeiro quem ainda não foi pedido: uma versão que falha não segura as outras. Nova tentativa só com o chat livre.
  const proximo = abertos.filter(i => vezes(i) < TENTATIVAS && (vezes(i) === 0 || !trabalhando) && agora - i.mtimeMs >= 10_000).sort((a, b) => vezes(a) - vezes(b) || a.quando - b.quando)[0]
  if (proximo) pedirLeitura($, config.pasta, proximo, false).catch(() => undefined)
}

let ocupado = false
let iniciado = false
// No VS Code: o último desenho do painel tinha um botão à espera do clique ou a setinha de um bloco fechado. Um passo por desenho: com o painel fechado ou sem nenhum dos dois, o relógio para sozinho.
let esperaClique = false
let piscando = false
const piscar = ($: EngineInterface) => {
  esperaClique = true
  if (piscando) return
  piscando = true
  $.clock.after(PISCA, async () => {
    piscando = false
    if (esperaClique) await update($, apagado, a => !a)
  })
}

// Todo botão confirma o clique: fica verde com ✓ enquanto a ação corre e mais um instante. Repetir o clique no meio não repete a ação.
const CONFIRMA_CLIQUE = 800
const correndo = new Set<string>()
// Os que ainda mostram o verde. Painel recarregado no meio: começa vazio, e nenhum botão fica verde para sempre.
const acesos = new Set<string>()
const comSinal = async ($: EngineInterface, id: string, acao: () => unknown) => {
  if (correndo.has(id)) return
  correndo.add(id)
  acesos.add(id)
  try {
    await update($, clicado, () => id)
    await acao()
  } finally {
    correndo.delete(id)
    $.clock.after(CONFIRMA_CLIQUE, async () => {
      if (correndo.has(id)) return
      acesos.delete(id)
      await update($, clicado, c => (c === id ? '' : c))
    })
  }
}

const rodada = async ($: EngineInterface) => {
  if (ocupado || (await read($, pausado))) return
  ocupado = true
  try {
    // As do projeto e as de todos os chats podem ter mudado em outra sessão.
    await lerPreferencias($, false)
    await verificarSessoes($)
    await verificar($)
    await verificarPrompts($)
    await verificarLeitor($)
  } finally {
    ocupado = false
  }
}

// As peças da tela com os textos traduzidos na saída. Em português, são as próprias peças do aplicativo.
const traduzida = <T extends object>(tabela: T): T => {
  if (idiomaAtual() === 'pt') return tabela
  const doTexto = (v: unknown) => (typeof v === 'string' ? t(v) : v)
  const filhos = (c: unknown): unknown => {
    const lista = [c].flat(9).filter(x => x !== null && x !== undefined && typeof x !== 'boolean')
    return lista.length > 0 && lista.every(x => typeof x === 'string' || typeof x === 'number') ? t(lista.join('')) : lista.map(doTexto)
  }
  const nova = { ...tabela } as Record<string, unknown>
  for (const nome of ['Text', 'Button', 'Input', 'Select', 'Svg']) {
    const peca = nova[nome] as ((p: object) => unknown) | undefined
    if (peca) nova[nome] = (p: Record<string, unknown>) => peca({
      ...p,
      ...Object.fromEntries(['label', 'alt', 'placeholder'].filter(k => k in p).map(k => [k, doTexto(p[k])])),
      ...('children' in p && { children: filhos(p.children) }),
      ...(Array.isArray(p.options) && { options: p.options.map(o => ({ ...o, label: t(o.label) })) }),
    })
  }
  return nova as T
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    if (!iniciado) {
      iniciado = true
      // Na primeira vez espera a resposta do Windows, para já abrir no idioma certo; depois, confere sem segurar o painel.
      const vendo = verWindows($).catch(() => undefined)
      if (!(await $.store.get('idiomaWindows').catch(() => undefined))) await vendo
      await lerIdioma($)
      for (const name of COMANDOS)
        // Um nome já usado por outro plugin não pode impedir o painel de abrir.
        await $.command.register({ name, description: t('Abrir o painel de relatórios de execução') }).catch(() => undefined)
      // Lida só ao carregar: é a versão que está rodando neste chat, não a que está no disco.
      const manifesto = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).then(t => JSON.parse(t) as { version?: unknown }, () => null)
      await update($, versao, () => (typeof manifesto?.version === 'string' ? manifesto.version : ''))
      // Ao recarregar, quem contava ou enviava não existe mais: a fila guardada ficaria presa na tela.
      await update($, contagem, () => null)
      await update($, loteAtual, () => null)
      await update($, umAUm, u => (u?.envio === 'indo' ? { ...u, envio: 'sim' as const } : u))
      await lerPreferencias($, true)
      await verSeEhNovo($)
      await rodada($)
      $.clock.every(PASSO, () => rodada($))
      $.clock.every(2_000, async () => { if (!(await read($, pausado))) await verBackup($) })
      // Abrir sem janela ligada só gera o aviso "no surface is attached": aí quem abre é o session.attach.
      faltaAbrir = true
      if ((await $.session.surfaces()).length > 0) abrirAoIniciar($)
    }
    return next(e)
  })
  on('session.attach', async ($, e, next) => {
    const ligada = await next(e)
    abrirAoIniciar($)
    return ligada
  })

  for (const command of COMANDOS)
    on('command.run', { command }, async $ => {
      await abrir($)
      const { erro, projetos: todos } = await read($, painel)
      const projetos = recentes(todos, await $.clock.now())
      const novos = contarNovos(projetos, await read($, vistos)).length
      const mostra = await read($, mostrarLeitura)
      const resumo = projetos.map(p => {
        const { abertos, textoReabertos } = contarCiclo(p.itens)
        const ciclo = !mostra ? '' : p.leituras ? `, leituras: ${p.leituras}` : `, ${abertos} em aberto, ${textoReabertos}`
        return `${cru(p.rotulo)}: ${p.situacao}, ${p.itens.length} relatórios de hoje e ontem${ciclo}`
      })
      const agora = ((await read($, sessoes)) ?? []).map(s => `${cru(s.projeto)} (${s.programa}): ${s.situacao}`)
      const avisos = `Avisos na tela: ${(await read($, avisar)) ? 'ligados' : 'desligados'}`
      const v = await read($, versao)
      return { text: [erro, v && `Versão do mod: ${v}`, ...resumo, `${novos} não vistos`, avisos, 'Sessões agora:', ...agora].filter((x): x is string => !!x).map(t).join('\n') }
    })

  // Só o comando copiado do painel e a mensagem que começa com a etiqueta de um prompt são conferidos.
  on('prompt.submit', async ($, e, next) => {
    const eu = await $.session.id().catch(() => '')
    if (saindo.delete(`${eu}|${e.text}`)) return next(e)
    if (!pareceColado(e.text)) {
      const resposta = await conferirResposta($, e.text).catch(() => null)
      if (resposta && 'drop' in resposta) return resposta
      const desfazer = async () => { await resposta?.desfazer().catch(() => undefined) }
      const fim = await next(e).catch(async x => {
        await desfazer()
        throw x
      })
      if (fim.drop !== undefined) await desfazer()
      if (resposta) await verificarPrompts($).catch(() => undefined)
      return fim
    }
    const r = await conferirMensagem($, e.text).catch(() => null)
    if (!r) return next(e)
    if ('drop' in r) return r
    const desfazer = () => r.devolver().catch(() => undefined)
    const fim = await next(e).catch(async x => {
      await desfazer()
      throw x
    })
    if (fim.drop !== undefined) await desfazer()
    return fim
  })

  // O preparo vem depois da ferramenta e nunca muda nem derruba o resultado dela.
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => aposAlterar($, e.file_path, await next(e)))
  on('tool.call', { tool: 'Write' }, async ($, e, next) => aposAlterar($, e.file_path, await next(e)))
  on('tool.call', { tool: 'NotebookEdit' }, async ($, e, next) => aposAlterar($, e.notebook_path, await next(e)))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) turno = { id: e.turnId, modelo: await modeloDaVez($, e.text).catch(() => undefined), inicio: (await $.clock.now()) - 2_000, respondeu: [], citados: new Map() }
    return next(e)
  })
  // Só o pedido ao modelo muda, e só enquanto a tarefa dura; subagente fica com o dele.
  on('turn.step', async function* ($, e, next) {
    const daqui = e.agentId === undefined && turno?.id === e.turnId ? turno : null
    const r = yield* next(daqui?.modelo ? { ...e, model: daqui.modelo.id } : e)
    const quem = r.usage?.model
    if (!daqui || !quem) return r
    daqui.respondeu = [...daqui.respondeu.filter(m => m !== quem), quem]
    for (const { name, input } of r.toolUses ?? [])
      if (!['Read', 'Grep', 'Glob'].includes(name)) for (const a of arquivosCitados(input)) daqui.citados.set(a, [...new Set([...(daqui.citados.get(a) ?? []), quem])])
    return r
  })

  // Só o fim de uma resposta normal da conversa principal; o texto dela nunca muda.
  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId === undefined) await anotarQuemRespondeu($).catch(() => undefined)
    if (e.agentId !== undefined || e.reason !== 'answer') return r
    const novos = citadosEm(e.answer ?? '')
    if (novos.length > 0) await update($, citados, a => [...new Set([...novos, ...a])].slice(0, 10))
    await prepararSeHaRelatorio($, e.durationMs).catch(() => undefined)
    await salvarNoGit($).catch(x => alertar($, 'commit', 'Versão não salva no git', `${motivo(x)}. O painel tenta de novo no fim da próxima resposta.`))
    return r
  })

  // A regra vai junto do plugin: o CLAUDE.md da pessoa não é tocado e, sem o YPanel, ela deixa de valer.
  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    const pasta = e.traits.includes('bare') ? '' : await pastaDoProjeto($)
    return pasta ? { sections: [...r.sections, { id: `${$.plugin.name}:relatorios`, text: regraDosRelatorios(pasta, await revezamentoDe($, pasta), (await euAqui($)).por), scope: 'session' as const }] } : r
  })

  // Os botões da decisão também no chat, acima da caixa de mensagem. É a mesma decisão do painel: respondida em um lugar, trava nos outros.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { pasta, lista, vizinhas } = await read($, decisoes)
    const abertas = [...lista.filter(d => !d.resposta && d.opcoes.length > 0).map(decisao => ({ raiz: '', decisao })), ...vizinhas].slice(0, 2)
    if (e.props.hasSurvey || abertas.length === 0) return next(e)
    const debaixo = await next(e).catch(() => undefined)
    const escolha = await read($, idioma)
    usarIdioma(escolha.escolha === 'windows' ? escolha.windows : escolha.escolha)
    const { Box, Text, Button } = traduzida($.ui.resolve(e))
    const pede = await lerEscolha($, 'pedirPermissao', true)
    const clicou = await read($, clicado)
    return (
      <Box flexDirection="column" gap={0}>
        {abertas.map(({ raiz, decisao: d }) => (
          <Box key={`chat|${d.codigo}`} gap={1} flexWrap="wrap" alignItems="center">
            <Text color="warning">{cru(`⏸ ${d.titulo} · ${d.pergunta}`)}</Text>
            {pede ? d.opcoes.map((o, i) => {
              const key = `chat-${i}|${d.codigo}`
              return <Button key={key} variant={i === 0 ? 'primary' : undefined} onPress={() => comSinal($, key, () => decidirDaqui($, pasta, d, 'responder', o, raiz))}>{cru(`${clicou === key && acesos.has(key) ? '✅ ' : ''}${o}`)}</Button>
            }) : <Text dimColor>Permitir que o YPanel execute está desligada: responda no chat.</Text>}
          </Box>
        ))}
        {debaixo}
      </Box>
    )
  })

  // O sensor do Claude Desktop conta se a pessoa pediu menos movimento.
  on('ui.message', { element: 'sensor' }, async ($, e, next) => {
    const valor = (e.data as { reduzido?: unknown } | null)?.reduzido === true
    if (valor !== (await read($, reduzido))) await update($, reduzido, () => valor)
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    esperaClique = false
    const escolhaIdioma = await read($, idioma)
    usarIdioma(escolhaIdioma.escolha === 'windows' ? escolhaIdioma.windows : escolhaIdioma.escolha)
    const tabela = traduzida($.ui.resolve(e))
    const { Box, Text } = tabela
    // No Claude Desktop o botão nativo segue o tema do aplicativo e some no fundo escuro: aqui ele é uma pílula desenhada.
    // O terminal não desenha SVG, embora a tabela dele traga o nome.
    const Desenho = e.surface !== 'terminal' && 'Svg' in tabela ? tabela.Svg : null
    const Svg = e.surface === 'desktop' ? Desenho : null
    const animaLigada = await read($, animacoes)
    const apagou = e.surface === 'vscode' && animaLigada && (await read($, apagado))
    // chama: espera o clique para seguir. O nome fica amarelo e pisca até o clique.
    const foiClicado = await read($, clicado)
    const Button = ({ tom: pedido, chama: espera, ...dados }: ButtonProps & { tom?: Tom; chama?: boolean; children?: unknown }) => {
      const escrito = [dados.children].flat(9).filter(c => typeof c === 'string' || typeof c === 'number').join('')
      const texto = escrito || dados.label
      const id = `${dados.key}|${escrito}`
      const foi = foiClicado === id && acesos.has(id)
      const chama = espera && !foi
      const tom = foi ? 'clicado' : chama ? 'chamada' : pedido
      const aoApertar = dados.onPress as ((...a: unknown[]) => unknown) | undefined
      const props = { ...dados, ...(aoApertar && { onPress: (...a: unknown[]) => comSinal($, id, () => aoApertar(...a)) }) } as typeof dados
      const figura = ([dados.children].flat(9)[0] as { props?: { source?: unknown } } | undefined)?.props
      if (foi && Svg && props.plain && !escrito && figura?.source) return tabela.Button({ ...props, children: <Svg {...figura} source={ICONE_CLICADO} alt={texto ?? ''} /> } as never)
      if (foi && texto && !Svg) return tabela.Button({ ...props, children: `✅ ${texto}` } as never)
      // O VS Code só aceita texto simples no botão, na cor do tema: quem pisca em amarelo é a bolinha junto do nome, e o botão não muda.
      if (chama && texto && e.surface === 'vscode') {
        if (animaLigada) piscar($)
        return tabela.Button({ ...props, children: `${apagou ? '\u26ab' : '\u{1f7e1}'} ${texto}` } as never)
      }
      if (!Svg || props.plain || !texto) return tabela.Button(props as never)
      return tabela.Button({
        ...props,
        plain: true,
        label: props.label ?? texto,
        children: <Svg {...pilula(`${foi ? '✓ ' : ''}${t(texto)}`, tom ?? (props.variant === 'primary' ? 'principal' : 'neutro'), (chama || foi) && animaLigada)} alt={texto} />,
      } as never)
    }
    // O VS Code e o celular desenham só o rótulo do botão, sem o que há dentro dele.
    const soRotulo = e.surface === 'vscode' || e.surface === 'mobile'
    const mostra = await read($, mostrarLeitura)
    const escolhido = await read($, aberto)

    const compacta = await read($, compacto)
    // Peças comuns às duas telas.
    const tela = (conteudo: RenderChildren) => compacta
      ? <Box flexDirection="column" gap={RENTE} backgroundColor={TEMA.fundo} paddingX={0.5} paddingY={RENTE}>{conteudo}</Box>
      : <Box flexDirection="column" gap={1} backgroundColor={TEMA.fundo} padding={1}>{conteudo}</Box>
    // Sem paddingY, a borda acrescenta o preenchimento padrão do aplicativo em cima e embaixo.
    const cartao = (borda: string, conteudo: RenderChildren, fundo = TEMA.cartao) => compacta
      ? <Box flexDirection="column" borderStyle="round" borderColor={borda} backgroundColor={fundo} paddingX={0.75} paddingY={0}>{conteudo}</Box>
      : <Box flexDirection="column" borderStyle="round" borderColor={borda} backgroundColor={TEMA.cartao} paddingX={1}>{conteudo}</Box>
    // Texto longo ao passar o mouse. O VS Code não tem esse recurso: lá fica só o texto curto (o longo está no README).
    const dica = (key: string, curto: RenderChildren, longo: string) => (
      <Box key={`dica-${key}`} position="relative" flexShrink={1} minWidth={0}>
        {curto}
        <Box position="absolute" top={1.4} left={0} width={44} display="none" hover={{ display: 'flex' }} borderStyle="round" borderColor={AZUL.borda} backgroundColor={TEMA.cartao} paddingX={1} paddingY={RENTE}>
          <Text color={TEMA.texto} size="caption">{longo}</Text>
        </Box>
      </Box>
    )
    const etiqueta = (fundo: string, texto: string) => (
      <Box backgroundColor={fundo} paddingX={1} flexShrink={0}>
        <Text color="#FFFFFF" size="caption" weight="semibold">{texto}</Text>
      </Box>
    )
    const titulo = (texto: string) => <Text color={TEMA.suave} size="caption" weight="semibold">{texto}</Text>
    // prompt → execução → leitura → fechado, com o passo atual realçado.
    const ciclo = ({ atual, reaberto, semPrompt }: PassoDoCiclo) => (
      <Box columnGap={1} rowGap={compacta ? 0 : 1} flexWrap={compacta ? 'nowrap' : 'wrap'} flexShrink={compacta ? 0 : 1} alignItems="center">
        {PASSOS.map((nome, i) => {
          const cor = nome === 'Leitura' ? LARANJA : nome === 'Fechado' ? VERDE : AZUL
          if (i === atual) return etiqueta(reaberto ? VERMELHO.faixa : cor.faixa, `${i === 3 ? '✓' : reaberto ? '✗' : '●'} ${nome}`)
          if (i === 0 && semPrompt) return <Text size="caption" color={TEMA.suave}>sem prompt</Text>
          // O VS Code ignora o tamanho da letra: no compacto, só o passo atual leva o nome, para caber na linha.
          return <Text size="caption" color={i < atual ? cor.texto : TEMA.suave}>{`${i < atual ? '✓' : '○'}${compacta && soRotulo ? '' : ` ${nome}`}`}</Text>
        })}
      </Box>
    )

    const { pasta, erro: erroPrompts, itens: gerados, historico, lendo } = await read($, prompts)
    await read($, pulso)
    const agora = await $.clock.now()
    const anima = (await read($, animacoes)) && !(await read($, reduzido))
    // O terminal não desenha SVG: lá fica só o texto ao lado.
    const icone = (qual: typeof CUBO, vivo: boolean, lado: number, alt: string) =>
      Desenho && (
        <Box flexShrink={0}><Desenho source={vivo && anima ? qual.animado : qual.parado} alt={alt} width={lado} height={lado} /></Box>
      )
    const decorrido = (desde: number) => {
      const min = Math.floor((agora - desde) / 60_000)
      return min < 1 ? (compacta ? '<1 min' : 'menos de 1 min') : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`
    }
    const emExibicao = await read($, exibindo)
    const exibe = (nome: string) => (emExibicao[nome] ?? 0) > agora
    // Durante o tempo mínimo de "lendo…", a leitura recém-gravada ainda conta como aberta.
    const { erro, projetos: gravados } = await read($, painel)
    const todos = gravados.map(p => ({ ...p, itens: p.itens.map(i => (exibe(i.nome) ? { ...i, leitura: null } : i)) }))
    const jaPedidas = await read($, pedidas)
    const olhar = (jaVisto: boolean) => (
      <Box gap="xs" flexWrap="nowrap" flexShrink={0} alignItems="center">
        {Desenho && <Desenho source={jaVisto ? OLHO.aberto : OLHO.fechado} alt={jaVisto ? 'Olho aberto' : 'Olho fechado'} width={compacta ? 16 : 18} height={compacta ? 16 : 18} />}
        <Text color={jaVisto ? TEMA.suave : AMARELO} weight={jaVisto ? 'regular' : 'semibold'} size="caption">{jaVisto ? 'visto' : 'não visto'}</Text>
      </Box>
    )
    const abrirRelatorio = async (pasta: string, item: Item) => {
      const alvo = { pasta, nome: item.nome }
      await update($, aberto, () => alvo)
      // Só conta como visto o que abriu de fato.
      const abriu = await carregar($, alvo).then(() => true, () => false)
      if (abriu) await marcar($, [{ pasta, item }])
    }
    const abertos = todos.flatMap(p => p.itens).filter(emAberto)
    const pedidaDe = (i: Item) => todos.flatMap(p => {
      const p1 = p.itens.includes(i) ? jaPedidas[chave(p.pasta, i.nome)] : undefined
      return p1?.mtimeMs === i.mtimeMs && agora - p1.hora <= LEITURA_ANTIGA ? [p1] : []
    })[0]
    const chats = (await read($, sessoes)) ?? []
    const leitorTrabalha = (i: Item) => {
      const pedida = pedidaDe(i)
      return !!pedida && chats.some(s => (pedida.chat ? s.id === pedida.chat : s.programa === 'Claude Desktop') && s.situacao === 'trabalhando')
    }
    const sendoLido = lendo ? abertos.find(i => i === emLeitura(lendo, [i])) : undefined
    // Uma animação de leitura por vez: a do relatório sendo lido ou a do aberto mais recente.
    const leituraViva = sendoLido ?? abertos[0]
    const leitorDaqui = await read($, quemLe)
    const reveza = await read($, revezamento)
    const nomeDoLeitor = reveza.ligado ? reveza.ler! : LEITORES[leitorDaqui]
    const esteChat = await $.session.id()
    const esteAqui = chats.find(s => s.id === esteChat)?.programa
    const foraExecutar = foraDaEtapa(reveza, 'executar', esteAqui)
    const foraLer = foraDaEtapa(reveza, 'ler', esteAqui)
    const ninguemLe = mostra && (await read($, semLeitor))
    const travadas = await read($, paradas)
    // O programa que está lendo: o do sinal no disco ou o do chat que recebeu o pedido. Sem saber, quem foi escolhido.
    const quemEstaLendo = (i: Item) => {
      const doPedido = leitorDaqui === 'claude' ? chats.find(s => s.id === pedidaDe(i)?.chat)?.programa : undefined
      return (lendo && versaoDe(i.nome) === lendo.versao && lendo.por) || (doPedido === 'VS Code' || doPedido === 'Claude Desktop' ? doPedido : nomeDoLeitor)
    }
    const situacaoDaLeitura = (i: Item) => {
      if (i.leitura) {
        const idade = agora - i.leitura.mtimeMs
        return idade >= 0 && idade < LEITURA_BREVE ? { texto: 'leitura gravada ✓', vivo: false } : null
      }
      if (exibe(i.nome)) return { texto: `${quemEstaLendo(i)} lendo…`, vivo: true }
      const pedida = pedidaDe(i)
      if (i !== sendoLido && pedida !== undefined)
        return leitorTrabalha(i) ? { texto: `${quemEstaLendo(i)} lendo… · ${decorrido(pedida.hora)}`, vivo: true } : { texto: 'leitura pedida', vivo: false }
      if (i !== sendoLido && i.nome !== sendoLido?.nome) return { texto: 'aguardando leitura', vivo: !sendoLido && i.nome === leituraViva?.nome }
      if (agora - lendo!.mtimeMs > LEITURA_ANTIGA) return { texto: 'leitura pendente', vivo: false }
      return { texto: `${quemEstaLendo(i)} lendo… · ${decorrido(lendo!.inicio)}`, vivo: true }
    }

    if (escolhido) {
      const lido = await carregar($, escolhido).catch(e => ({ falha: motivo(e) }))
      const item = todos
        .find(p => p.pasta === escolhido.pasta)?.itens.find(i => i.nome === escolhido.nome)
      const leitura = mostra && !exibe(escolhido.nome) ? await carregarLeitura($, escolhido).catch(e => ({ falha: motivo(e) })) : null
      const textoLeitura = leitura && 'texto' in leitura ? leitura.texto.slice(0, LIMITE_TELA_LEITURA) : ''
      const prompt = await carregarPrompt($, escolhido).catch(e => ({ falha: motivo(e) }))
      const textoPrompt = prompt && 'texto' in prompt ? prompt.texto.slice(0, LIMITE_TELA_LEITURA) : ''
      const registroDaqui = await raizPermitida($, escolhido.pasta).then(r => registroDaVersao(leitor($), r, escolhido.nome)).catch(() => null)
      const hash = item ? await hashDe($, escolhido.pasta, item, agora) : ''
      const autores = await raizPermitida($, escolhido.pasta).then(r => lerAutores(leitor($), r, escolhido.nome)).catch(() => ({}))
      const etiquetas = etiquetasDe(registroDaqui, leitura && 'texto' in leitura ? leitura : null, prompt && 'texto' in prompt ? prompt : null, autores)
      const espaco = LIMITE_TELA - textoLeitura.length - textoPrompt.length
      const passo = mostra && item ? passoDoItem(item) : null
      const hora = (ms: number) => data(ms, { timeStyle: 'short' })
      const horaDaLeitura = (ms: number) => {
        if (!ms) return 'leitura sem horário'
        const outroDia = item && diaDe(ms) !== diaDe(item.quando)
        return `leitura ${outroDia ? `em ${data(ms, { day: '2-digit', month: '2-digit' })} ` : ''}às ${hora(ms)}`
      }
      const copiar = async (surface: typeof e.surface, qual: 'Relatório copiado' | 'Leitura copiada' | 'Prompt copiado') => {
        try {
          const lido = await (qual === 'Relatório copiado' ? carregar($, escolhido) : qual === 'Prompt copiado' ? carregarPrompt($, escolhido) : carregarLeitura($, escolhido))
          if (!lido) throw new Error('o arquivo não existe mais')
          const { isCopied } = await $.ui.copy({ text: lido.texto, surface })
          mostrarAviso($, !isCopied ? 'Não foi possível copiar' : lido.cortado ? `${qual}, só o começo: o arquivo é grande demais` : qual)
        } catch (falha) {
          mostrarAviso($, `Não foi possível copiar: ${motivo(falha)}`)
        }
      }
      const copiarTudo = async (surface: typeof e.surface) => {
        try {
          const [leitura, relatorio, prompt] = await Promise.all([carregarLeitura($, escolhido), carregar($, escolhido), carregarPrompt($, escolhido)])
          const registro = await registroDaVersao(leitor($), await raizPermitida($, escolhido.pasta), escolhido.nome).catch(() => null)
          const { isCopied } = await $.ui.copy({ text: partesJuntas(`# ${item?.titulo ?? escolhido.nome}\n\n${quemFez(registro, leitura, prompt, await lerAutores(leitor($), await raizPermitida($, escolhido.pasta), escolhido.nome).catch(() => ({})))}`, leitura, relatorio, prompt), surface })
          mostrarAviso($, !isCopied ? 'Não foi possível copiar' : [leitura, relatorio, prompt].some(p => p?.cortado) ? 'Tudo copiado; do arquivo grande demais, só o começo' : 'Tudo copiado')
        } catch (falha) {
          mostrarAviso($, `Não foi possível copiar: ${motivo(falha)}`)
        }
      }
      const tituloDoBloco = (fundo: string, nome: string, botao: RenderChildren, cor: string, quem: string) => (
        <Box flexDirection="column" marginBottom={compacta ? RENTE : 1}>
          <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
            <Box backgroundColor={fundo} paddingX={1}>
              <Text color="#FFFFFF" size="footnote" weight="semibold">{nome}</Text>
            </Box>
            {botao}
          </Box>
          {quem !== '' && <Text color={cor} size="caption" weight="semibold">{quem}</Text>}
        </Box>
      )
      // A lista vem da mais nova para a mais antiga: a seta da esquerda vai para a anterior, a da direita para a seguinte.
      const irmaos = todos.find(p => p.pasta === escolhido.pasta)?.itens ?? []
      const aqui = irmaos.findIndex(i => i.nome === escolhido.nome)
      const seta = (key: string, sinal: string, nome: string, alvo: Item | undefined) => alvo
        ? <Button key={key} label={soRotulo ? undefined : `${nome}: ${alvo.titulo}`} onPress={() => abrirRelatorio(escolhido.pasta, alvo)}>{sinal}</Button>
        : <Box paddingX={1}><Text color={TEMA.linha}>{sinal}</Text></Box>
      return tela([
        <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Box gap={1} flexWrap="nowrap" alignItems="center">
            <Button key="voltar" onPress={() => update($, aberto, () => null)}>← Voltar</Button>
            {!('falha' in lido) && <Button key="copiar-tudo" onPress={p => copiarTudo(p.surface)}>Copiar tudo</Button>}
          </Box>
          {aqui >= 0 && irmaos.length > 1 && <Box gap={1} flexWrap="nowrap" alignItems="center">
            {seta('anterior', '<', 'Versão anterior', irmaos[aqui + 1])}
            <Text color={TEMA.suave} tabular size="caption">{`${irmaos.length - aqui} de ${irmaos.length}`}</Text>
            {seta('proximo', '>', 'Próxima versão', irmaos[aqui - 1])}
          </Box>}
        </Box>,
        cartao(TEMA.linha, [
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Text color={TEMA.texto} weight="semibold">{item?.titulo ?? escolhido.nome}</Text>
            {item && (
              <Text color={TEMA.suave} tabular size="footnote">
                <Text color={COR[item.selo]}>{CURTO[item.selo]}</Text>
                <Text color={TEMA.suave}>{` · ${data(item.quando, { dateStyle: 'short', timeStyle: 'short' })}`}</Text>
              </Text>
            )}
          </Box>,
          passo && ciclo(passo),
          item && (item.commits || item.detalhe) && (
            <Text color={TEMA.suave} size="caption">{cru([hash ? '' : item.commits, item.detalhe].filter(Boolean).join(' · '))}</Text>
          ),
          mostra && item && !(leitura && 'falha' in leitura) && (
            <Text color={TEMA.suave} size="caption">
              <Text color={TEMA.suave}>{`Ciclo: execução gravada às ${hora(item.quando)} · ${leitura ? horaDaLeitura(leitura.quando) : 'aguardando leitura'} · `}</Text>
              <Text weight="semibold" color={leitura ? COR_CICLO[leitura.ciclo] : TEMA.texto}>{leitura ? CICLO_LONGO[leitura.ciclo] : 'ABERTO'}</Text>
            </Text>
          ),
          item && hash !== '' && <Text color={TEMA.suave} size="caption">{`Hash do commit: ${hash}`}</Text>,
        ]),
        passo && item && !leitura && item.leitura === null && cartao(LARANJA.borda, [
          <Box gap={1} flexWrap="nowrap" alignItems="center">
            {icone(LIVRO, situacaoDaLeitura(item)!.vivo, compacta ? 20 : 44, 'Livro com lupa')}
            <Box flexGrow={1}><Text color={LARANJA.texto} size="footnote" weight="semibold">{situacaoDaLeitura(item)!.texto}</Text></Box>
            {(leitorDaqui !== 'claude' || foraLer !== '') && <Text color={TEMA.suave} size="caption">{`quem lê: ${nomeDoLeitor}`}</Text>}
            {leitorDaqui === 'claude' && foraLer === '' && !situacaoDaLeitura(item)!.texto.includes('lendo') && podePedirLeitura(item.nome) && (
              pedidaDe(item) !== undefined
                ? <Text color={TEMA.suave} size="caption">{`às ${hora(pedidaDe(item)!.hora)}`}</Text>
                : <Button key="ler-agora" chama variant="primary" onPress={() => pedirLeitura($, escolhido.pasta, item, true)}>Ler agora</Button>
            )}
          </Box>,
          ninguemLe && <Text color={AMARELO} size="caption">{SEM_LEITOR}</Text>,
        ]),
        leitura && cartao(LARANJA.borda, [
          tituloDoBloco(LARANJA.faixa, autorDaLeitura(textoLeitura), textoLeitura !== '' && <Button key="copiar-leitura" onPress={p => copiar(p.surface, 'Leitura copiada')}>Copiar leitura</Button>, LARANJA.texto, etiquetas.leitura),
          'falha' in leitura ? (
            <Text color={VERMELHO.texto} size="footnote">Não foi possível abrir a leitura: {leitura.falha}</Text>
          ) : (
            <Box flexDirection="column">
              {(leitura.cortado || leitura.texto.length > LIMITE_TELA_LEITURA) && <Text color={AMARELO} size="footnote">Leitura grande: a tela mostra só o começo.</Text>}
              <Text color={TEMA.texto} size="footnote">{cru(textoLeitura)}</Text>
            </Box>
          ),
        ]),
        'falha' in lido ? (
          <Text color={VERMELHO.texto}>Não foi possível abrir: {lido.falha}</Text>
        ) : cartao(AZUL.borda, [
          tituloDoBloco(AZUL.faixa, `Relatório da execução · ${item?.titulo ?? escolhido.nome}`, <Button key="copiar" onPress={p => copiar(p.surface, 'Relatório copiado')}>Copiar relatório</Button>, AZUL.texto, `Execução: ${etiquetas.execucao}`),
          <Text color={AZUL.texto} size="caption" weight="semibold">{`Relatório: ${etiquetas.relatorio}`}</Text>,
          (lido.cortado || lido.texto.length > espaco) && <Text color={AMARELO} size="footnote">Relatório grande: a tela mostra só o começo.</Text>,
          <Text color={TEMA.texto} mono size="footnote">{cru(lido.texto.slice(0, espaco)) || '(arquivo vazio)'}</Text>,
        ]),
        !('falha' in lido) && cartao(VIOLETA.borda, [
          tituloDoBloco(VIOLETA.faixa, `Prompt · ${item?.titulo ?? escolhido.nome}`, textoPrompt !== '' && <Button key="copiar-prompt" onPress={p => copiar(p.surface, 'Prompt copiado')}>Copiar prompt</Button>, VIOLETA.texto, !prompt ? '' : etiquetas.prompt === 'prompt sem etiqueta' ? etiquetas.prompt : cru(etiquetas.prompt)),
          prompt && <Text color={TEMA.suave} size="caption">{`Criado por: ${etiquetas.criado === 'não informado' ? etiquetas.criado : cru(etiquetas.criado)}`}</Text>,
          !prompt ? (
            <Text color={TEMA.suave} size="footnote">Prompt não encontrado</Text>
          ) : 'falha' in prompt ? (
            <Text color={VERMELHO.texto} size="footnote">Não foi possível abrir o prompt: {prompt.falha}</Text>
          ) : (
            <Box flexDirection="column">
              {(prompt.cortado || prompt.texto.length > LIMITE_TELA_LEITURA) && <Text color={AMARELO} size="footnote">Prompt grande: a tela mostra só o começo.</Text>}
              <Text color={TEMA.texto} mono size="footnote">{cru(textoPrompt) || '(arquivo vazio)'}</Text>
            </Box>
          ),
        ]),
      ])
    }

    const abertas = await read($, sessoes)
    const lidos = await read($, vistos)
    const avisa = await read($, avisar)
    const parado = await read($, pausado)
    const procura = await read($, busca)
    const escolhaPeriodo = await read($, periodo)
    // Pesquisa ou outra data: procura em tudo, fechados inclusive.
    const padrao = escolhaPeriodo === 'recentes' && procura.trim() === ''
    const vale = noPeriodo(!padrao && escolhaPeriodo === 'recentes' ? 'todas' : escolhaPeriodo, agora)
    const bate = combina(procura)
    const filtra = mostra && (await read($, soAbertos))
    // Os contadores valem para o período na tela, com ou sem o filtro.
    const doPeriodo = todos.map(p => ({ ...p, itens: p.itens.filter(i => vale(i.quando) && bate(i.titulo)) }))
    const projetos = padrao && filtra ? pendentes(doPeriodo, agora) : doPeriodo
    const total = (lista: Projeto[]) => lista.reduce((n, p) => n + p.itens.length, 0)
    // Sem pesquisa nem outra data, a lista mostra só as mais novas; os contadores valem para todas.
    const aMostra = (itens: Item[]) => (padrao ? itens.slice(0, NA_LISTA) : itens)
    const naVista = projetos.map(p => ({ ...p, itens: aMostra(p.itens) }))
    const novos = contarNovos(naVista, lidos)
    const verificado = Math.max(0, ...todos.map(p => p.verificadoEm))
    const mudarLeitura = async (novo: boolean) => {
      await ligarLeitura($, novo)
      await rodada($)
    }
    const quando = (ms: number) => {
      const hora = data(ms, { timeStyle: 'short' })
      if (diaDe(ms) === diaDe(agora)) return hora
      return diaDe(ms) === diaDe(agora - DIA) ? `ontem ${hora}` : `${data(ms, { day: '2-digit', month: '2-digit' })} ${hora}`
    }

    // ---- Prompts ----
    const mostraVs = await read($, mostrarVscode)
    const verControles = await read($, controles)
    const versaoMod = await read($, versao)
    const leAqui = await read($, leitorAuto)
    const terminadas = await read($, concluidas)
    const trabalhando = abertas?.filter(s => s.situacao === 'trabalhando') ?? []
    const executor = trabalhando.find(s => s.programa === 'VS Code') ?? trabalhando[0]
    const pede = await read($, pedirPermissao)
    const avisaCards = await read($, avisosCards)
    const falaAlto = await read($, voz)
    const comoFala = await read($, audio)
    const usaGravada = await read($, vozGravada)
    const salvaNoGit = await read($, commitAuto)
    const repeteVoz = await read($, repetir)
    const modo = await read($, automatico)
    const cadeado = await read($, travaAtual)
    const conta = await read($, contagem)
    const confirma = await read($, confirmando)
    const depois = await read($, adiados)
    const falhaEnvio = await read($, semEnvio)
    const nivel = await read($, brilho)
    const avisoAuto = await read($, ligando)
    const chaveDe = (p: Prompt) => `${p.nome}|${p.sha}|${p.estado}`
    const fila = pede ? gerados.filter(p => esperaDecisao(p) && !depois.includes(chaveDe(p))) : []
    const comFila = await read($, filaPrompts)
    const lote = await read($, loteAtual)
    const aConfirmar = await read($, confirmaFila)
    const confirmaAntes = await read($, confirmarAntes)
    // "Processar sem confirmação" valendo neste chat: os prompts novos saem sozinhos, mesmo com a confirmação ligada.
    const semConfirmar = modo?.aqui && !modo.pausado ? modo.semConfirmacao ?? 0 : 0
    const desligaConfirma = await read($, desligandoConfirma)
    const um = await read($, umAUm)
    const questao = await read($, pergunta)
    const avisoDaFila = await read($, avisoFila)
    const pendentesAptos = fila.filter(cabeNaFila)
    const aptos = comFila && !confirmaAntes ? pendentesAptos : []
    const programa = e.surface === 'vscode' ? 'VS Code' : e.surface === 'desktop' ? 'Claude Desktop' : 'este chat'
    // Só a sessão em uso neste programa; as outras seguem nos avisos e no quadro das fases.
    const esta = await $.session.id()
    const minhas = abertas && (abertas.some(s => s.id === esta) ? abertas.filter(s => s.id === esta) : abertas.filter(s => s.programa === programa).sort((a, b) => b.desde - a.desde).slice(0, 1))
    const deFora = comFila && !confirmaAntes ? fila.filter(p => !cabeNaFila(p)) : []
    // Durante a contagem, o card é o do prompt que está para executar.
    const daVez = fila.find(p => p.nome === conta?.nome && p.sha === conta.sha) ?? fila[0]
    const encerrados = gerados.filter(p => p.estado === 'executado' || p.estado === 'descartado')
    // Trocar o arquivo de uma versão já executada não executa nada: a lista mostra por quê.
    const trocado = (p: Prompt) => p.estado === 'executado' && p.bloqueio?.regra === 'trocada' && agora - p.mtimeMs < DIA
    const naLista = gerados.filter(p => (padrao ? !encerrados.includes(p) || trocado(p) : vale(p.mtimeMs) && bate(p.titulo)))
    const vezes = comAdendosAntigos(historico, todos.find(p => p.pasta === pasta)?.itens ?? [])
    const execucoes = padrao ? vezes.slice(-NA_LISTA) : vezes.filter(v => vale(Date.parse(v.hora)) && bate(v.versao))
    const antigos = total(todos) - total(naVista) + encerrados.filter(p => !padrao || !trocado(p)).length
    const achados = total(projetos) + naLista.length
    const dias = [...new Set([...todos.flatMap(p => p.itens.map(i => i.quando)), ...gerados.map(p => p.mtimeMs)].sort((x, y) => y - x).map(diaDe))]
    const nomePeriodo = PERIODOS.find(p => p.value === escolhaPeriodo)?.label ?? escolhaPeriodo
    // Tudo numa linha: a caixa de largura fixa encolhe o campo, que filtra enquanto se digita (sem botão).
    const classica = (await read($, skin)) === 'classica'
    const filtros = (
      <Box gap={1} flexWrap={e.surface === 'terminal' ? 'wrap' : 'nowrap'} alignItems="center">
        {'Input' in tabela && (
          <Box width={16} flexShrink={1} minWidth={0} borderStyle="round" borderColor={TEMA.suave} padding={0} backgroundColor="inverseText">
            <tabela.Input key="busca" value={procura} placeholder="Versão"
              onInput={v => { update($, busca, () => v.slice(0, 60)) }} onSubmit={v => { update($, busca, () => v.slice(0, 60)) }} />
          </Box>
        )}
        {'Select' in tabela && (
          <Box flexShrink={0} borderStyle="round" borderColor={TEMA.suave} padding={0} backgroundColor="inverseText">
            <tabela.Select key="periodo" value={escolhaPeriodo} onSelect={v => { update($, periodo, () => v) }}
              options={[...PERIODOS.map(({ value, label }) => ({ value, label })), ...[...new Set([...dias.slice(0, 40), ...(PERIODOS.some(p => p.value === escolhaPeriodo) ? [] : [escolhaPeriodo])])].map(d => ({ value: d, label: d }))]} />
          </Box>
        )}
        {padrao ? classica && antigos > 0 && <Button key="anteriores" onPress={() => update($, periodo, () => 'todas')}>{`Ver todos (+${antigos})`}</Button> : (
          <Button key="anteriores" label={soRotulo ? undefined : 'Limpar filtros'} onPress={async () => { await update($, busca, () => ''); await update($, periodo, () => 'recentes') }}>Limpar</Button>
        )}
      </Box>
    )
    const selo = (p: Prompt) => {
      const [fundo, texto] = SELO_PROMPT[p.estado]
      return etiqueta(fundo, compacta ? texto.split(' · ')[0]!.replace('executando automaticamente', 'automático') : texto)
    }
    const existe = (p: Prompt) => (
      <Text size="caption" color={p.existe ? VERDE.texto : VERMELHO.texto}>{p.existe ? 'arquivo existe ✓' : 'sumiu ✗'}</Text>
    )
    const idade = (p: Prompt) => {
      const min = Math.max(0, Math.floor((agora - p.mtimeMs) / 60_000))
      return min < 60 ? `há ${min} min` : min < 1440 ? `há ${Math.floor(min / 60)} h` : `há ${Math.floor(min / 1440)} d`
    }
    const dados = (p: Prompt) =>
      p.existe
        ? [quando(p.mtimeMs), idade(p), `${(p.tamanho / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`, p.sha && `${compacta ? '#' : 'hash '}${p.sha.slice(0, 8)}`].filter(Boolean).join(' · ')
        : `arquivo apagado · hash ${p.registro?.hash || 'não registrado'}`
    const motivoAuto = daVez && (!confirmaAntes || semConfirmar) && modo?.aqui && !modo.pausado && !conta && !lote ? trava(daVez, gerados, agora, undefined, semConfirmar) : ''
    const alerta = daVez && ['alterado', 'inválido', 'sumiu'].includes(daVez.estado)
    const bordaCard = alerta ? VERMELHO.borda : [TEMA.linha, AZUL.faixa, AZUL.borda][nivel] ?? AZUL.borda

    const bloqueado = (p: Prompt) => (p.bloqueio ? textoDoBloqueio(p.bloqueio, cru) : '')
    const semVersao = (p: Prompt) => !!p.bloqueio && p.bloqueio.regra !== 'copia'
    const porque = (p: Prompt) => (p.bloqueio?.regra === 'copia' && bloqueado(p)) || (p.estado === 'gerado' ? 'em gravação' : p.estado)
    const avisosDoCard = daVez && [
      daVez.motivo !== '' && <Text color={VERMELHO.texto} size="footnote">{`Não pode executar: ${daVez.motivo}.`}</Text>,
      semVersao(daVez) && <Text color={VERMELHO.texto} size="footnote">{`Não pode executar: ${bloqueado(daVez)}.`}</Text>,
      daVez.bloqueio?.regra === 'copia' && <Text color={AMARELO} size="footnote">{`${bloqueado(daVez)}: só executa com o seu clique.`}</Text>,
      daVez.estado === 'alterado' && !daVez.bloqueio && <Text color={VERMELHO.texto} size="footnote">O arquivo mudou depois de aprovado. Precisa de nova aprovação.</Text>,
      daVez.estado === 'antigo' && <Text color={AMARELO} size="footnote">Mais de 24 h sem decisão.</Text>,
      motivoAuto !== '' && <Text color={TEMA.suave} size="caption">{`O automático não vai executar: ${motivoAuto}.`}</Text>,
    ]
    const abrirRevezamento = async () => {
      await update($, gruposFechados, () => FECHADOS_AO_ABRIR.filter(g => g !== 'Modo Revezamento'))
      await update($, controles, () => true)
    }
    const trocar = () => <Button key="trocar-revezamento" label={soRotulo ? undefined : 'Trocar quem faz cada etapa'} onPress={abrirRevezamento}>Trocar</Button>
    const quemExecuta = () => [reveza.ligado && <Text color={AMARELO} size="footnote" weight="semibold">{`Quem executa: ${reveza.executar}`}</Text>, trocar()]
    // Montados só quando aparecem: um botão que pisca pede novo desenho.
    const botoesDoCard = () => daVez && [
      foraExecutar !== '' ? quemExecuta() : podeExecutar(daVez) && <Button key="executar" chama variant="primary" onPress={() => update($, confirmando, () => chaveDe(daVez))}>Executar</Button>,
      <Button key="depois" onPress={() => update($, adiados, a => [...a, chaveDe(daVez)])}>Depois</Button>,
      podeDescartar(daVez, lerParadas(daVez)) && <Button key="descartar" tom="perigo" onPress={() => update($, confirmando, () => `descartar|${chaveDe(daVez)}`)}>Descartar</Button>,
    ]
    const lerParadas = (p: Prompt) => parouNoMeio(p, agora, abertas ?? [], !!abertas?.some(s => s.id === esta), cadeado)
    // Descartar sempre pergunta antes.
    const descartando = (p: Prompt) => confirma === `descartar|${chaveDe(p)}`
    const perguntaDeDescarte = (p: Prompt) => [
      <Text color={TEMA.suave} size="caption">O arquivo não é apagado; só sai da espera.</Text>,
      fileira([
        <Text color={TEMA.texto} weight="semibold" size="footnote">{`Descartar: ${p.titulo}?`}</Text>,
        juntos([
          <Button key="confirmar-descarte" tom="perigo" onPress={() => descartar($, pasta, p)}>Descartar</Button>,
          <Button key="desistir-descarte" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
        ]),
      ]),
    ]
    const botoesDeConfirmar = () => daVez && (confirmaAntes ? [
      <Button key="confirmar" chama variant="primary" onPress={() => executarUnico($, pasta, daVez)}>Confirmar</Button>,
      <Button key="nao-confirmar" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
    ] : [
      <Button key="confirmar" chama variant="primary" onPress={() => tentar($, () => executar($, pasta, daVez, 'manual'))}>Só esta</Button>,
      cabeNaFila(daVez) && <Button key="executar-todas" onPress={() => { executarTodas($, pasta, pendentesAptos.slice(0, LIMITE_LOTE)).catch(e => mostrarAviso($, motivo(e))) }}>Todas, sem perguntar</Button>,
      <Button key="nao-confirmar" onPress={() => update($, confirmando, () => '')}>Voltar</Button>,
    ])
    // Com a trava desligada, outro chat ainda pode enviar o mesmo prompt: Cancelar e Pausar valem só aqui.
    const soAqui = !cadeado.ligada && 'Cancelar e Pausar valem só neste chat: com a trava desligada, outro ainda pode enviar.'
    const cancelar = daVez && <Button key="cancelar-contagem" variant="primary" onPress={() => cancelarContagem($, pasta, daVez)}>Cancelar</Button>
    // Quebra só se faltar largura, sem linha vazia no meio.
    const fileira = (conteudo: RenderChildren) => (
      <Box columnGap={1} rowGap={0} flexWrap="wrap" justifyContent="space-between" alignItems="center">{conteudo}</Box>
    )
    const juntos = (conteudo: RenderChildren) => (
      <Box gap={1} flexWrap="nowrap" flexShrink={0} alignItems="center">{conteudo}</Box>
    )

    const card = () => daVez && (compacta ? cartao(bordaCard, [
      fileira([
        juntos([<Text color={TEMA.texto} weight="semibold">{daVez.titulo}</Text>, selo(daVez), existe(daVez)]),
        fila.length > 1 && <Text color={TEMA.suave} tabular size="caption">{`${fila.indexOf(daVez) + 1} de ${fila.length}`}</Text>,
      ]),
      <Text color={TEMA.suave} tabular size="caption" wrap="truncate-end">{[dados(daVez), cru(daVez.projeto)].filter(Boolean).join(' · ')}</Text>,
      avisosDoCard,
      conta?.nome === daVez.nome
        ? fileira([<Text color={VIOLETA.texto} weight="semibold" tabular size="footnote">{`Executando em ${conta.falta} s`}</Text>, cancelar, soAqui && <Text color={TEMA.suave} size="caption">{soAqui}</Text>])
        : confirma === chaveDe(daVez) && podeExecutar(daVez) && foraExecutar === ''
          ? [
            fileira([<Text color={TEMA.texto} weight="semibold" size="footnote">{confirmaAntes ? `Executar ${daVez.titulo} agora? · ${programa}` : `Executar em: ${programa}`}</Text>, juntos(botoesDeConfirmar())]),
            !confirmaAntes && cabeNaFila(daVez) && <Text color={TEMA.suave} size="caption">{`Só esta: ${daVez.titulo}. Todas: ${pendentesAptos.slice(0, LIMITE_LOTE).map(p => p.titulo).join(', ')} e as próximas, sem perguntar, até você pausar.`}</Text>,
          ]
          : descartando(daVez) ? perguntaDeDescarte(daVez) : fileira([ciclo({ atual: 0 }), juntos(botoesDoCard())]),
    ], nivel < 2 ? TEMA.cartao : alerta ? '#2A1220' : '#0F2347') : (
      <Box flexDirection="column" backgroundColor={nivel < 2 ? TEMA.fundo : alerta ? '#2A1220' : '#0F2347'} padding={1}>
        {cartao(bordaCard, [
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Box gap={1} flexWrap="nowrap" alignItems="center">
              <Text color={TEMA.texto} weight="semibold">{daVez.titulo}</Text>
              {selo(daVez)}
            </Box>
            {fila.length > 1 && <Text color={TEMA.suave} tabular size="caption">{`${fila.indexOf(daVez) + 1} de ${fila.length}`}</Text>}
          </Box>,
          daVez.projeto !== '' && <Text color={TEMA.texto} size="footnote" wrap="truncate-end">{cru(daVez.projeto)}</Text>,
          <Box gap={1} flexWrap="wrap" alignItems="center">
            <Text color={TEMA.suave} tabular size="caption">{dados(daVez)}</Text>
            {existe(daVez)}
          </Box>,
          ciclo({ atual: 0 }),
          avisosDoCard,
          conta?.nome === daVez.nome ? (
            <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center" marginTop={1}>
              <Text color={VIOLETA.texto} weight="semibold" tabular>{`Executando em ${conta.falta} s`}</Text>
              {cancelar}
              {soAqui && <Text color={TEMA.suave} size="caption">{soAqui}</Text>}
            </Box>
          ) : confirma === chaveDe(daVez) && podeExecutar(daVez) && foraExecutar === '' ? (
            <Box flexDirection="column" marginTop={1}>
              <Text color={TEMA.texto} weight="semibold" size="footnote">{`Confirmar execução da ${daVez.titulo}?`}</Text>
              <Text color={TEMA.suave} size="caption">{confirmaAntes ? `O pedido vai para este chat (${programa}).` : `O pedido vai para este chat (${programa}). "Todas" envia as pendentes e as próximas sem perguntar, até você pausar.`}</Text>
              <Box gap={1} flexWrap="wrap">
                {botoesDeConfirmar()}
              </Box>
            </Box>
          ) : descartando(daVez) ? perguntaDeDescarte(daVez) : (
            <Box gap={1} flexWrap="wrap" marginTop={1}>
              {botoesDoCard()}
            </Box>
          ),
        ])}
      </Box>
    ))

    // Com a confirmação ligada, dois ou mais prompts viram um card só, que espera a escolha sem prazo.
    const noLote = pendentesAptos.slice(0, LIMITE_LOTE)
    const nomes = (lista: Prompt[]) => lista.map(p => p.titulo).join(', ')
    const cedo = noLote.filter(p => antigoParaFila(p, agora))
    const ficam = fila.filter(p => !cabeNaFila(p))
    const foraDoLote = [
      ...[...new Set(ficam.map(porque))].map(m => `${nomes(ficam.filter(p => porque(p) === m))} (${m === 'antigo' ? 'mais de 24 h' : m})`),
      ...(pendentesAptos.length > LIMITE_LOTE ? [`${pendentesAptos.length - LIMITE_LOTE} além do limite de ${LIMITE_LOTE}`] : []),
    ]
    const frase = (texto: string) => <Text color={TEMA.texto} weight="semibold" size="footnote">{texto}</Text>
    const miudo = (texto: string, cor = TEMA.suave) => <Text color={cor} size="caption">{texto}</Text>
    const doUm = um?.itens[um.pos]
    const cardUm = pede && um && doUm && cartao(bordaCard, [
      fileira([juntos([frase(`Um a um · ${um.pos + 1} de ${um.itens.length}`), miudo(programa)]), miudo('arquivo existe ✓', VERDE.texto)]),
      um.envio ? fileira([
        <Text color={AZUL.texto} size="footnote">{`${doUm.titulo} em execução${um.pos + 1 < um.itens.length ? '. A próxima aparece com o relatório.' : ''}`}</Text>,
        <Button key="um-parar" tom="perigo" onPress={() => update($, umAUm, () => null)}>Parar</Button>,
      ]) : fileira([
        frase(um.pos === 0 ? `Executar ${doUm.titulo} agora?` : `Próximo: ${doUm.titulo}`),
        juntos([
          <Button key="um-executar" chama variant="primary" onPress={() => executarUm($, pasta)}>Executar</Button>,
          <Button key="um-pular" onPress={() => pularUm($)}>Pular</Button>,
          <Button key="um-parar" tom="perigo" onPress={() => update($, umAUm, () => null)}>Parar</Button>,
        ]),
      ]),
      avisoDaFila !== '' && miudo(avisoDaFila, AMARELO),
    ], '#0F2347')
    const temLote = noLote.length > 1 && !semConfirmar && foraExecutar === ''
    const cardDoLote = () => cartao(bordaCard, [
      fileira([frase(`${noLote.length} prompts novos: ${nomes(noLote)}`), miudo('arquivo existe ✓', VERDE.texto)]),
      cedo.length > 0 && miudo(`Antigo, com mais de 10 min: ${nomes(cedo)}`, AMARELO),
      foraDoLote.length > 0 && miudo(`Ignorados: ${foraDoLote.join(', ')}`),
      questao?.acao === 'descartar' && miudo('O arquivo não é apagado; só sai da espera.'),
      questao ? fileira([
        frase(`${questao.acao === 'todos' ? 'Enviar em fila' : 'Descartar'}: ${nomes(questao.itens)}?${questao.acao === 'todos' ? ` · ${programa}` : ''}`),
        juntos([
          questao.acao === 'todos'
            ? <Button key="confirmar-todos" chama variant="primary" onPress={() => { executarTodos($, pasta, questao.itens).catch(e => mostrarAviso($, motivo(e))) }}>Confirmar</Button>
            : <Button key="confirmar-descartar" tom="perigo" onPress={() => descartarTodos($, pasta, questao.itens)}>Descartar</Button>,
          <Button key="cancelar-pergunta" onPress={() => update($, pergunta, () => null)}>Cancelar</Button>,
        ]),
      ]) : (
        <Box columnGap={1} rowGap={0} flexWrap="wrap" alignItems="center">
          <Button key="todos" chama variant="primary" onPress={() => update($, pergunta, () => ({ acao: 'todos' as const, itens: noLote }))}>Executar todos (fila)</Button>
          <Button key="um-a-um" onPress={async () => { const id = await agoraISO($); await update($, avisoFila, () => ''); await update($, umAUm, () => ({ id, itens: noLote, pos: 0, envio: '' as const })) }}>Um a um</Button>
          <Button key="depois-todos" onPress={() => update($, adiados, a => [...a, ...noLote.map(chaveDe)])}>Depois</Button>
          <Button key="descartar-todos" tom="perigo" onPress={() => update($, pergunta, () => ({ acao: 'descartar' as const, itens: noLote }))}>Descartar</Button>
        </Box>
      ),
      avisoDaFila !== '' && miudo(avisoDaFila, AMARELO),
    ], '#0F2347')
    const novosNaEspera = confirmaAntes && !semConfirmar && lote ? pendentesAptos.filter(p => !lote.itens.some(i => i.nome === p.nome)) : []
    // Enquanto um lote é enviado, os que chegam esperam o próximo card.
    const cardDaVez = !confirmaAntes ? card() : lote ? null : cardUm || (temLote ? cardDoLote() : card())

    const noDisco = filaNoDisco(gerados, agora)
    const andamento = lote ? { id: lote.id, itens: lote.itens, total: lote.itens.length } : noDisco
    const estadosDaFila = (andamento?.itens ?? []).map(i => {
      const p = gerados.find(g => g.nome === i.nome) ?? i
      return { titulo: p.titulo, estado: (loteDe(p) ?? '') !== andamento!.id ? 'na fila' : p.estado === 'executado' ? 'executado' : emExecucao(p) ? 'enviado' : p.estado }
    })
    // A sessão executa em ordem: o primeiro enviado sem relatório é o que está em execução.
    const emCurso = estadosDaFila.findIndex(i => i.estado === 'enviado')
    if (emCurso >= 0) estadosDaFila[emCurso]!.estado = 'executando'
    const feitos = estadosDaFila.filter(i => i.estado === 'executado').length
    const emCursoAgora = emCurso >= 0 ? gerados.find(p => p.titulo === estadosDaFila[emCurso]!.titulo) : undefined
    const comum = emCursoAgora ? tempoComum(gerados) : 0
    const curso = emCursoAgora && andamentoDe(emCursoAgora, gerados, agora, comum)
    if (curso?.fase === 'finalizando') estadosDaFila[emCurso]!.estado = 'finalizando'
    const tempo = (ms: number) => (ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))} s` : `${Math.round(ms / 60_000)} min`)
    const termo: Termometro | null = andamento && {
      total: Math.min(1, (feitos + (curso?.parte ?? 0)) / andamento.total), feitos, quantos: andamento.total,
      atual: feitos === andamento.total ? null : {
        titulo: (estadosDaFila[emCurso] ?? estadosDaFila.find(i => i.estado !== 'executado'))?.titulo ?? 'próximo', parte: curso?.parte ?? 0, fase: curso?.fase ?? 'na fila',
        tempo: !curso ? '' : `há ${tempo(curso.passou)}${!comum ? '' : curso.passou > 3 * comum ? ' · além do comum' : ` · comum ${tempo(comum)}`}`,
      },
    }
    const contaMotivos = [...new Set(deFora.map(porque))].map(m => `${deFora.filter(p => porque(p) === m).length} ${m}`)
    if (aptos.length > LIMITE_LOTE) contaMotivos.push(`${aptos.length - LIMITE_LOTE} além do limite de ${LIMITE_LOTE}`)
    const ignorados = deFora.length + Math.max(0, aptos.length - LIMITE_LOTE)
    const cartaoDaFila = pede && (andamento || (avisoDaFila !== '' && (confirmaAntes ? !cardUm && !temLote : comFila)) || (comFila && foraExecutar === '' && aptos.length > 0)) && cartao(modo ? VIOLETA.borda : AZUL.borda, [
      lote && lote.falta > 0 ? fileira([
        <Text color={VIOLETA.texto} weight="semibold" tabular size="footnote">{`Enfileirando ${lote.itens.length} ${lote.itens.length === 1 ? 'prompt' : 'prompts'} em ${lote.falta} s`}</Text>,
        <Button key="cancelar-fila" variant="primary" onPress={() => cancelarFila($, pasta)}>Cancelar</Button>,
        soAqui && miudo(soAqui),
      ]) : andamento && [
        fileira([
          <Text color={AZUL.texto} weight="semibold" tabular size="footnote">{!termo!.atual ? (andamento.id ? 'Fila concluída ✓' : 'Execução concluída ✓') : `${andamento.id ? 'Fila' : 'Execução'} ${Math.max(emCurso, 0) + 1} de ${andamento.total} · ${termo!.atual.titulo}`}</Text>,
          lote && <Button key="cancelar-fila" tom="perigo" onPress={() => cancelarFila($, pasta)}>Cancelar fila</Button>,
        ]),
        Desenho ? <Desenho {...termometro(termo!, anima)} /> : <Text color={AZUL.texto} size="caption">{lerTermometro(termo!)}</Text>,
        <Box columnGap={1} rowGap={0} flexWrap="wrap">
          {estadosDaFila.map(i => <Text size="caption" color={i.estado === 'executado' || i.estado === 'finalizando' ? VERDE.texto : i.estado === 'executando' ? AZUL.texto : TEMA.suave}>{`${i.titulo} ${i.estado}`}</Text>)}
        </Box>,
      ],
      novosNaEspera.length > 0 && miudo(`Aguardando sua escolha depois desta fila: ${nomes(novosNaEspera)}`),
      !lote && !modo && foraExecutar === '' && (aConfirmar.length > 0 ? fileira([
        <Text color={TEMA.texto} weight="semibold" size="footnote">{`Enviar em fila: ${aConfirmar.map(p => p.titulo).join(', ')}?`}</Text>,
        juntos([
          <Button key="confirmar-fila" chama variant="primary" onPress={async () => { await update($, confirmaFila, () => []); enfileirar($, pasta, aConfirmar, false).catch(() => undefined) }}>Confirmar</Button>,
          <Button key="desistir-fila" onPress={() => update($, confirmaFila, () => [])}>Cancelar</Button>,
        ]),
      ]) : aptos.length > 0 && fileira([
        <Text color={TEMA.suave} size="caption">Na ordem das versões</Text>,
        <Button key="enfileirar" chama variant="primary" onPress={() => update($, confirmaFila, () => aptos.slice(0, LIMITE_LOTE))}>{`Enfileirar todos (${Math.min(aptos.length, LIMITE_LOTE)})`}</Button>,
      ])),
      ignorados > 0 && <Text color={TEMA.suave} size="caption">{`Fora da fila: ${ignorados} (${contaMotivos.join(', ')})`}</Text>,
      avisoDaFila !== '' && !(confirmaAntes && !lote && (cardUm || temLote)) && <Text color={AMARELO} size="caption">{avisoDaFila}</Text>,
    ])

    // Aqui, "lendo" também vale para o pedido já entregue a um chat do Claude que ainda não deixou o sinal no disco.
    const pedidoVivo = abertos.find(leitorTrabalha)
    const lendoAgora = sendoLido && agora - lendo!.mtimeMs <= LEITURA_ANTIGA ? lendo : pedidoVivo ? { versao: versaoDe(pedidoVivo.nome), inicio: pedidaDe(pedidoVivo)!.hora, por: quemEstaLendo(pedidoVivo) } : null
    const fases = fasesDe(gerados, mostra ? todos.filter(p => p.pasta === pasta).flatMap(p => p.itens) : [], lendoAgora, nomeDoLeitor, agora, await read($, pedidosAbrir), reveza.ligado ? reveza.executar : undefined)
    const quadros = fases.map(f => {
      const passou = `${f.tom === 'execucao' || f.passos[2]!.estado === 'agora' ? '' : 'há '}${tempo(Math.max(0, agora - f.desde))}`
      return Desenho ? <Desenho {...quadroDeFases(f, passou, anima)} /> : <Text color={f.tom === 'execucao' ? AZUL.texto : f.tom === 'leitura' ? LARANJA.texto : f.tom === 'fechado' ? VERDE.texto : VERMELHO.texto} weight="semibold">{`${lerFases(f)} · ${passou}`}</Text>
    })

    const sensor = () => {
      if (e.surface !== 'desktop') return null
      const { Client } = $.ui.resolve(e)
      return <Client key="sensor" module="./sensor.tsx" props={null} width={1} height={1} />
    }
    // "esperando você" e "desconhecida" continuam escritas; o terminal também só escreve.
    const iconeDaSessao = (s: Sessao) =>
      s.situacao === 'trabalhando' ? icone(ENGRENAGEM, true, compacta ? 18 : 22, 'trabalhando') : s.situacao === 'parada' ? icone(PAUSA, true, compacta ? 18 : 22, 'parada') : null
    const execucaoDaSessao = (s: Sessao) => {
      if (!mostraVs || s.programa !== 'VS Code') return null
      if (s.situacao === 'trabalhando') return (
        <Box gap={1} flexWrap="nowrap" alignItems="center">
          {icone(CUBO, true, compacta ? 18 : 32, 'Cubo girando')}
          <Text color={AZUL.texto} size={compacta ? 'caption' : 'footnote'} weight="semibold">{`${compacta ? '' : 'VS Code '}processando… · ${decorrido(s.desde)}`}</Text>
        </Box>
      )
      const fim = terminadas[s.id]
      return s.situacao === 'parada' && fim !== undefined && agora - fim < BREVE && (
        <Text color={VERDE.texto} size="footnote" weight="semibold">{compacta ? 'concluído ✓' : 'VS Code: concluído ✓'}</Text>
      )
    }
    const execucaoDoPrompt = (p: Prompt) => {
      const enviado = p.estado === 'executando' || p.estado === 'executando automaticamente'
      if (!mostraVs || !enviado) return null
      const inicio = Date.parse(p.registro?.hora ?? '')
      return (
        <Box gap={1} flexWrap="nowrap" alignItems="center">
          {icone(CUBO, !!executor, compacta ? 18 : 44, 'Cubo de processamento')}
          <Text color={AZUL.texto} size={compacta ? 'caption' : 'footnote'} weight="semibold">
            {`${executor ? `${executor.programa}${compacta ? '' : ' processando…'}` : compacta ? 'sem relatório' : 'aguardando relatório'}${Number.isNaN(inicio) ? '' : ` · ${decorrido(inicio)}`}`}
          </Text>
        </Box>
      )
    }

    // Com a versão em execução, nenhum dos dois: o comando só serve quando o envio falhou, e o descarte, quando ela parou no meio.
    const acoesDaLista = (p: Prompt) => p.estado !== 'alterado' && !p.deOutro && p.existe && (envioFalhou(p) || podeDescartar(p, lerParadas(p))) && (descartando(p) ? <Box flexDirection="column">{perguntaDeDescarte(p)}</Box> :
      <Box gap={1} flexWrap="wrap">
        {envioFalhou(p) && <Button key={`copiar-comando|${p.nome}`} label={soRotulo ? undefined : `Copiar comando da ${p.titulo}`} onPress={a => copiarComando($, pasta, p, a.surface)}>{compacta && soRotulo ? 'Copiar' : 'Copiar comando'}</Button>}
        {emExecucao(p) && podeDescartar(p, lerParadas(p)) && <Button key={`encerrar|${p.nome}`} tom="perigo" label={soRotulo ? undefined : `Descartar a ${p.titulo}`} onPress={() => update($, confirmando, () => `descartar|${chaveDe(p)}`)}>Descartar</Button>}
      </Box>
    )

    const acaoDeRecomecar = (p: Prompt) => pede && foraExecutar === '' && p.bloqueio?.regra === 'parou' && !p.deOutro && podeRecomecar(p, lerParadas(p)) && (confirma === `recomecar|${p.nome}` ? [
      miudo('Confira antes se a conversa anterior está mesmo parada: ela pode voltar a trabalhar sozinha.', AMARELO),
      fileira([
        frase(`Recomeçar a ${p.titulo} neste chat?`),
        juntos([
          <Button key="confirmar-recomeco" chama variant="primary" onPress={() => recomecar($, pasta, p)}>Recomeçar</Button>,
          <Button key="desistir-recomeco" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
        ]),
      ]),
    ] : fileira([miudo('Parou no meio, sem a linha no INDEX.md.', AMARELO), <Button key={`recomecar|${p.nome}`} label={soRotulo ? undefined : `Recomeçar a ${p.titulo}`} onPress={() => update($, confirmando, () => `recomecar|${p.nome}`)}>Recomeçar</Button>]))

    // O que foi para "Depois" volta por aqui, sem esperar o próximo aviso.
    const decidirAgora = (p: Prompt) => pede && esperaDecisao(p) && depois.includes(chaveDe(p)) && (
      <Box flexWrap="nowrap">
        <Button key={`decidir|${p.nome}`} label={soRotulo ? undefined : `Decidir agora a ${p.titulo}`} onPress={() => update($, adiados, a => a.filter(x => x !== chaveDe(p)))}>Decidir agora</Button>
      </Box>
    )

    const autoIndisponivel = falhaEnvio !== ''
    // Só o que está fora do normal ganha frase no topo.
    const foraDoNormal: [string, string] | null =
      autoIndisponivel ? ['indisponível', `O mod não consegue entregar o prompt à sessão (${falhaEnvio}). Uma execução manual que der certo libera de novo.`]
      : !modo && !pede ? ['permissão desligada', 'Os prompts aparecem na lista, sem card e sem botão de executar.']
      : null
    const linha = (nome: string, direita: RenderChildren, ajuda?: RenderChildren, junto = false, letra = TEMA.texto) => (
      <Box gap={1} flexWrap="nowrap" justifyContent={junto ? 'flex-start' : 'space-between'} alignItems="center">
        <Box gap={0.5} flexWrap="nowrap" flexShrink={1} minWidth={0} alignItems="center"><Text color={letra} size="footnote">{nome}</Text>{ajuda}</Box>
        <Box gap={1} flexWrap="nowrap" flexShrink={0} alignItems="center">{direita}</Box>
      </Box>
    )
    type Controle = { key: string; nome: string; ligado: boolean; estado: string; acao: string; aoApertar: () => unknown; padrao?: boolean; escolhas?: RenderChildren; junto?: boolean; apagada?: boolean; espera?: boolean }
    const controle = (c: Controle) => {
      const letra = c.apagada ? TEMA.suave : TEMA.texto
      const direita = c.escolhas ?? [
      c.padrao === false && <Button key={`restaurar-${c.key}`} label={soRotulo ? undefined : `Restaurar o padrão: ${c.nome}`} onPress={c.aoApertar}>Padrão</Button>,
      (!c.junto || c.espera) && !OBVIO.test(c.estado) && <Text color={AMARELO} size="caption" weight="semibold">{c.estado}</Text>,
      Svg ? (
        <tabela.Button key={c.key} plain label={`${c.acao}: ${c.nome}`} onPress={c.aoApertar as () => void}>
          <Svg source={c.espera ? CHAVE.espera : c.ligado ? CHAVE.ligada : CHAVE.desligada} alt={c.estado} width={36} height={20} />
        </tabela.Button>
      ) : <Button key={c.key} label={soRotulo ? undefined : `${c.acao}: ${c.nome}`} onPress={c.aoApertar as () => void}>{INTERRUPTOR[c.espera ? 'espera' : c.ligado ? 'ligado' : 'desligado']}</Button>,
      ]
      const explica = verControles && EXPLICA[c.key]
      if (!explica) return linha(c.nome, direita, undefined, c.junto, letra)
      // O VS Code e o celular não percebem o mouse: lá, o "ⓘ" abre a explicação embaixo do nome.
      const abrirExplica = () => update($, explicando, k => (k === c.key ? '' : c.key))
      if (soRotulo) return (
        <Box flexDirection="column">
          {/* No VS Code, botão dentro de caixa com fundo ganha o azul do programa; link de texto não. O endereço não existe e nunca é aberto. */}
          {linha(c.nome, direita, e.surface === 'vscode'
            ? <Box flexShrink={0}><tabela.Markdown key={`explica-${c.key}`} text={`[ⓘ](${LINK_EXPLICA})`} onLinkPress={abrirExplica} /></Box>
            : <Button key={`explica-${c.key}`} onPress={abrirExplica}>ⓘ</Button>, false, letra)}
          {aExplicar === c.key && <Text color={TEMA.suave} size="caption">{explica}</Text>}
        </Box>
      )
      return <Box key={`linha-${c.key}`} flexDirection="column" hover={{ scope: `explica-${c.key}` }}>{linha(c.nome, direita, undefined, false, letra)}</Box>
    }
    const aExplicar = await read($, explicando)
    const fechados = await read($, gruposFechados)
    // No compacto do Claude Desktop, o mesmo respiro do OpenCode.
    const folga = compacta && !soRotulo
    // Um cartão por assunto: cabeçalho de cor suave com ícone, nome e a setinha de recolher.
    const grupo = (nome: Bloco, { fundo, borda, texto }: (typeof BLOCOS)[Bloco], conteudo: RenderChildren) => {
      const fechado = fechados.includes(nome)
      const alternar = () => update($, gruposFechados, g => (g.includes(nome) ? g.filter(x => x !== nome) : [...g, nome]))
      // No VS Code a setinha é um link, que não anima: ela mesma alterna entre cheia e vazia. Nada pode ficar por cima dela, nem transparente: pegaria o clique.
      const alterna = e.surface === 'vscode' && fechado && animaLigada
      if (alterna) piscar($)
      // O \ufe0e pede o sinal de um traço, não o emoji.
      const seta = !fechado ? '▼\ufe0e' : alterna && apagou ? '▷\ufe0e' : '▶\ufe0e'
      const acao = `${fechado ? 'Abrir' : 'Recolher'} ${nome}`
      const nomeDele = <Text color={texto} size="footnote" weight="semibold">{nome}</Text>
      return (
        <Box flexDirection="column" gap={folga ? 0.5 : compacta ? 'xs' : 1} borderStyle="round" borderColor={borda} backgroundColor={TEMA.cartao} paddingX={folga ? 0.75 : compacta ? 0.5 : 1} paddingY={compacta ? 0.5 : 1}>
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center" borderStyle="round" borderColor={fundo} backgroundColor={fundo} paddingX={0.75} paddingY={RENTE}>
            <Box gap={0.75} flexWrap="nowrap" flexShrink={0} alignItems="center">
              {Desenho && <Desenho source={iconeDoBloco(nome, texto)} alt="" width={16} height={16} />}
              {!soRotulo
                ? <Button key={`nome-grupo|${nome}`} plain label={acao} onPress={alternar}>{nomeDele}</Button>
                : nomeDele}
            </Box>
            {/* Link de texto no VS Code: botão dentro de caixa com fundo fica azul lá. Na própria caixa, porque solto ele pede a largura toda. */}
            <Box flexShrink={0} flexWrap="nowrap" alignItems="center">
              {e.surface === 'vscode'
                ? <Box flexShrink={0} paddingX={0.5}><tabela.Markdown key={`grupo|${nome}`} text={`[${seta}](${LINK_EXPLICA})`} onLinkPress={alternar} /></Box>
                : <Button key={`grupo|${nome}`} plain label={soRotulo ? undefined : acao} onPress={alternar}>{Desenho && !soRotulo
                  ? <Desenho source={setaDoBloco(texto, fechado, animaLigada)} alt={acao} width={20} height={20} />
                  : <Text color={texto}>{seta}</Text>}</Button>}
            </Box>
          </Box>
          {!fechado && <Box flexDirection="column" gap={folga ? 0.5 : compacta ? 0 : 'xs'} paddingX={folga ? 0.5 : RENTE} paddingY={folga ? RENTE : 0}>{conteudo}</Box>}
        </Box>
      )
    }
    const mostrarVideos = (sim: boolean) => () => update($, videosAbertos, () => sim)
    const vendoVideos = await read($, videosAbertos)
    const opcaoDeVideo = (key: string, icone: string, nome: string, cor: string, onPress: () => unknown) => soRotulo
      ? <Button key={key} onPress={onPress}>{`${icone} ${nome}`}</Button>
      : <Button key={key} plain label={nome} onPress={onPress}>
          <Box gap={1} flexWrap="nowrap" alignItems="center" borderStyle="round" borderColor={cor} backgroundColor={TEMA.fundo} paddingX={1} paddingY={0}>
            <Text>{icone}</Text>
            <Text color={cor} size="footnote" weight="semibold">{nome}</Text>
          </Box>
        </Button>
    const cartaoDosVideos = () => vendoVideos && cartao(AMARELO, [
      frase(PERGUNTA_DOS_VIDEOS),
      <Box flexDirection="column" gap={compacta ? RENTE : 'xs'}>
        {VIDEOS.map(([id, icone, nome, cor]) => opcaoDeVideo(`video-${id}`, icone, nome, cor, () => abrirVideo($, id)))}
      </Box>,
      miudo('Abre no reprodutor do Windows, no idioma do painel.'),
      <Button key="videos-sair" onPress={mostrarVideos(false)}>Sair</Button>,
    ])
    const passada = execucoes.length > HISTORICO_POR_VEZ ? Math.min(await read($, historicoEm), Math.floor((execucoes.length - 1) / HISTORICO_POR_VEZ) * HISTORICO_POR_VEZ) : 0
    const naTela = [...execucoes].reverse().slice(...(compacta ? [passada, passada + HISTORICO_POR_VEZ] : [0]))
    // O campo do adendo só ocupa espaço quando alguma linha na tela tem adendo ou parte.
    const comAdendo = naTela.some(vez => partida(vez.versao)[1])
    // Selos, versão e Pausar na mesma altura; a bolinha pisca só no que está valendo.
    const marca = topo(versaoMod)
    const escala = compacta ? 30 / marca.height : 1
    const medida = (d: { width: number; height: number }) => ({ width: Math.round(d.width * escala), height: Math.round(d.height * escala) })
    const nomeDoMod = Desenho
      ? <Box flexDirection="row" flexWrap="nowrap" flexShrink={0} alignItems="center">
          <Box flexShrink={0}><Desenho source={anima ? LOGO.animado : LOGO.parado} alt="" {...medida({ width: LOGO_LADO, height: LOGO_LADO })} /></Box>
          <Desenho {...marca} {...medida(marca)} />
        </Box>
      : <Text color={TEMA.texto} weight="semibold">{`${NOME}${versaoMod && ` · v${versaoMod}`}`}</Text>
    const pausadoAgora = !!modo?.pausado && !autoIndisponivel
    const acaoPausar = modo?.pausado ? 'Retomar' : 'Pausar'
    const desenhoPausado = seloRedondo(VERMELHO.faixa, 'PAUSADO')
    const desenhoControles = botaoIcone('Controles')
    const desenhoPausar = botaoIcone(acaoPausar)
    const aoPausar = () => mudarModo($, pasta, modo?.pausado ? 'retomar' : 'pausar')
    const botaoPausar = modo && !autoIndisponivel && (Svg
      ? <Button key="pausar-automatico" plain label={`${acaoPausar} automático`} onPress={aoPausar}><Svg {...desenhoPausar} {...medida(desenhoPausar)} /></Button>
      : <Button key="pausar-automatico" onPress={aoPausar}>{SINAL[acaoPausar]}</Button>
    )

    const abrirControles = async () => {
      await update($, gruposFechados, () => FECHADOS_AO_ABRIR)
      await update($, controles, () => true)
    }
    const botaoControles = Svg
      ? <Button key="controles" plain label="Abrir os controles" onPress={abrirControles}><Svg {...desenhoControles} {...medida(desenhoControles)} /></Button>
      : <Button key="controles" onPress={abrirControles}>{SINAL.Controles}</Button>
    const botaoVideos = Svg
      ? <Button key="videos" plain label="Abrir os vídeos de ajuda" onPress={mostrarVideos(!vendoVideos)}><Svg source={anima ? HOLOFOTE.animado : HOLOFOTE.parado} alt="Vídeos de ajuda" {...medida({ width: 38, height: 24 })} /></Button>
      : <Button key="videos" onPress={mostrarVideos(!vendoVideos)}>{SINAL.Vídeos}</Button>

    const trocando = await read($, escolhendoIdioma)
    const desenhoIdioma = botaoIcone('Idioma')
    const abrirIdioma = () => update($, escolhendoIdioma, v => !v)
    const botaoIdioma = Svg
      ? <Button key="idioma" plain label="Escolher o idioma" onPress={abrirIdioma}><Svg {...desenhoIdioma} {...medida(desenhoIdioma)} /></Button>
      : <Button key="idioma" onPress={abrirIdioma}>{SINAL.Idioma}</Button>
    // Cada idioma aparece com o próprio nome, para a pessoa achar o dela mesmo numa tela que não entende.
    const cartaoDoIdioma = trocando && cartao(AZUL.borda, [
      <Text color={AZUL.texto} size="footnote" weight="semibold">Idioma do painel</Text>,
      <Box columnGap={1} rowGap={compacta ? RENTE : 1} flexWrap="wrap" alignItems="center">
        {([['windows', `Igual ao Windows (${cru(IDIOMAS.find(([id]) => id === escolhaIdioma.windows)![1])})`], ...IDIOMAS.map(([id, nome]) => [id, cru(nome)] as const)] as const).map(([id, nome]) => {
          const vale = id === escolhaIdioma.escolha
          return <Button key={`idioma-${id}`} variant={vale ? 'primary' : undefined} label={soRotulo ? undefined : `${nome}${vale ? ' (escolhido)' : ''}`} onPress={() => mudarIdioma($, id)}>{`${soRotulo && vale ? '✓ ' : ''}${nome}`}</Button>
        })}
      </Box>,
      <Text color={TEMA.suave} size="caption">Prompts e relatórios ficam como foram escritos.</Text>,
    ])

    const trocandoSkin = await read($, escolhendoSkin)
    const skinAtual = await read($, skin)
    const desenhoSkins = botaoIcone('Skins')
    const abrirSkins = () => update($, escolhendoSkin, v => !v)
    const botaoSkins = Svg
      ? <Button key="skins" plain label="Escolher o desenho da tela" onPress={abrirSkins}><Svg {...desenhoSkins} {...medida(desenhoSkins)} /></Button>
      : <Button key="skins" onPress={abrirSkins}>{SINAL.Skins}</Button>
    const cartaoDasSkins = trocandoSkin && cartao(VIOLETA.borda, [
      <Text color={VIOLETA.texto} size="footnote" weight="semibold">Desenho da tela</Text>,
      <Box columnGap={1} rowGap={compacta ? 0.5 : 1} flexWrap="wrap" alignItems="stretch">
        {SKINS.map(([id, nome]) => {
          const vale = id === skinAtual
          if (soRotulo || !Desenho) return <Button key={`skin-${id}`} variant={vale ? 'primary' : undefined} onPress={() => mudarSkin($, id)}>{`${vale ? '✓ ' : ''}${nome}`}</Button>
          return <Button key={`skin-${id}`} plain label={`${nome}${vale ? ' (escolhido)' : ''}`} onPress={() => mudarSkin($, id)}>
            <Box flexDirection="column" gap={RENTE} alignItems="center" borderStyle="round" borderColor={vale ? VIOLETA.borda : TEMA.linha} backgroundColor={vale ? BLOCOS.Áudio.fundo : TEMA.fundo} paddingX={0.5} paddingY={RENTE}>
              <Desenho source={MINIATURA[id]} alt="" width={72} height={48} />
              <Text color={vale ? VIOLETA.texto : TEMA.texto} size="caption" weight={vale ? 'semibold' : 'regular'}>{`${vale ? '✓ ' : ''}${nome}`}</Text>
            </Box>
          </Button>
        })}
      </Box>,
      miudo(SKINS.find(([id]) => id === skinAtual)![2]),
    ])

    const acaoSom = falaAlto ? 'Som' : 'Mudo'
    const desenhoSom = botaoIcone(acaoSom)
    const botaoSom = Svg
      ? <Button key="som" plain label={falaAlto ? 'Desligar o som' : 'Ligar o som'} onPress={() => ligarVoz($, !falaAlto)}><Svg {...desenhoSom} {...medida(desenhoSom)} /></Button>
      : <Button key="som" onPress={() => ligarVoz($, !falaAlto)}>{SINAL[acaoSom]}</Button>
    const opcoesDoAudio = <Q extends keyof Audio>(qual: Q, nomes: [Audio[Q], string][]) => nomes.map(([id, nome]) => (
      <Button key={`${qual}-${id}`} variant={comoFala[qual] === id ? 'primary' : undefined} label={soRotulo ? undefined : `${nome}${comoFala[qual] === id ? ' (escolhido)' : ''}`}
        onPress={() => mudarAudio($, { [qual]: id })}>{`${soRotulo && comoFala[qual] === id ? '✓ ' : ''}${nome}`}</Button>
    ))
    const semChave = { ligado: true, estado: '', acao: 'Escolher', aoApertar: () => undefined }

    // Logo abaixo do cabeçalho, sempre à vista: dentro dos Controles, a resposta saía da tela.
    const copia = await read($, backup)
    const envio = copia?.envio
    const vivoAgora = envio?.fase === 'enviando'
    const semCopia = copia?.estado === 'parado' || copia?.estado === 'desligada'
    const corDoSinal = semCopia ? AMARELO : vivoAgora ? AZUL.texto : VERDE.texto
    const falaDoSinal = semCopia ? (copia.estado === 'parado' ? 'Backup parado' : 'Backup desligado') : envio ? `Backup · ${envio.parte !== null ? `${envio.parte}%` : envio.arquivos === 1 ? '1 arquivo' : `${envio.arquivos} arquivos`}`
      : copia?.estado === 'conferindo' ? 'Backup conferindo' : 'Backup em dia'
    if (vivoAgora && !Svg && animaLigada && e.surface === 'vscode') piscar($)
    const sinalDoBackup = !!copia && !verControles && (
      <Box key="sinal-backup" gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center">
        {Desenho && !soRotulo ? <Desenho source={SINAL_BACKUP[semCopia ? 'alerta' : vivoAgora ? (anima ? 'vivo' : animaLigada ? 'calmo' : 'parado') : copia.estado === 'conferindo' && !envio ? 'parado' : 'feito']} alt={vivoAgora ? 'Enviando ao backup' : falaDoSinal} width={104} height={20} />
          : <Text color={corDoSinal} size="caption">{semCopia ? '▹▹▹ ⚠' : !vivoAgora ? '▸▸▸ ✓' : apagou ? '▹▸▹' : '▸▹▸'}</Text>}
        <Text color={corDoSinal} size="caption" weight="semibold">{falaDoSinal}</Text>
      </Box>
    )
    const chaveDoAutomatico = pasta !== '' && (modo || (pede && !autoIndisponivel)) && controle({
      key: 'automatico', nome: 'Modo automático', ligado: !!modo, junto: !verControles, // no topo, ao lado do nome; nos Controles, alinhada com as outras
      estado: !modo ? 'DESLIGADO' : !modo.aqui ? 'EM ESPERA' : modo.pausado ? 'PAUSADO' : 'LIGADO', espera: !!modo && !modo.aqui,
      acao: modo ? 'Desligar' : 'Ligar', aoApertar: () => (modo ? mudarModo($, pasta, 'manual') : ligarAutomatico($, pasta)),
    })
    const chaveSemConfirmacao = pasta !== '' && controle({
      key: 'sem-confirmacao', nome: 'Processar sem confirmação', ligado: !!modo?.semConfirmacao, estado: modo?.semConfirmacao ? 'LIGADA' : 'DESLIGADA',
      acao: modo?.semConfirmacao ? 'Desligar' : 'Ligar', aoApertar: () => mudarModo($, pasta, modo?.semConfirmacao ? 'com confirmação' : 'sem confirmação'), padrao: !modo?.semConfirmacao,
      ...(!modo && { apagada: true, escolhas: <Text color={TEMA.suave} size="caption">depende do Modo automático</Text> }),
    })
    const avisoSemConfirmacao = !!modo?.aqui && !!modo.semConfirmacao && <Text color={AMARELO} size="footnote" weight="semibold">{SEM_CONFIRMACAO}</Text>
    // A trava de segurança: quem segura a vez, quem espera e o que dá para fazer daqui.
    const vivos = (abertas ?? []).map(s => s.id)
    const segurando = seguram(gerados)
    const soParadas = segurando.length > 0 && segurando.every(lerParadas)
    const naEspera = cadeado.espera.filter(c => c.id !== esta && chatAberto(c, agora, vivos))
    const perguntar = (acao: AcaoDaTrava, texto: string, sim: string) => [
      miudo(texto, TEMA.texto),
      juntos([
        <Button key={`trava-confirmar`} chama variant="primary" onPress={() => agirNaTrava($, pasta, acao)}>{sim}</Button>,
        <Button key="trava-desistir" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
      ]),
    ]
    const botaoDaTrava = (acao: AcaoDaTrava, nome: string, texto: string, pergunta = true) => confirma === `trava|${acao}` && pergunta ? perguntar(acao, texto, nome)
      : <Box flexWrap="nowrap"><Button key={`trava-${acao.replace(' ', '-')}`} onPress={() => (pergunta ? update($, confirmando, () => `trava|${acao}`) : agirNaTrava($, pasta, acao))}>{nome}</Button></Box>
    const PASSA_DEPOIS = 'A vez muda quando a execução terminar.'
    const comQuem = cadeado.ligada && cadeado.ativo?.id !== esta ? cadeado.ativo : null
    // O resumo de quem faz o quê, com o que ficaria parado por causa da escolha.
    const naoCombinam = gerados.filter(p => p.existe && !emExecucao(p) && ['gerado', 'antigo', 'alterado', 'do OpenCode'].includes(p.estado)).map(p => etiquetaNaoCombina(reveza, p)).filter(Boolean).slice(0, 3)
    const criando = await read($, criandoCom)
    const voltarAoDoChat = () => <Button key="criar-voltar" onPress={() => usarParaCriar($, pasta)}>Voltar ao modelo do chat</Button>
    // Três cartões em sequência: o modelo em destaque, o programa embaixo.
    const QUEM_FAZ: [Etapa, string, string, { fundo: string; borda: string; texto: string }, string][] = [
      ['criar', 'CRIA', '✎', BLOCOS.Áudio, LAPIS],
      ['executar', 'EXECUTA', '▶', BLOCOS.Execução, iconeDoBloco('Execução', BLOCOS.Execução.texto)],
      ['ler', 'LÊ', '☰', BLOCOS.Leitura, iconeDoBloco('Leitura', BLOCOS.Leitura.texto)],
    ]
    const etapasDoRevezamento = (viva?: Etapa) => (
      <Box key="quem-faz" gap={0.5} flexWrap="nowrap" alignItems="center">
        {QUEM_FAZ.flatMap(([etapa, nome, sinal, tom, figura], i) => [
          i > 0 && <Box flexShrink={0}><Text color={TEMA.suave}>›</Text></Box>,
          <Box key={`quem-faz|${etapa}`} flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} borderStyle="round" borderColor={viva === etapa ? BRANCO : tom.borda} backgroundColor={!viva || viva === etapa ? tom.fundo : TEMA.cartao} paddingX={0.75} paddingY={RENTE}>
            <Box gap={0.5} flexWrap="nowrap" alignItems="center">
              {Svg ? <Box flexShrink={0}><Svg source={figura} alt={nome} width={14} height={14} /></Box> : <Text color={tom.texto} size="caption">{sinal}</Text>}
              <Text color={tom.texto} size="caption" weight="semibold">{nome}</Text>
              {viva === etapa && <Text color={BRANCO} size="caption" weight="semibold">● agora</Text>}
            </Box>
            <Text color={TEMA.texto} weight="semibold" wrap="truncate-end">{cru(reveza.modelos?.[etapa]?.nome ?? reveza[etapa] ?? '')}</Text>
            {reveza.modelos?.[etapa] && <Text color={TEMA.suave} size="caption" wrap="truncate-end">{reveza[etapa]}</Text>}
          </Box>,
        ])}
      </Box>
    )
    const cartaoDoRevezamento = (viva?: Etapa, topo?: RenderChildren, pe?: RenderChildren) => pasta !== '' && (reveza.ligado || reveza.ilegivel) && cartao(BLOCOS['Modo Revezamento'].borda, [
      topo,
      reveza.ilegivel ? miudo(REVEZAMENTO_ILEGIVEL, AMARELO) : etapasDoRevezamento(viva),
      criando !== '' && fileira([miudo(ESTA_CRIANDO(reveza)), voltarAoDoChat()]),
      naoCombinam.map(texto => miudo(texto, AMARELO)),
      (reveza.ilegivel || naoCombinam.length > 0) && !(daVez && pede && foraExecutar !== '') && <Box flexWrap="nowrap">{trocar()}</Box>,
      pe,
    ])
    // O Modo Revezamento, no desenho aprovado: favoritos em cima e a montagem de outra combinação embaixo.
    const monta = await read($, montagem)
    const guardados = await read($, favoritos)
    const doOutro = await read($, doOpenCode)
    const mexer = (novo: Partial<Montagem>) => update($, montagem, m => ({ ...m, ...novo }))
    const caixa = (conteudo: RenderChildren) => <Box flexDirection="column" gap={compacta ? 0.5 : 1} borderStyle="round" borderColor={REVEZA.borda} backgroundColor={REVEZA.cartao} paddingX={1} paddingY={0.5}>{conteudo}</Box>
    const cartaoDoFavorito = (f: Favorito) => {
      const emUso = reveza.ligado && reveza.favorito?.id === f.id && mesmaCombinacao(reveza, f)
      const desenho = pilula(t('✓ Em uso'), 'emUso')
      return (
        <Box key={`favorito-${f.id}`} flexDirection="column" flexGrow={1} minWidth={26} gap={RENTE} borderStyle="round" borderColor={emUso ? REVEZA.bordaUso : REVEZA.borda} backgroundColor={emUso ? REVEZA.uso : REVEZA.dentro} paddingX={1} paddingY={0.5}>
          <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
            <Text color={TEMA.texto} weight="semibold">{cru(f.nome)}</Text>
            <tabela.Button key={`editar-${f.id}`} plain label={soRotulo ? undefined : `Editar: ${cru(f.nome)}`} onPress={() => mexer({ ...MONTAGEM, modelos: undefined, ...f })}>{soRotulo ? '✎' : <Text color={REVEZA.rotulo}>✎</Text>}</tabela.Button>
          </Box>
          {ETAPAS.map(etapa => (
            <Box key={`etapa-${etapa}`} gap={1} flexWrap="nowrap">
              <Box width={9} flexShrink={0}><Text color={REVEZA.rotulo} size="footnote">{ETAPA[etapa]}</Text></Box>
              <Text color={TEMA.texto} size="footnote">{quemFaz(f, etapa)}</Text>
            </Box>
          ))}
          <Box flexWrap="nowrap" paddingY={RENTE}>{!emUso ? <Button key={`usar-${f.id}`} tom="usar" variant="primary" label={soRotulo ? undefined : `Usar: ${cru(f.nome)}`} onPress={() => agirNoRevezamento($, pasta, 'usar', f)}>Usar</Button>
            : Desenho ? <Desenho source={desenho.source} width={desenho.width} height={desenho.height} alt="✓ Em uso" /> : <Text color={VERDE.texto}>✓ Em uso</Text>}</Box>
        </Box>
      )
    }
    const seletor = (qual: string, escolhido: string, nome: string) => {
      const abrirEle = async () => {
        if (qual.endsWith('|modelo')) await update($, doOpenCode, await pastaPessoal($).then(p => lerModelos(leitor($), p), () => []).then(lista => () => lista))
        await mexer({ aberta: monta.aberta === qual ? '' : qual, procura: '' })
      }
      // Largura fixa: com a do texto, a coluna dos modelos saía torta no VS Code.
      return soRotulo ? <Box flexGrow={1} flexShrink={1} minWidth={12} width="40%"><Button key={`abrir-${qual}`} onPress={abrirEle}>{`${escolhido} ▼`}</Button></Box> : (
        <Box flexDirection="column" flexGrow={1} minWidth={12} width="40%">
          <tabela.Button key={`abrir-${qual}`} plain label={`${nome}: ${escolhido}`} onPress={abrirEle}>
            <Box gap={0.5} flexWrap="nowrap" justifyContent="space-between" alignItems="center" borderStyle="round" borderColor={monta.aberta === qual ? '#4F8BE8' : REVEZA.campo} backgroundColor={REVEZA.dentro} paddingX={0.75} paddingY={RENTE}>
              <Text color={TEMA.texto} size="footnote" wrap="truncate-end">{escolhido}</Text>
              <Text color={TEMA.texto} size="caption">▼</Text>
            </Box>
          </tabela.Button>
        </Box>
      )
    }
    const opcoesDe = (etapa: Etapa) => {
      const opcao = (key: string, nome: string, vale: boolean, novo: Partial<Montagem>) => <Button key={`${etapa}-${key}`} variant={vale ? 'primary' : undefined} label={soRotulo ? undefined : `${ETAPA[etapa]}: ${nome}${vale ? ' (escolhido)' : ''}`} onPress={() => mexer({ ...novo, aberta: '' })}>{`${soRotulo && vale ? '✓ ' : ''}${nome}`}</Button>
      const comModelo = (m?: Modelo) => ({ modelos: { ...monta.modelos, [etapa]: m } })
      const atual = monta.modelos?.[etapa]
      const doPrograma = monta[etapa] === 'OpenCode'
      if (monta.aberta === `${etapa}|programa`) return PROGRAMAS.map(p => opcao(p, p, monta[etapa] === p, { [etapa]: p, ...((p === 'OpenCode') !== doPrograma && comModelo()) }))
      if (monta.aberta !== `${etapa}|modelo`) return null
      const termos = monta.procura.toLowerCase().split(/\s+/).filter(Boolean)
      const achados = !doPrograma ? MODELOS_CLAUDE : doOutro.filter(m => termos.every(x => `${m.nome} ${m.fornecedor}`.toLowerCase().includes(x)))
      const resto = achados.length - MODELOS_NA_LISTA
      return [
        doPrograma && 'Input' in tabela && <Box key="procura" width="100%"><tabela.Input key="procurar-modelo" value={monta.procura} placeholder="Procurar modelo" onInput={v => { mexer({ procura: v.slice(0, 60) }) }} onSubmit={v => { mexer({ procura: v.slice(0, 60) }) }} /></Box>,
        termos.length === 0 && opcao('do-chat', 'O do chat', !atual, comModelo()),
        termos.length === 0 && doPrograma && opcao(DEEPSEEK.id, DEEPSEEK.nome, atual?.id === DEEPSEEK.id, comModelo(DEEPSEEK)),
        ...achados.slice(0, MODELOS_NA_LISTA).map(m => opcao(`${m.fornecedor ?? ''}/${m.id}`, m.fornecedor ? cru(`${m.nome} · ${m.fornecedor}`) : m.nome, atual?.id === m.id && atual.fornecedor === m.fornecedor, comModelo(m))),
        doPrograma && resto > 0 && miudo(`Mais ${resto}: escreva parte do nome para achar.`),
        doPrograma && doOutro.length === 0 && miudo('Abra o YPanel no OpenCode uma vez para a lista de modelos dele aparecer aqui.', AMARELO),
      ]
    }
    const mudouDepois = reveza.ligado && guardados.lista.find(f => f.id === reveza.favorito?.id && !mesmaCombinacao(reveza, f))
    const aoSalvar = monta.id ? 'Salvar alterações' : '★ Salvar nos favoritos'
    const podeCriarAqui = reveza.ligado && reveza.criar === programa && reveza.modelos?.criar
    const telaDoRevezamento = () => [
      caixa([
        fileira([
          <tabela.Button key="grupo|Modo Revezamento" plain label={soRotulo ? undefined : 'Recolher Modo Revezamento'} onPress={() => update($, gruposFechados, g => [...g, 'Modo Revezamento'])}>{soRotulo ? `${t('Modo Revezamento')} ▼\ufe0e` : <Text color={TEMA.texto} weight="semibold">Modo Revezamento</Text>}</tabela.Button>,
          Svg ? <tabela.Button key="revezamento" plain label={`${reveza.ligado ? 'Desligar' : 'Ligar'}: Modo Revezamento`} onPress={() => agirNoRevezamento($, pasta, reveza.ligado ? 'desligar' : 'ligar')}><Svg source={reveza.ligado ? CHAVE.revezando : CHAVE.desligada} alt={reveza.ligado ? 'LIGADO' : 'DESLIGADO'} width={40} height={22} /></tabela.Button>
            : <Button key="revezamento" label={soRotulo ? undefined : `${reveza.ligado ? 'Desligar' : 'Ligar'}: Modo Revezamento`} onPress={() => agirNoRevezamento($, pasta, reveza.ligado ? 'desligar' : 'ligar')}>{INTERRUPTOR[reveza.ligado ? 'ligado' : 'desligado']}</Button>,
        ]),
        <Box borderStyle="round" borderColor={REVEZA.faixa} backgroundColor={REVEZA.faixa} paddingX={0.75} paddingY={RENTE}>
          {!reveza.ligado ? <Text color={TEMA.texto} size="footnote">Desligado. Clique em Usar num favorito para ligar.</Text>
            : <Text color={TEMA.texto} size="footnote">{reveza.favorito ? [`${t('Em uso:')} `, <Text weight="semibold">{cru(reveza.favorito.nome)}</Text>, `. ${t(RESUMO_DO_REVEZAMENTO(reveza))}`] : RESUMO_DO_REVEZAMENTO(reveza)}</Text>}
        </Box>,
        mudouDepois && miudo(`O favorito ${cru(mudouDepois.nome)} mudou. Clique em Usar nele para valer neste projeto.`, AMARELO),
        podeCriarAqui && (criando !== '' ? fileira([miudo(ESTA_CRIANDO(reveza)), voltarAoDoChat()])
          : <Box flexWrap="nowrap"><Button key="criar-usar" onPress={() => usarParaCriar($, pasta, podeCriarAqui)}>{`Criar com o ${podeCriarAqui.nome} neste chat`}</Button></Box>),
        reveza.ligado && reveza.executar === reveza.ler && reveza.modelos?.executar?.id === reveza.modelos?.ler?.id && miudo('Quem executou vai ler o próprio trabalho.', AMARELO),
        reveza.ligado && (gerados.some(emExecucao) || !!lendoAgora) && miudo('O que já começou termina como está: a troca vale da próxima versão em diante.'),
        <Box columnGap={1} rowGap={0} flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Box gap={0.5} flexWrap="nowrap"><Text color={AMARELO} size="footnote">★</Text><Text color={TEMA.texto} size="footnote" weight="semibold">Favoritos</Text></Box>
          {miudo('Um clique e as três etapas já ficam escolhidas', REVEZA.rotulo)}
        </Box>,
        guardados.ilegivel && miudo('Os favoritos estão ilegíveis. Nada foi apagado: confira o arquivo favoritos.json na pasta .ypanel.', AMARELO),
        guardados.lista.length > 0 && <Box columnGap={1} rowGap={0.5} flexWrap="wrap" alignItems="stretch">{guardados.lista.map(cartaoDoFavorito)}</Box>,
      ]),
      caixa([
        <Text color={TEMA.texto} size="footnote" weight="semibold">{monta.id ? `Editar: ${cru(guardados.lista.find(f => f.id === monta.id)?.nome ?? '')}` : 'Montar outra combinação'}</Text>,
        ...ETAPAS.map(etapa => (
          <Box key={`montar-${etapa}`} flexDirection="column" gap={RENTE}>
            <Box gap={0.5} flexWrap="nowrap" alignItems="center">
              <Box width={9} flexShrink={0}><Text color={TEMA.texto} size="footnote" weight="semibold">{ETAPA[etapa]}</Text></Box>
              {seletor(`${etapa}|programa`, monta[etapa], `${ETAPA[etapa]}, programa`)}
              {seletor(`${etapa}|modelo`, monta.modelos?.[etapa] ? cru(monta.modelos[etapa]!.nome) : t('O do chat'), `${ETAPA[etapa]}, modelo`)}
            </Box>
            {monta.aberta.startsWith(`${etapa}|`) && <Box columnGap={0.5} rowGap={RENTE} flexWrap="wrap" alignItems="center">{opcoesDe(etapa)}</Box>}
          </Box>
        )),
        <Box columnGap={1} rowGap={0.5} flexWrap="wrap" alignItems="center">
          {'Input' in tabela && <Box flexDirection="column" flexGrow={1} minWidth={18}><tabela.Input key="nome-do-favorito" label="Nome:" value={monta.nome} placeholder="Revisão forte" submitLabel={t(aoSalvar)} onInput={v => { mexer({ nome: v.slice(0, 40) }) }} onSubmit={v => { guardarFavorito($, p => salvarFavorito(leitor($), escritor($), p, { ...monta, nome: v, id: monta.id || undefined })) }} /></Box>}
          {/* O campo do VS Code já traz o próprio botão de salvar. */}
          {e.surface !== 'vscode' && <Button key="salvar-favorito" tom="usar" variant="primary" onPress={() => guardarFavorito($, p => salvarFavorito(leitor($), escritor($), p, { ...monta, id: monta.id || undefined }))}>{aoSalvar}</Button>}
        </Box>,
        monta.id !== '' && (monta.removendo ? fileira([
          miudo('Remover este favorito? O projeto que já o usa não muda.', AMARELO),
          juntos([<Button key="confirmar-remover" tom="perigo" onPress={() => guardarFavorito($, p => removerFavorito(leitor($), escritor($), p, monta.id))}>Remover</Button>, <Button key="desistir-remover" onPress={() => mexer({ removendo: false })}>Cancelar</Button>]),
        ]) : juntos([<Button key="remover-favorito" tom="perigo" onPress={() => mexer({ removendo: true })}>Remover</Button>, <Button key="sair-da-edicao" onPress={() => mexer({ ...MONTAGEM, modelos: undefined })}>Cancelar</Button>])),
      ]),
    ]
    const liberarDaqui = () => botaoDaTrava('liberar daqui', 'Liberar daqui', soParadas ? 'A execução parou no meio. O automático passa para o primeiro da espera. Liberar?' : 'O automático passa para o primeiro da espera. Liberar?')
    const avisosDaTrava = !modo || pasta === '' ? null
      : foraExecutar !== '' ? miudo(`${foraExecutar[0]!.toUpperCase()}${foraExecutar.slice(1)}.`, AMARELO)
      : cadeado.ilegivel ? [miudo('A trava de segurança está ilegível: nenhum chat está com o automático ativo.', AMARELO), botaoDaTrava('assumir', 'Assumir neste chat', 'O automático fica ativo neste chat, e a trava é refeita. Assumir?')]
      : comQuem ? [
        miudo(chatAberto(comQuem, agora, vivos) ? `Bloqueado: o automático está no chat ${cru(comQuem.nome)}, no ${comQuem.programa}` : `O chat ${cru(comQuem.nome)} não está aberto`, AMARELO),
        cadeado.passar && !soParadas ? miudo(PASSA_DEPOIS) : !chatAberto(comQuem, agora, vivos) && liberarDaqui(),
      ]
      : !modo.aqui ? [miudo(PASSA_DEPOIS, AMARELO), soParadas && liberarDaqui()]
      : cadeado.ligada && naEspera.length > 0 ? [
        miudo(`Em espera: ${naEspera.map(c => cru(c.nome)).join(', ')}`),
        cadeado.passar && !soParadas ? miudo(PASSA_DEPOIS) : botaoDaTrava('liberar', 'Liberar', 'A execução parou no meio. O automático passa para o primeiro da espera. Liberar?', soParadas),
      ] : null
    const valendoAqui = !!modo?.aqui && !modo.pausado && !autoIndisponivel
    const avisoDoAutomatico = valendoAqui && avisoAuto && [
      <Text color={TEMA.texto} weight="semibold" size="footnote">Automático ligado neste chat</Text>,
      <Text color={TEMA.texto} size="footnote">{confirmaAntes && !semConfirmar ? 'Cada prompt novo espera a sua escolha. Para parar: Pausar.' : 'Prompts novos rodam sozinhos em 10 s. Para parar: Pausar.'}</Text>,
      <Box flexWrap="wrap" marginTop={1}>
        <Button key="entendi-automatico" variant="primary" onPress={() => entenderAutomatico($, pasta)}>Entendi</Button>
      </Box>,
    ]

    // Os dois primeiros somem sozinhos quando o problema acaba; os outros, quando a pessoa dispensa.
    const problemas = [erro, erroPrompts && `Prompts: ${erroPrompts}`].filter(Boolean)
    const avisados = await read($, alertas)
    const faixaDeAlerta = (texto: string, detalhe: string, botao?: RenderChildren) => (
      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center" backgroundColor={VERMELHO.faixa} borderStyle="round" borderColor={VERMELHO.borda} paddingX={compacta ? 0.75 : 1} paddingY={0}>
        {(frase => (detalhe ? dica(`alerta-${texto}`, frase, detalhe) : <Box flexShrink={1} minWidth={0}>{frase}</Box>))(<Text color={BRANCO} size="footnote" weight="semibold">{`⚠ ${texto}`}</Text>)}
        {botao && <Box flexShrink={0}>{botao}</Box>}
      </Box>
    )
    const testarVoz = () => dizer($, amostra(comoFala.quem), ['amostra'], true)
    const entendi = (a: Alerta) => <Button key={`alerta|${a.id}`} label={soRotulo ? undefined : `Dispensar o alerta: ${a.texto}`} onPress={() => dispensarAlerta($, a)}>Entendi</Button>
    // Sem voz do Windows no idioma: vermelha se nada fala, discreta se a gravação fala. O caminho fica à vista nas duas.
    const faixaDaVoz = (a: Alerta) => {
      const [fundo, borda, cor] = a.voz === 'falta' ? [VERMELHO.faixa, VERMELHO.borda, BRANCO] : [TEMA.cartao, TEMA.linha, TEMA.suave]
      return (
        <Box key="faixa-da-voz" flexDirection="column" backgroundColor={fundo} borderStyle="round" borderColor={borda} paddingX={compacta ? 0.75 : 1} paddingY={0}>
          <Text color={cor} size="footnote" weight={a.voz === 'falta' ? 'semibold' : undefined}>{a.voz === 'falta' ? `⚠ ${a.texto}` : a.texto}</Text>
          {[a.detalhe, CAMINHO_DA_VOZ, idiomaAtual() === 'es' && VOZ_ESPANHOLA].filter(Boolean).map(linha => <Text color={cor} size="caption">{linha}</Text>)}
          <Box gap={1} flexWrap="wrap">
            <Button key="configurar-voz" onPress={() => configurarVoz($)}>Abrir Configurações</Button>
            <Button key="testar-voz" onPress={testarVoz}>Testar de novo</Button>
            {entendi(a)}
          </Box>
        </Box>
      )
    }
    const areaDeAlertas = problemas.length + avisados.length > 0 && (
      <Box flexDirection="column" gap={compacta ? RENTE : 'xs'}>
        {problemas.map(texto => faixaDeAlerta(texto, ''))}
        {avisados.map(a => (a.voz ? faixaDaVoz(a) : faixaDeAlerta(a.texto, a.detalhe, entendi(a))))}
      </Box>
    )

    // Só as 3 mais novas à vista; as outras aparecem conforme estas são resolvidas.
    const daqui = await read($, decisoes)
    const recem = await read($, recemConfirmadas)
    const confirmacoesAbertas = await read($, verConfirmacoes)
    const hoje = diaDe(agora)
    const confirmacao = (r: Respondida) => (
      <Box flexDirection="column">
        <Text color={VERDE.texto} size="caption" weight="semibold">{textoDaConfirmada(r, `${data(r.quando, { timeStyle: 'short' })}${diaDe(r.quando) === hoje ? '' : ` (${data(r.quando, { day: '2-digit', month: '2-digit' })})`}`, cru)}</Text>
        <Text color={TEMA.texto} size="caption">{cru(`${r.codigo}: ${r.opcao}`)}</Text>
      </Box>
    )
    const caixaDasConfirmacoes = daqui.pasta === pasta && daqui.respondidas.length > 0 && cartao(TEMA.linha, [
      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
        {titulo(`CONFIRMAÇÕES · ${daqui.respondidas.length}`)}
        <Button key="confirmacoes" label={soRotulo ? undefined : `${confirmacoesAbertas ? 'Fechar' : 'Ver'} as confirmações`} onPress={() => update($, verConfirmacoes, v => !v)}>{confirmacoesAbertas ? 'Fechar' : 'Ver'}</Button>
      </Box>,
      ...(confirmacoesAbertas ? daqui.respondidas.map(confirmacao) : []),
    ])
    const cartoesDeDecisao = daqui.pasta !== pasta ? [] : [
      ...daqui.lista.slice(0, 3).map(d => {
        const daDecisao = todos.find(p => p.pasta === pasta)?.itens.find(i => i.nome === d.nome)
        const agir = (acao: AcaoDaDecisao, opcao?: string) => () => decidirDaqui($, pasta, d, acao, opcao)
        const ver = daDecisao && <Button key={`decisao-ver|${d.codigo}`} onPress={() => abrirRelatorio(pasta, daDecisao)}>Ver o relatório</Button>
        const r = d.resposta
        return cartao(r ? VIOLETA.borda : AMARELO, [
          <Text color={r ? VIOLETA.texto : AMARELO} size="footnote" weight="semibold">{`${r ? '🔁 Déjà vu' : '⏸ Esperando você'} · ${d.titulo}`}</Text>,
          <Text color={TEMA.texto} size="footnote">{cru(d.pergunta)}</Text>,
          r && <Text color={VERDE.texto} size="caption" weight="semibold">{r.chat ? `Você já respondeu às ${data(r.quando, { timeStyle: 'short' })}, no chat ${cru(r.onde)}` : `Já resolvido às ${data(r.quando, { timeStyle: 'short' })}, no relatório ${cru(r.onde)}`}</Text>,
          r && <Text color={TEMA.texto} size="caption">{r.texto === RESOLVI ? r.texto : cru(r.texto)}</Text>,
          !r && d.opcoes.length > 0 && <Text color={TEMA.suave} size="caption">{pede ? 'O clique envia a resposta para este chat.' : 'Permitir que o YPanel execute está desligada: responda no chat.'}</Text>,
          <Box gap={1} flexWrap="wrap">
            {!r && pede && d.opcoes.map((o, i) => <Button key={`decisao-${i}|${d.codigo}`} variant={i === 0 ? 'primary' : undefined} onPress={agir('responder', o)}>{cru(o)}</Button>)}
            {!r && <Button key={`decisao-resolvi|${d.codigo}`} onPress={agir('resolvida')}>Já resolvi</Button>}
            {r && <Button key={`decisao-entendi|${d.codigo}`} variant="primary" onPress={agir('vista')}>Entendi</Button>}
            {r && <Button key={`decisao-reabrir|${d.codigo}`} onPress={agir('reabrir')}>Perguntar mesmo assim</Button>}
            {ver}
          </Box>,
        ])
      }),
      daqui.lista.length > 3 && <Text color={TEMA.suave} size="caption">{`e mais ${daqui.lista.length - 3}`}</Text>,
      // Confirmada em qualquer programa: aparece em todos por alguns segundos, sem botão.
      ...daqui.respondidas.filter(r => recem.includes(r.codigo)).map(confirmacao),
    ]

    // Tela própria, no lugar da lista: no fim da página, os últimos botões ficavam fora da tela.
    const telaDoBackup = ({ estado, falhas, escolhido, nome, lista }: Backup) => {
      const novo = lista.find(d => confirma === `backup|${d.serie}`)
      return grupo('Backup', BLOCOS.Backup, [
        miudo(ESTADO_DO_BACKUP[estado], estado === 'em dia' ? VERDE.texto : estado === 'conferindo' ? AZUL.texto : AMARELO),
        falhas > 0 && miudo(`${falhas} arquivos ainda não copiados`, AMARELO),
        ...lista.map(d => (
          <Box key={`dispositivo-${d.letra}`} flexDirection="column">
            {linha(cru(`${d.nome} (${d.letra}:)`), d.serie !== '' && d.serie === escolhido ? <Text color={VERDE.texto} size="caption" weight="semibold">em uso</Text>
              : d.impede ? miudo(d.impede)
              : <Button key={`backup-${d.serie}`} label={soRotulo ? undefined : `Usar no backup: ${cru(d.nome)}`} onPress={() => update($, confirmando, () => `backup|${d.serie}`)}>Usar</Button>)}
            {miudo(`${d.livre} GB livres de ${d.total} GB`)}
          </Box>
        )),
        !lista.some(d => d.serie !== '' && d.serie === escolhido) && miudo(nome ? `${cru(nome)} não está conectado` : 'Nenhum dispositivo escolhido', AMARELO),
        novo && novo.serie !== '' && cartao(AMARELO, [
          frase(`Passar o backup para ${cru(novo.nome)}?`),
          miudo(AVISO_DA_TROCA, TEMA.texto),
          juntos([
            <Button key="backup-confirmar" variant="primary" onPress={() => trocarBackup($, novo.serie)}>Trocar</Button>,
            <Button key="backup-desistir" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
          ]),
        ]),
      ])
    }
    if (verControles) return tela([
      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
        <Button key="voltar-controles" onPress={() => update($, controles, () => false)}>← Voltar</Button>
        {titulo('CONTROLES')}
      </Box>,
      avisoSemConfirmacao,
      areaDeAlertas,
      // A contagem do automático continua à vista, com o Cancelar.
      valendoAqui && cartaoDaFila,
      valendoAqui && cardDaVez,
      <Box flexDirection="column" gap={compacta ? 0.75 : 1}>
        {grupo('Execução', BLOCOS.Execução, [
          // A mesma chave do topo; sem ela, a linha diz por quê.
          chaveDoAutomatico || pasta !== '' && (
            linha('Modo de execução', [
              <Text color={AZUL.texto} size="caption" weight="semibold">MANUAL</Text>,
              <Text color={TEMA.suave} size="caption">{autoIndisponivel ? 'Automático INDISPONÍVEL' : 'Automático depende da permissão ligada'}</Text>,
            ])
          ),
          avisosDaTrava,
          chaveSemConfirmacao,
          pasta !== '' && controle({ key: 'trava', nome: 'Trava de segurança (um chat por vez)', ligado: cadeado.ligada, estado: cadeado.ligada ? 'LIGADA' : 'DESLIGADA', acao: cadeado.ligada ? 'Desligar' : 'Ligar',
            aoApertar: () => (cadeado.ligada ? update($, confirmando, () => 'trava|desligar') : agirNaTrava($, pasta, 'ligar')), padrao: cadeado.ligada }),
          confirma === 'trava|desligar' && cartao(AMARELO, perguntar('desligar', 'Mais de um chat poderá ficar com o automático ativo neste projeto, um prompt por vez e nunca o mesmo. Desligar?', 'Desligar')),
          avisoDoAutomatico,
          ...[
            { key: 'pedir-permissao', nome: 'Permitir que o YPanel execute', ligado: pede, estado: pede ? 'LIGADA' : 'DESLIGADA', acao: pede ? 'Desligar' : 'Ligar', aoApertar: () => ligarPermissao($, !pede), padrao: pede },
            { key: 'mostrar-vscode', nome: 'Mostrar a execução do VS Code', ligado: mostraVs, estado: mostraVs ? 'LIGADA' : 'DESLIGADA', acao: mostraVs ? 'Desligar' : 'Ligar', aoApertar: () => ligarVscode($, !mostraVs), padrao: mostraVs },
            { key: 'confirmar-antes', nome: 'Confirmar antes de executar', ligado: confirmaAntes, estado: confirmaAntes ? 'LIGADO' : 'DESLIGADO', acao: confirmaAntes ? 'Desligar' : 'Ligar', aoApertar: () => (confirmaAntes ? update($, desligandoConfirma, () => true) : ligarConfirmar($, true)), padrao: confirmaAntes },
          ].map(controle),
          confirmaAntes && desligaConfirma && cartao(AMARELO, [
            frase('Sem confirmação, o automático envia sozinho após 10 s. Desligar?'),
            <Box gap={1} flexWrap="wrap">
              <Button key="desligar-confirma" tom="perigo" onPress={() => ligarConfirmar($, false)}>Desligar</Button>
              <Button key="manter-confirma" variant="primary" onPress={() => update($, desligandoConfirma, () => false)}>Manter ligada</Button>
            </Box>,
          ]),
          ...[
            { key: 'fila-prompts', nome: 'Fila de prompts', ligado: comFila, estado: comFila ? 'LIGADA' : 'DESLIGADA', acao: comFila ? 'Desligar' : 'Ligar', aoApertar: () => ligarFila($, !comFila), padrao: !comFila },
            { key: 'commit-auto', nome: 'Salvar cada versão no git (projeto novo)', ligado: salvaNoGit, estado: salvaNoGit ? 'LIGADO' : 'DESLIGADO', acao: salvaNoGit ? 'Desligar' : 'Ligar', aoApertar: () => ligarCommit($, !salvaNoGit), padrao: salvaNoGit },
          ].map(controle),
          autoIndisponivel && !compacta && <Text color={AMARELO} size="caption">{`Automático indisponível: o mod não consegue entregar o prompt à sessão (${falhaEnvio}). Uma execução manual que der certo libera de novo.`}</Text>,
        ])}
        {grupo('Leitura', BLOCOS.Leitura, [
          ...[
            ...(mostra && pasta !== '' ? [{
            key: 'quem-le', nome: 'Quem faz a leitura', ligado: true, estado: LEITORES[leitorDaqui], acao: 'Escolher', aoApertar: () => undefined,
            escolhas: reveza.ligado ? <Text color={TEMA.suave} size="caption">{`${reveza.ler} · definido pelo Modo Revezamento`}</Text> : (Object.keys(LEITORES) as QuemLe[]).map(quem => (
              <Button key={`quem-le-${quem}`} variant={quem === leitorDaqui ? 'primary' : undefined} label={soRotulo ? undefined : `Quem faz a leitura: ${LEITORES[quem]}${quem === leitorDaqui ? ' (escolhido)' : ''}`}
                onPress={() => quem !== leitorDaqui && mudarQuemLe($, pasta, quem)}>{`${soRotulo && quem === leitorDaqui ? '✓ ' : ''}${LEITORES[quem]}`}</Button>
            )),
            }, {
            key: 'leitor-auto', nome: 'Leitura automática', ligado: leAqui === 'aqui',
            estado: leitorDaqui !== 'claude' || foraLer !== '' ? `QUEM LÊ: ${nomeDoLeitor.toUpperCase()}` : leAqui === 'aqui' ? 'LIGADA' : 'DESLIGADA',
            acao: leAqui === 'aqui' ? 'Desligar' : 'Ligar', aoApertar: () => mudarLeitor($, pasta, leAqui !== 'aqui'),
            }] : []),
            { key: 'mostrar-leitura', nome: 'Mostrar a leitura', ligado: mostra, estado: mostra ? 'LIGADA' : 'DESLIGADA', acao: mostra ? 'Desligar' : 'Ligar', aoApertar: () => mudarLeitura(!mostra), padrao: mostra },
            // Só a Original esconde os fechados: a lista das outras são sempre as últimas versões.
            ...(mostra && classica ? [{ key: 'so-abertos', nome: 'Mostrar só os em aberto e reabertos', ligado: filtra, estado: filtra ? 'LIGADO' : 'DESLIGADO', acao: filtra ? 'Desligar' : 'Ligar', aoApertar: () => ligarFiltro($, !filtra), padrao: !filtra }] : []),
          ].map(controle),
          !compacta && mostra && pasta !== '' && <Text color={TEMA.suave} size="caption">Ligada, cada relatório novo é lido e conferido por este chat, um por vez.</Text>,
        ])}
        {pasta !== '' && (reveza.ilegivel || fechados.includes('Modo Revezamento')) && grupo('Modo Revezamento', BLOCOS['Modo Revezamento'], reveza.ilegivel ? [
          miudo(REVEZAMENTO_ILEGIVEL, AMARELO),
          confirma === 'refazer-revezamento' ? [
            frase('As três escolhas voltam ao começo, e o modo fica desligado. Refazer?'),
            juntos([
              <Button key="confirmar-refazer" variant="primary" onPress={() => agirNoRevezamento($, pasta, 'refazer')}>Refazer</Button>,
              <Button key="desistir-refazer" onPress={() => update($, confirmando, () => '')}>Cancelar</Button>,
            ]),
          ] : <Box flexWrap="nowrap"><Button key="refazer-revezamento" onPress={() => update($, confirmando, () => 'refazer-revezamento')}>Escolher de novo</Button></Box>,
        ] : [])}
        {pasta !== '' && !reveza.ilegivel && !fechados.includes('Modo Revezamento') && telaDoRevezamento()}
        {grupo('Áudio', BLOCOS.Áudio, [
          ...[
            { key: 'voz', nome: 'Som', ligado: falaAlto, estado: falaAlto ? 'LIGADO' : 'DESLIGADO', acao: falaAlto ? 'Desligar' : 'Ligar', aoApertar: () => ligarVoz($, !falaAlto), padrao: falaAlto },
            { key: 'repetir-voz', nome: 'Repetir o aviso até abrir', ligado: repeteVoz, estado: repeteVoz ? 'LIGADO' : 'DESLIGADO', acao: repeteVoz ? 'Desligar' : 'Ligar', aoApertar: () => ligarRepetir($, !repeteVoz), padrao: repeteVoz },
            { ...semChave, key: 'quem-fala', nome: 'Voz', escolhas: opcoesDoAudio('quem', [['feminina', 'Feminina'], ['masculina', 'Masculina']]) },
          ].map(controle),
          <Text color={TEMA.texto} size="caption">{VOZ_DE_IA}</Text>,
          <Text color={TEMA.suave} size="caption">{SO_AS_GRAVADAS}</Text>,
          ...[
            { ...semChave, key: 'ritmo', nome: 'Ritmo', escolhas: opcoesDoAudio('ritmo', [['calmo', 'Calmo'], ['normal', 'Normal'], ['rapido', 'Rápido']]) },
            { key: 'voz-gravada', nome: 'Usar voz gravada quando faltar a do Windows', ligado: usaGravada, estado: usaGravada ? 'LIGADA' : 'DESLIGADA', acao: usaGravada ? 'Desligar' : 'Ligar', aoApertar: () => ligarGravada($, !usaGravada), padrao: usaGravada },
            { ...semChave, key: 'ouvir', nome: 'Testar a voz', escolhas: <Button key="ouvir-voz" variant="primary" onPress={testarVoz}>Ouvir</Button> },
          ].map(controle),
        ])}
        {grupo('Avisos e tela', BLOCOS['Avisos e tela'], [
            { key: 'avisar', nome: 'Avisos na tela', ligado: avisa, estado: avisa ? 'LIGADOS' : 'DESLIGADOS', acao: avisa ? 'Desligar' : 'Ligar', aoApertar: () => ligarAviso($, !avisa), padrao: avisa },
            { key: 'avisos-cards', nome: 'Avisos dos cards de permissão', ligado: avisaCards && avisa, estado: !avisaCards ? 'DESLIGADOS' : avisa ? 'LIGADOS' : 'DEPENDE DE AVISOS NA TELA', acao: avisaCards ? 'Desligar' : 'Ligar', aoApertar: () => ligarAvisosCards($, !avisaCards), padrao: avisaCards },
            { key: 'compacto', nome: 'Layout compacto', ligado: compacta, estado: compacta ? 'LIGADO' : 'DESLIGADO', acao: compacta ? 'Desligar' : 'Ligar', aoApertar: () => ligarCompacto($, !compacta), padrao: compacta },
            { key: 'animacoes', nome: 'Animações dos ícones', ligado: animaLigada, estado: animaLigada ? 'LIGADAS' : 'DESLIGADAS', acao: animaLigada ? 'Desligar' : 'Ligar', aoApertar: () => ligarAnimacoes($, !animaLigada), padrao: animaLigada },
            { key: 'pausar', nome: 'Atualização', ligado: !parado, estado: parado ? 'PAUSADA' : 'ATIVA', acao: parado ? 'Retomar' : 'Pausar', aoApertar: () => update($, pausado, v => !v), padrao: !parado },
        ].map(controle))}
        {copia && telaDoBackup(copia)}
      </Box>,
      // Espaço fixo: a explicação troca aqui dentro e não cobre nem empurra os botões.
      !soRotulo && cartao(TEMA.linha, <Box position="relative" height={4} flexDirection="column">
        <Text color={TEMA.suave} size="caption">Passe o mouse sobre um botão para ver o que ele faz.</Text>
        {Object.entries(EXPLICA).map(([key, explica]) => (
          <Box key={`explica-${key}`} position="absolute" top={0} left={0} right={0} height={4} display="none" hover={{ scope: `explica-${key}`, display: 'flex' }} backgroundColor={TEMA.cartao}>
            <Text color={TEMA.texto} size="caption">{explica}</Text>
          </Box>
        ))}
      </Box>),
    ])

    const [cabecalho, ...resto] = [
      cartao(TEMA.linha, [
        <Box columnGap={1} rowGap={RENTE} flexWrap="wrap" justifyContent="space-between" alignItems="center">
          <Box flexWrap="nowrap" alignItems="center">{nomeDoMod}{e.surface === 'desktop' && sensor()}</Box>
          {juntos([botaoIdioma, botaoSkins, botaoSom, botaoControles, pasta !== '' && botaoPausar, botaoVideos])}
        </Box>,
        // Segunda linha só fora do normal.
        pasta !== '' && (pausadoAgora || foraDoNormal) && (
          <Box gap={1} flexWrap="wrap" alignItems="center">
            {pausadoAgora && (Desenho ? <Desenho {...desenhoPausado} {...medida(desenhoPausado)} /> : etiqueta(VERMELHO.faixa, 'PAUSADO'))}
            {foraDoNormal && dica('modo', <Text color={AMARELO} size="caption">{foraDoNormal[0]}</Text>, foraDoNormal[1])}
          </Box>
        ),
      ]),
      avisoSemConfirmacao,
      cartaoDoIdioma,
      cartaoDasSkins,
      (chaveDoAutomatico || sinalDoBackup) && cartao(TEMA.linha, [
        sinalDoBackup ? <Box key="linha-do-modo" columnGap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">{chaveDoAutomatico}{sinalDoBackup}</Box> : chaveDoAutomatico,
        chaveDoAutomatico && avisosDaTrava, chaveDoAutomatico && avisoDoAutomatico,
      ]),
      areaDeAlertas,
    ]
    const semSessao = minhas === null ? <Text color={VERMELHO.texto} size="footnote">Não foi possível ler as sessões.</Text>
      : minhas!.length === 0 && <Text color={TEMA.suave} size="footnote">Nenhuma sessão aberta.</Text>
    const sessaoNumaLinha = (s: Sessao) => (
      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
        <Box gap={1} flexWrap="nowrap" flexShrink={1} minWidth={0} alignItems="center">
          <Box flexShrink={0}><Text color={AZUL.texto} size="caption" weight="semibold">{s.programa}</Text></Box>
          <Box flexShrink={1} minWidth={0}><Text color={TEMA.texto} size="caption" wrap="truncate-end">{cru(s.titulo || s.projeto)}</Text></Box>
        </Box>
        {juntos([
          execucaoDaSessao(s),
          iconeDaSessao(s),
          <Text tabular size="caption" color={COR_SESSAO[s.situacao]}>{iconeDaSessao(s) ? quando(s.desde) : `● ${s.situacao} ${quando(s.desde)}`}</Text>,
        ])}
      </Box>
    )
    const cartaoDaSessao = cartao(TEMA.linha, <Box flexDirection="column" gap={compacta ? 0 : 'xs'}>
        {titulo('SESSÃO')}
        {semSessao}
        {minhas?.map(s => compacta ? sessaoNumaLinha(s) : (
          <Box flexDirection="column">
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              <Box flexShrink={1} minWidth={0}>
                <Text color={TEMA.texto} size="footnote" wrap="truncate-end">
                  <Text color={TEMA.texto} weight="semibold">{cru(s.projeto)}</Text>
                  <Text color={AZUL.texto}>{` · ${s.programa}`}</Text>
                </Text>
              </Box>
              <Box gap="xs" flexShrink={0} flexWrap="nowrap" alignItems="center">
                {iconeDaSessao(s)}
                <Text tabular size="footnote" color={COR_SESSAO[s.situacao]}>{iconeDaSessao(s) ? quando(s.desde) : `● ${s.situacao} ${quando(s.desde)}`}</Text>
              </Box>
            </Box>
            {s.titulo && <Text color={TEMA.suave} size="footnote">{cru(s.titulo)}</Text>}
            {execucaoDaSessao(s)}
          </Box>
        ))}
      </Box>)

    const listaDePrompts = (quais: Prompt[]) => quais.length > 0 && (
        <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
          {titulo('PROMPTS')}
          {quais.map(p => compacta ? (encerrados.includes(p) ? (
            <Box gap={1} flexWrap="nowrap" alignItems="center">
              <Text color={AZUL.texto} size="caption" weight="semibold">{p.titulo}</Text>
              {selo(p)}
              <Box flexShrink={1} minWidth={0}><Text color={TEMA.suave} tabular size="caption" wrap="truncate-end">{trocado(p) ? bloqueado(p) : dados(p)}</Text></Box>
            </Box>
          ) : cartao(TEMA.linha, [
            fileira([juntos([<Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text>, selo(p)]), existe(p)]),
            fileira([<Text color={TEMA.suave} tabular size="caption">{dados(p)}</Text>, execucaoDoPrompt(p)]),
            pede && (emExecucao(p) || envioFalhou(p)) && fileira([ciclo({ atual: emExecucao(p) ? 1 : 0 }), acoesDaLista(p)]),
            acaoDeRecomecar(p),
            decidirAgora(p),
          ])) : cartao(TEMA.linha, [
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              <Box gap={1} flexWrap="nowrap" alignItems="center">
                <Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text>
                {selo(p)}
              </Box>
              {existe(p)}
            </Box>,
            <Text color={TEMA.suave} tabular size="caption">{dados(p)}</Text>,
            pede && emExecucao(p) && ciclo({ atual: 1 }),
            execucaoDoPrompt(p),
            pede && (emExecucao(p) || envioFalhou(p)) && acoesDaLista(p),
            acaoDeRecomecar(p),
            trocado(p) && miudo(bloqueado(p), AMARELO),
            decidirAgora(p),
          ]))}
        </Box>
      )

    const avisosDoProjeto = (p: Projeto, abertos: number) => [
      ninguemLe && abertos > 0 && <Text color={AMARELO} size="caption">{SEM_LEITOR}</Text>,
      mostra && p.pasta === pasta && travadas.map(x => <Text color={AMARELO} size="caption">{x.texto}</Text>),
      mostra && p.leituras && <Text color={VERMELHO.texto} size="footnote">{`Leituras: ${p.leituras}`}</Text>,
      p.situacao === 'erro' && <Text color={VERMELHO.texto} size="footnote">{p.detalhe}</Text>,
    ]
    const cartaoDosRelatorios = (
      <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
        <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
          {titulo(compacta && padrao ? 'RELATÓRIOS' : `RELATÓRIOS · ${(!padrao && escolhaPeriodo === 'recentes' ? 'Todas as datas' : nomePeriodo).toUpperCase()}`)}
          {!padrao && <Text color={achados ? VERDE.texto : AMARELO} size="caption">{achados === 0 ? 'nada encontrado' : achados === 1 ? '1 encontrado' : `${achados} encontrados`}</Text>}
          {novos.length > 0 && <Button key="marcar-tudo" label={soRotulo ? undefined : 'Marcar tudo como visto'} onPress={() => marcarTudo($, novos)}>{`Marcar ${novos.length} como ${novos.length === 1 ? 'visto' : 'vistos'}`}</Button>}
          {parado ? (
            <Text color={AMARELO} size="caption">pausado</Text>
          ) : (
            verificado > 0 && <Text color={TEMA.suave} tabular size="caption">{`${compacta ? 'às' : 'verificado'} ${data(verificado, { timeStyle: 'short' })}`}</Text>
          )}
        </Box>
        {erro === '' && todos.length === 0 && verificado === 0 && (
          <Text color={TEMA.suave} size="footnote">Este chat não está na pasta de um projeto.</Text>
        )}
        {projetos.map(p => {
          const inteiro = doPeriodo.filter(d => d.pasta === p.pasta)
          const novosDele = contarNovos(inteiro, lidos).length
          const { abertos, reabertos, textoReabertos } = contarCiclo(inteiro.flatMap(d => d.itens))
          return (
            <Box flexDirection="column" gap={compacta ? RENTE : 'sm'}>
              <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                <Text color={TEMA.texto} weight="semibold" wrap="truncate-end">{cru(p.rotulo)}</Text>
                {p.situacao === 'ausente' && <Text color={TEMA.suave} size="footnote">sem a pasta relatorios_execucoes</Text>}
                <Box gap={1} flexWrap="nowrap" flexShrink={0}>
                  {p.situacao === 'ok' && p.itens.length === 0 && <Text color={padrao && filtra ? VERDE.texto : TEMA.suave} size="footnote">{!padrao ? 'nenhum relatório' : filtra ? '✓' : 'nada hoje nem ontem'}</Text>}
                  {novosDele > 0 && <Text color={AMARELO} weight="semibold" size="footnote">{novosDele === 1 ? '1 não visto' : `${novosDele} não vistos`}</Text>}
                  {novosDele === 0 && p.itens.length > 0 && <Text color={TEMA.suave} size="footnote">todos vistos</Text>}
                  {mostra && abertos > 0 && <Text color={LARANJA.texto} size="footnote">{`${abertos} em aberto`}</Text>}
                  {mostra && reabertos > 0 && <Text color={VERMELHO.texto} weight="semibold" size="footnote">{textoReabertos}</Text>}
                </Box>
              </Box>
              {avisosDoProjeto(p, abertos)}
              {aMostra(p.itens).map(item => {
                const novo = lidos[chave(p.pasta, item.nome)] !== item.mtimeMs
                const abrirItem = () => abrirRelatorio(p.pasta, item)
                const { leitura } = item
                const passo = mostra ? passoDoItem(item) : null
                const andamento = passo && situacaoDaLeitura(item)
                const situacao = !passo ? '' : leitura ? leitura.ciclo : `aberto · ${andamento!.texto}`
                const estado = olhar(!novo)
                const resultado = (
                  <Text color={TEMA.suave} tabular size="footnote">
                    <Text color={COR[item.selo]}>{CURTO[item.selo]}</Text>
                    <Text color={TEMA.suave}>{` · ${quando(item.quando)}`}</Text>
                  </Text>
                )
                const linhaCiclo = passo && (compacta ? fileira([
                  ciclo(passo),
                  <Box gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center">
                    {icone(LIVRO, !!andamento?.vivo, 18, 'Livro com lupa')}
                    <Text size="caption" color={leitura ? COR_CICLO[leitura.ciclo] : LARANJA.texto} weight={passo.reaberto ? 'semibold' : 'regular'}>
                      {leitura ? RESUMO_LEITURA[leitura.ciclo] : andamento!.texto.replace(/^(Claude Desktop|VS Code|OpenCode|Claude) (?=lendo)/, '')}
                    </Text>
                  </Box>,
                ]) : (
                  <Box gap={1} flexWrap="wrap" justifyContent="space-between" alignItems="center">
                    {ciclo(passo)}
                    <Box gap={1} flexWrap="nowrap" alignItems="center">
                      {andamento && icone(LIVRO, andamento.vivo, 32, 'Livro com lupa')}
                      {leitura && andamento && <Text size="caption" color={LARANJA.texto}>{andamento.texto}</Text>}
                      <Text size="caption" color={leitura ? COR_CICLO[leitura.ciclo] : LARANJA.texto} weight={passo.reaberto ? 'semibold' : 'regular'}>{situacao}</Text>
                    </Box>
                  </Box>
                ))
                if (soRotulo) return cartao(novo ? AZUL.borda : TEMA.linha, [
                  <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                    <Box gap={1} flexWrap="nowrap" alignItems="center">
                      <Button key={chave(p.pasta, item.nome)} label={`${novo ? '• ' : ''}${item.titulo}`} onPress={abrirItem} />
                      {estado}
                    </Box>
                    {resultado}
                  </Box>,
                  linhaCiclo,
                ])
                return cartao(novo ? AZUL.borda : TEMA.linha,
                  <Button
                    key={chave(p.pasta, item.nome)}
                    plain
                    label={`${item.titulo}${novo ? ' (não visto)' : ' (visto)'} · ${item.selo} · ${situacao && `${situacao} · `}${quando(item.quando)}`}
                    onPress={abrirItem}
                  >
                    <Box flexDirection="column" width="100%">
                      <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                        <Box gap={1} flexWrap="nowrap" alignItems="center">
                          <Box backgroundColor={novo ? AZUL.faixa : TEMA.linha} paddingX={1}>
                            <Text color="#FFFFFF" size="footnote" weight="semibold">{`${novo ? '• ' : ''}${item.titulo}`}</Text>
                          </Box>
                          {estado}
                        </Box>
                        {resultado}
                      </Box>
                      {linhaCiclo}
                    </Box>
                  </Button>,
                )
              })}
            </Box>
          )
        })}
      </Box>
    )

    const cartaoDoHistorico = execucoes.length > 0 && cartao(TEMA.linha, <Box flexDirection="column" gap={compacta ? 0 : 'sm'}>
          {compacta && execucoes.length > HISTORICO_POR_VEZ ? (
            <Box gap={1} flexWrap="nowrap" justifyContent="space-between" alignItems="center">
              {titulo(`HISTÓRICO · ${passada + 1} a ${passada + naTela.length} de ${execucoes.length}`)}
              {juntos([
                passada > 0 && <Button key="historico-novos" label={soRotulo ? undefined : 'Mais novos'} onPress={() => update($, historicoEm, () => passada - HISTORICO_POR_VEZ)}>▴</Button>,
                passada + HISTORICO_POR_VEZ < execucoes.length && <Button key="historico-antigos" label={soRotulo ? undefined : 'Mais antigos'} onPress={() => update($, historicoEm, () => passada + HISTORICO_POR_VEZ)}>▾</Button>,
              ])}
            </Box>
          ) : titulo('HISTÓRICO DE EXECUÇÕES')}
          {naTela.map((vez, i) => {
            const ms = Date.parse(vez.hora)
            const [versao, adendo] = partida(vez.versao)
            const relatorio = todos.find(p => p.pasta === pasta)?.itens.find(r => versaoDe(r.nome) === versaoDe(vez.versao))
            const jaVisto = !!relatorio && lidos[chave(pasta, relatorio.nome)] === relatorio.mtimeMs
            const [sinal, corDoSinal] = sinalDaVez(vez.resultado)
            return (
              <Box gap={1} flexWrap="nowrap" alignItems="center">
                <Box minWidth={5} flexShrink={0}>{relatorio
                  // No VS Code, o link de texto evita o botão azul e deixa a coluna igual à dos outros programas.
                  ? e.surface === 'vscode' ? <tabela.Markdown key={`historico|${i}`} text={`[${versao}](${LINK_EXPLICA})`} onLinkPress={() => abrirRelatorio(pasta, relatorio)} />
                  : <Button key={`historico|${i}`} {...(compacta && !soRotulo && { plain: true as const })} tom={jaVisto ? 'neutro' : 'principal'} label={soRotulo ? undefined : `Abrir o relatório da ${vez.versao} (${jaVisto ? 'visto' : 'não visto'})`} onPress={() => abrirRelatorio(pasta, relatorio)}>{compacta && !soRotulo ? <Text color={AZUL.texto} size="caption" weight="semibold">{versao}</Text> : versao}</Button>
                  : <Text color={AZUL.texto} size="caption">{versao}</Text>}</Box>
                {comAdendo && <Box minWidth={9} flexShrink={0}><Text color={AZUL.texto} size="caption">{adendo}</Text></Box>}
                <Box minWidth={10} flexShrink={0}>{relatorio ? olhar(jaVisto) : <Text color={TEMA.suave} size="caption">sem relatório</Text>}</Box>
                <Box minWidth={10} flexShrink={0} justifyContent="flex-end"><Text color={TEMA.suave} tabular size="caption">{Number.isNaN(ms) ? 'sem hora' : quando(ms)}</Text></Box>
                <Box minWidth={8} flexShrink={0}><Text color={TEMA.suave} mono size="caption">{vez.hash}</Text></Box>
                <Box minWidth={6} flexShrink={0} justifyContent="center"><Text color={TEMA.suave} tabular size="caption">{vezCurta(vez.modo)}</Text></Box>
                {dica(`vez-${i}`, <Text color={corDoSinal} size="caption" wrap="truncate-end">{sinal === '➤' ? sinal : `${sinal} ${comNomeProtegido(vez.resultado, cru)}`}</Text>, comNomeProtegido(vez.resultado, cru))}
              </Box>
            )
          })}
        </Box>)

    const montarTela = (conteudo: RenderChildren[]) => tela([cabecalho, cartaoDosVideos(), ...resto, ...conteudo])
    if (classica) return montarTela([
      ...cartoesDeDecisao, ...quadros, cartaoDaFila, cartaoDoRevezamento(), cardDaVez, cartaoDaSessao,
      todos.length + gerados.length > 0 && filtros, listaDePrompts(naLista), cartaoDosRelatorios, cartaoDoHistorico, caixaDasConfirmacoes,
    ])

    // ---- Skins ----
    // Todas mostram as mesmas decisões, cards e avisos: muda só onde cada coisa fica.
    const naVez = fases.map(f => ({ f, passo: f.passos.findIndex(p => p.estado === 'agora') })).find(x => x.passo > 0)
    const viva: Etapa | undefined = naVez && (naVez.passo === 1 ? 'executar' : 'ler')
    const vivaHa = naVez ? decorrido(naVez.f.desde) : ''
    const rodando = naLista.filter(p => emExecucao(p) && !acoesDaLista(p) && !acaoDeRecomecar(p))
    type Linha = { titulo: string; quando: number; pasta?: string; item?: Item; novo?: boolean; resultado?: string }
    const todosOsItens = todos.flatMap(p => p.itens.map(item => ({ pasta: p.pasta, item })))
    const comRelatorio = new Set(todosOsItens.map(l => versaoDe(l.item.nome)))
    const naData = (titulo: string, ms: number) => padrao || (vale(ms) && bate(titulo))
    const linhas: Linha[] = [
      ...todosOsItens.map(({ pasta, item }) => ({ titulo: item.titulo, quando: item.quando, pasta, item, novo: lidos[chave(pasta, item.nome)] !== item.mtimeMs })),
      // Execução sem relatório também conta; de cada versão, só a última tentativa.
      ...new Map(vezes.filter(v => !comRelatorio.has(versaoDe(v.versao)) && !rodando.some(p => versaoDe(p.nome) === versaoDe(v.versao)))
        .map(v => [v.versao, { titulo: v.versao, quando: Date.parse(v.hora) || 0, resultado: v.resultado }])).values(),
    ].filter(l => naData(l.titulo, l.quando)).sort((a, b) => b.quando - a.quando)
    const visiveis = padrao ? linhas.slice(0, NA_LISTA) : linhas
    const naoVistas = visiveis.flatMap(l => (l.item && l.novo ? [{ pasta: l.pasta!, item: l.item }] : []))
    const outrosPrompts = naLista.filter(p => !rodando.includes(p) && !(p.estado === 'executado' && !trocado(p) && comRelatorio.has(versaoDe(p.nome))))
    const abertosAgora = doPeriodo.flatMap(p => p.itens).filter(emAberto)
    const novasNoPeriodo = contarNovos(doPeriodo, lidos).length

    const buscaAberta = await read($, buscando)
    const barra = (nome: string) => [
      fileira([
        juntos([titulo(nome), !padrao && <Text color={linhas.length + outrosPrompts.length ? VERDE.texto : AMARELO} size="caption">{linhas.length + outrosPrompts.length === 0 ? 'nada encontrado' : linhas.length + outrosPrompts.length === 1 ? '1 encontrado' : `${linhas.length + outrosPrompts.length} encontrados`}</Text>,
          parado && miudo('pausado', AMARELO)]),
        juntos([
          naoVistas.length > 0 && <Button key="marcar-tudo" label={soRotulo ? undefined : 'Marcar tudo como visto'} onPress={() => marcarTudo($, naoVistas)}>{`Marcar ${naoVistas.length} como ${naoVistas.length === 1 ? 'visto' : 'vistos'}`}</Button>,
          padrao && <Button key="buscar" onPress={() => update($, buscando, v => !v)}>{buscaAberta ? 'Fechar busca' : 'Buscar'}</Button>,
          padrao && linhas.length > visiveis.length && <Button key="anteriores" onPress={() => update($, periodo, () => 'todas')}>{`Todas (+${linhas.length - visiveis.length})`}</Button>,
        ]),
      ]),
      (buscaAberta || !padrao) && filtros,
    ]
    const recados = [
      erro === '' && todos.length === 0 && verificado === 0 && miudo('Este chat não está na pasta de um projeto.'),
      ...todos.flatMap(p => [p.situacao === 'ausente' && miudo('sem a pasta relatorios_execucoes'), ...avisosDoProjeto(p, p.itens.filter(emAberto).length)]),
      visiveis.length + rodando.length === 0 && miudo(padrao ? 'nenhum relatório' : 'nada encontrado'),
    ]

    const nomeDaLinha = (l: Linha, letra: 'footnote' | 'caption' = 'footnote') => {
      if (!l.item) return <Text color={AZUL.texto} size={letra} weight="semibold">{l.titulo}</Text>
      const abrirEsta = () => abrirRelatorio(l.pasta!, l.item!)
      const key = `linha|${l.item.nome}`
      // No VS Code, o link de texto evita o botão azul.
      if (e.surface === 'vscode') return <tabela.Markdown key={key} text={`[${l.titulo}](${LINK_EXPLICA})`} onLinkPress={abrirEsta} />
      if (soRotulo) return <Button key={key} onPress={abrirEsta}>{l.titulo}</Button>
      return <Button key={key} plain label={`Abrir o relatório da ${l.titulo} (${l.novo ? 'não visto' : 'visto'})`} onPress={abrirEsta}><Text color={AZUL.texto} size={letra} weight="semibold">{l.titulo}</Text></Button>
    }
    const pastilha = (fundo: string, cor: string, texto: string) => (
      <Box flexShrink={0} borderStyle="round" borderColor={fundo} backgroundColor={fundo} paddingX={0.5} paddingY={0}><Text color={cor} size="caption" weight="semibold">{texto}</Text></Box>
    )
    const resultadoDa = (l: Linha) => {
      if (l.item) return pastilha(...SELO_TESTES[l.item.selo])
      const [sinal, cor] = sinalDaVez(l.resultado!)
      const dito = comNomeProtegido(l.resultado!, cru)
      return dica(`linha-${l.titulo}`, <Text color={cor} size="caption" wrap="truncate-end">{`${sinal} ${dito}`}</Text>, dito)
    }
    const leituraDa = (l: Linha) => {
      if (!mostra || !l.item || l.item.leitura === undefined) return null
      const { leitura } = l.item
      return <Text size="caption" color={leitura ? COR_CICLO[leitura.ciclo] : LARANJA.texto} wrap="truncate-end">{leitura ? RESUMO_LEITURA[leitura.ciclo] : situacaoDaLeitura(l.item)!.texto}</Text>
    }
    const pontoNovo = (l: Linha) => <Box width={1} flexShrink={0}>{l.novo && <Text color={AMARELO} size="caption">●</Text>}</Box>
    const hora = (l: Linha) => <Text color={TEMA.suave} tabular size="caption">{l.quando ? quando(l.quando) : 'sem hora'}</Text>

    // Uma linha por versão: nome, hora, testes, leitura e o ponto do que ainda não foi visto.
    const linhaRodando = (p: Prompt) => (
      <Box gap={1} flexWrap="nowrap" alignItems="center">
        <Box minWidth={9} flexShrink={0}><Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text></Box>
        {selo(p)}
        {execucaoDoPrompt(p)}
      </Box>
    )
    const listaSimples = () => [
      ...rodando.map(linhaRodando),
      ...visiveis.map(l => (
        <Box gap={1} flexWrap="nowrap" alignItems="center">
          <Box minWidth={9} flexShrink={0}>{nomeDaLinha(l)}</Box>
          <Box minWidth={7} flexShrink={0}>{hora(l)}</Box>
          {resultadoDa(l)}
          <Box flexGrow={1} flexShrink={1} minWidth={0} justifyContent="flex-end">{leituraDa(l)}</Box>
          {pontoNovo(l)}
        </Box>
      )),
    ]

    const quadrosParados = fases.flatMap((f, i) => (f === naVez?.f ? [] : [quadros[i]]))
    // Nas skins enxutas, a fase que só espera vira uma frase.
    const fasesEmFrase = fases.filter(f => f !== naVez?.f).map(f => miudo(f.frase, f.tom === 'alerta' ? VERMELHO.texto : f.tom === 'fechado' ? VERDE.texto : f.tom === 'leitura' ? LARANJA.texto : AZUL.texto))
    const emFrase = fasesEmFrase.length > 0 && cartao(TEMA.linha, fasesEmFrase)
    const sessaoEmLinha = [semSessao, ...(minhas ?? []).map(sessaoNumaLinha)]
    const revezando = pasta !== '' && (reveza.ligado || reveza.ilegivel)
    const agoraEm = naVez && fileira([frase(`${naVez.f.titulo} ${naVez.passo === 1 ? 'em execução' : 'em leitura'}`), miudo(`há ${vivaHa}`)])

    if (skinAtual === 'A') return montarTela([
      ...cartoesDeDecisao, ...quadros, cartaoDaFila,
      revezando ? cartaoDoRevezamento(undefined, undefined, sessaoEmLinha) : cartao(TEMA.linha, sessaoEmLinha),
      cardDaVez, listaDePrompts(outrosPrompts),
      cartao(TEMA.linha, [barra('EXECUÇÕES'), recados, listaSimples()]),
      caixaDasConfirmacoes,
    ])

    if (skinAtual === 'B') {
      const confirmadas = daqui.pasta === pasta ? daqui.respondidas : []
      const abas: [string, string][] = [
        ['execucoes', `Execuções${novasNoPeriodo ? ` (${novasNoPeriodo})` : ''}`], ['prompts', `Prompts${outrosPrompts.length ? ` (${outrosPrompts.length})` : ''}`],
        ['confirmacoes', `Confirmações${confirmadas.length ? ` (${confirmadas.length})` : ''}`], ['sessao', 'Sessão'],
      ]
      const aba = await read($, abaDaTela)
      return montarTela([
        ...cartoesDeDecisao, ...quadrosParados, cartaoDaFila,
        revezando ? cartaoDoRevezamento(viva, agoraEm) : agoraEm && cartao(AZUL.borda, agoraEm),
        cardDaVez,
        cartao(TEMA.linha, <Box key="abas" columnGap={0.5} rowGap={RENTE} flexWrap="wrap" alignItems="center">
          {abas.map(([id, nome]) => <Button key={`aba-${id}`} variant={id === aba ? 'primary' : undefined} label={soRotulo ? undefined : `${nome}${id === aba ? ' (escolhido)' : ''}`} onPress={() => update($, abaDaTela, () => id)}>{`${soRotulo && id === aba ? '✓ ' : ''}${nome}`}</Button>)}
        </Box>),
        aba === 'prompts' ? listaDePrompts(outrosPrompts) || cartao(TEMA.linha, miudo('nenhum prompt esperando'))
          : aba === 'confirmacoes' ? cartao(TEMA.linha, confirmadas.length ? confirmadas.map(confirmacao) : miudo('nenhuma confirmação'))
          : aba === 'sessao' ? cartao(TEMA.linha, sessaoEmLinha)
          : cartao(TEMA.linha, [barra('EXECUÇÕES'), recados, listaSimples()]),
      ])
    }

    if (skinAtual === 'D') {
      const fichaDe = (titulo: RenderChildren, resto: RenderChildren, borda = TEMA.linha) => (
        <Box flexDirection="column" borderStyle="round" borderColor={borda} backgroundColor={TEMA.cartao} paddingX={0.5} paddingY={RENTE}>{titulo}{resto}</Box>
      )
      const nome = (texto: string) => <Text color={AZUL.texto} size="footnote" weight="semibold">{texto}</Text>
      const criados = outrosPrompts.filter(p => !encerrados.includes(p) && !emExecucao(p))
      const executando = gerados.filter(p => naLista.includes(p) && emExecucao(p))
      const resta = (n: number) => n > 3 && miudo(`e mais ${n - 3}`)
      const dentro: Record<Etapa, [number, RenderChildren, string]> = {
        criar: [criados.length, [...criados.slice(0, 3).map(p => fichaDe(nome(p.titulo), selo(p))), resta(criados.length)], 'nenhum prompt'],
        executar: [executando.length, [...executando.slice(0, 3).map(p => fichaDe(nome(p.titulo), execucaoDoPrompt(p) ?? selo(p), AZUL.borda)), resta(executando.length)], 'nada rodando'],
        ler: [abertosAgora.length, [...abertosAgora.slice(0, 3).map(i => fichaDe(nome(i.titulo), miudo(situacaoDaLeitura(i)!.texto, LARANJA.texto))), resta(abertosAgora.length)], 'nada para ler'],
      }
      return montarTela([
        ...cartoesDeDecisao, cartaoDaFila, emFrase,
        <Box key="colunas" gap={0.5} flexWrap="nowrap" alignItems="stretch">
          {QUEM_FAZ.map(([etapa, rotulo, sinal, tom, figura]) => (
            <Box key={`coluna|${etapa}`} flexDirection="column" width="33%" flexGrow={1} flexShrink={1} minWidth={0} borderStyle="round" borderColor={viva === etapa ? BRANCO : tom.borda} backgroundColor={TEMA.fundo} padding={0}>
              <Box flexDirection="column" backgroundColor={tom.fundo} paddingX={0.75} paddingY={RENTE}>
                <Box gap={0.5} flexWrap="nowrap" alignItems="center">
                  {Svg ? <Box flexShrink={0}><Svg source={figura} alt={rotulo} width={14} height={14} /></Box> : <Text color={tom.texto} size="caption">{sinal}</Text>}
                  <Text color={tom.texto} size="caption" weight="semibold">{`${rotulo} · ${dentro[etapa][0]}`}</Text>
                </Box>
                {reveza.ligado && <Text color={TEMA.texto} weight="semibold" wrap="truncate-end">{cru(reveza.modelos?.[etapa]?.nome ?? reveza[etapa] ?? '')}</Text>}
                {reveza.ligado && reveza.modelos?.[etapa] && <Text color={TEMA.suave} size="caption" wrap="truncate-end">{reveza[etapa]}</Text>}
              </Box>
              <Box flexDirection="column" gap={RENTE} padding={0.5}>{dentro[etapa][0] ? dentro[etapa][1] : miudo(dentro[etapa][2])}</Box>
            </Box>
          ))}
        </Box>,
        reveza.ilegivel && cartaoDoRevezamento(),
        naoCombinam.length > 0 && cartao(AMARELO, [naoCombinam.map(texto => miudo(texto, AMARELO)), <Box flexWrap="nowrap">{trocar()}</Box>]),
        criando !== '' && cartao(TEMA.linha, fileira([miudo(ESTA_CRIANDO(reveza)), voltarAoDoChat()])),
        cardDaVez,
        // O que já está numa coluna só volta aqui quando há um botão para ele.
        listaDePrompts(outrosPrompts.filter(p => !(criados.includes(p) || executando.includes(p)) || acoesDaLista(p) || acaoDeRecomecar(p) || decidirAgora(p))),
        cartao(TEMA.linha, [
          barra('CONCLUÍDAS'), recados,
          <Box columnGap={0.5} rowGap={RENTE} flexWrap="wrap" alignItems="center">
            {visiveis.map(l => {
              const [fundo, cor, dito] = l.item ? SELO_TESTES[l.item.selo] : [TEMA.linha, sinalDaVez(l.resultado!)[1], `${sinalDaVez(l.resultado!)[0]} sem relatório`]
              return <Box gap={0.5} flexWrap="nowrap" flexShrink={0} alignItems="center" borderStyle="round" borderColor={fundo} backgroundColor={TEMA.fundo} paddingX={0.5} paddingY={0}>
                <Text color={cor} size="caption" weight="semibold">{l.item && l.item.selo !== 'sem número de teste' ? dito.split(' ')[0]! : dito}</Text>{nomeDaLinha(l, 'caption')}{hora(l)}{l.novo && <Text color={AMARELO} size="caption">●</Text>}
              </Box>
            })}
          </Box>,
        ]),
        cartao(TEMA.linha, sessaoEmLinha),
        caixaDasConfirmacoes,
      ])
    }

    if (skinAtual === 'E') {
      const ultima = linhas[0]
      const [versaoDoAnel, adendoDoAnel] = partida(naVez?.f.titulo ?? ultima?.titulo ?? '—')
      const corDoAnel = naVez ? (viva === 'ler' ? LARANJA.borda : AZUL.borda) : ultima?.item?.selo === 'falhas conhecidas' ? AMARELO : VERDE.texto
      const quem = viva && reveza.ligado ? reveza.modelos?.[viva]?.nome : undefined
      const abertas = await read($, secoesAbertas)
      const confirmadas = daqui.pasta === pasta ? daqui.respondidas : []
      const secao = (id: string, nome: string, resumo: string, conteudo: RenderChildren, conta = '') => {
        const aberta = abertas.includes(id)
        const alternar = () => update($, secoesAbertas, s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]))
        return cartao(TEMA.linha, [
          soRotulo ? fileira([<Button key={`secao|${id}`} onPress={alternar}>{`${aberta ? '▾' : '▸'} ${nome}`}</Button>, conta !== '' && miudo(conta, AMARELO), miudo(resumo)])
            : <Button key={`secao|${id}`} plain label={`${aberta ? 'Fechar' : 'Abrir'} ${nome}`} onPress={alternar}>
              <Box gap={1} width="100%" flexWrap="nowrap" justifyContent="space-between" alignItems="center">
                <Box gap={1} flexWrap="nowrap" flexShrink={0} alignItems="center"><Text color={TEMA.texto} size="footnote" weight="semibold">{nome}</Text>{conta !== '' && pastilha(AMARELO, TEMA.fundo, conta)}</Box>
                <Box gap={1} flexWrap="nowrap" flexShrink={1} minWidth={0} alignItems="center"><Text color={TEMA.suave} size="caption" wrap="truncate-end">{resumo}</Text><Text color={AZUL.texto} size="caption">{aberta ? '▾' : '▸'}</Text></Box>
              </Box>
            </Button>,
          aberta && conteudo,
        ])
      }
      return montarTela([
        cartao(naVez ? corDoAnel : TEMA.linha, <Box key="foco" gap={1} flexWrap="nowrap" alignItems="center">
          {Desenho && <Box flexShrink={0}><Desenho source={anel(versaoDoAnel, adendoDoAnel, naVez ? (naVez.passo + 1) / 3 : ultima ? 1 : 0, corDoAnel)} alt={naVez?.f.titulo ?? ultima?.titulo ?? ''} width={88} height={88} /></Box>}
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} gap={RENTE}>
            <Text color={TEMA.texto} weight="semibold">{naVez ? naVez.f.frase : 'Nada rodando agora'}</Text>
            <Text color={TEMA.suave} size="caption">{naVez ? [`etapa ${naVez.passo + 1} de 3`, quem ? cru(quem) : '', `há ${vivaHa}`].filter(Boolean).join(' · ') : ultima ? `última: ${ultima.titulo} · ${ultima.quando ? quando(ultima.quando) : 'sem hora'}` : 'nenhum relatório'}</Text>
            {!naVez && ultima?.item && <Box flexWrap="nowrap">{resultadoDa(ultima)}</Box>}
          </Box>
        </Box>, '#15203D'),
        ...cartoesDeDecisao, emFrase, cartaoDaFila, cartaoDoRevezamento(viva), cardDaVez,
        secao('execucoes', 'Execuções', ultima ? `última: ${ultima.titulo}` : 'nenhum relatório', [barra('EXECUÇÕES'), recados, listaSimples()], novasNoPeriodo === 0 ? '' : novasNoPeriodo === 1 ? '1 não visto' : `${novasNoPeriodo} não vistos`),
        secao('prompts', 'Prompts', outrosPrompts.length === 0 ? 'nenhum prompt esperando' : outrosPrompts.slice(0, 3).map(p => p.titulo).join(', '), listaDePrompts(outrosPrompts) || null, outrosPrompts.length ? `${outrosPrompts.length}` : ''),
        confirmadas.length > 0 && secao('confirmacoes', 'Confirmações', `${confirmadas.length}`, confirmadas.map(confirmacao)),
        secao('sessao', 'Sessão', minhas?.[0]?.programa ?? 'Nenhuma sessão aberta.', sessaoEmLinha),
      ])
    }

    // C, a padrão: números no topo e a linha do tempo.
    const itensDoPeriodo = doPeriodo.flatMap(p => p.itens)
    const numeros: [number, string, string][] = [
      [gerados.filter(emExecucao).length, 'em andamento', AZUL.texto], [novasNoPeriodo, 'para você ver', AMARELO],
      [itensDoPeriodo.filter(i => i.selo === 'testes ok').length, 'testes ok', VERDE.texto], [itensDoPeriodo.filter(i => i.selo === 'falhas conhecidas').length, 'com falhas', LARANJA.texto],
    ]
    const CAMINHO = [['Prompt', BLOCOS.Áudio], ['Execução', BLOCOS.Execução], ['Leitura', BLOCOS.Leitura]] as const
    const caminho = (passo: PassoDoCiclo) => soRotulo || !Desenho ? ciclo(passo) : (
      <Box gap={RENTE} flexWrap="nowrap" flexShrink={0} alignItems="center">
        {CAMINHO.slice(0, mostra ? 3 : 2).map(([nome, tom], i) => (
          i === 0 && passo.semPrompt ? pastilha(TEMA.fundo, TEMA.suave, 'sem prompt')
            : i > passo.atual ? pastilha(TEMA.fundo, TEMA.suave, `○ ${nome}`)
            : i === passo.atual && passo.reaberto ? pastilha(VERMELHO.faixa, BRANCO, `✗ ${nome}`)
            : pastilha(tom.fundo, tom.texto, `${i < passo.atual ? '✓' : '●'} ${nome}`)
        ))}
      </Box>
    )
    const quantas = rodando.length + visiveis.length
    const marco = (pos: number, cor: string, nome: RenderChildren, embaixo: RenderChildren, meio: RenderChildren, fim: RenderChildren) => (
      <Box gap={0.5} flexWrap="nowrap" alignItems="center">
        <Box flexShrink={0}>{Desenho && !soRotulo ? <Desenho source={pontoDaLinha(cor, pos === 0, pos === quantas - 1)} alt="" width={14} height={38} /> : <Text color={cor} size="caption">●</Text>}</Box>
        <Box flexDirection="column" minWidth={7} flexShrink={0}>{nome}{embaixo}</Box>
        {meio}
        <Box gap={0.5} flexGrow={1} flexShrink={1} minWidth={0} flexWrap="nowrap" justifyContent="flex-end" alignItems="center">{fim}</Box>
      </Box>
    )
    return montarTela([
      ...cartoesDeDecisao, emFrase, cartaoDaFila, cartaoDoRevezamento(viva), cardDaVez,
      <Box key="numeros" gap={0.5} flexWrap="nowrap" alignItems="stretch">
        {numeros.map(([n, nome, cor]) => (
          <Box key={`numero|${nome}`} flexDirection="column" width="25%" flexGrow={1} flexShrink={1} minWidth={0} borderStyle="round" borderColor={n ? cor : TEMA.linha} backgroundColor={TEMA.cartao} paddingX={0.75} paddingY={RENTE}>
            <Text color={n ? cor : TEMA.suave} size="heading" weight="semibold" tabular>{`${n}`}</Text>
            <Text color={TEMA.suave} size="caption" wrap="truncate-end">{nome}</Text>
          </Box>
        ))}
      </Box>,
      listaDePrompts(outrosPrompts),
      cartao(TEMA.linha, [
        barra('LINHA DO TEMPO'), recados,
        ...rodando.map((p, i) => marco(i, AZUL.borda, <Text color={AZUL.texto} size="footnote" weight="semibold">{p.titulo}</Text>, miudo('agora'), caminho({ atual: 1 }), execucaoDoPrompt(p) ?? selo(p))),
        ...visiveis.map((l, i) => marco(rodando.length + i, !l.item ? TEMA.suave : l.item.selo === 'testes ok' ? '#22C55E' : l.item.selo === 'falhas conhecidas' ? '#FACC15' : TEMA.suave,
          nomeDaLinha(l), hora(l), l.item && caminho(passoDoItem(l.item) ?? { atual: 2 }), [l.novo && <Text color={AMARELO} size="caption">●</Text>, resultadoDa(l)])),
      ]),
      cartao(TEMA.linha, sessaoEmLinha),
      caixaDasConfirmacoes,
    ])
  })
}
