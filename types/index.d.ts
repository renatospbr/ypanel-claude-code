export type Selo = 'testes ok' | 'falhas conhecidas' | 'sem número de teste'
// Só o Claude Desktop fecha ou reabre um ciclo; não tem relação com o "visto" do usuário.
export type Ciclo = 'fechado ✔' | 'fechado ⚠' | 'reaberto ✗' | 'fechado ?'
// quando: horário da linha 2; 0 se ela não trouxer um.
export type Leitura = { mtimeMs: number; ciclo: Ciclo; quando: number; quem?: string }
export type Item = {
  nome: string
  mtimeMs: number
  selo: Selo
  titulo: string
  // Hora da execução no INDEX.md; sem ela, a de alteração do arquivo.
  quando: number
  commits: string
  detalhe: string
  // null: ainda sem leitura (ciclo aberto); ausente: as leituras não foram verificadas.
  leitura?: Leitura | null
  semPrompt?: boolean
}
export type Projeto = {
  rotulo: string
  pasta: string
  situacao: 'ok' | 'ausente' | 'erro'
  detalhe: string
  verificadoEm: number
  itens: Item[]
  // null: não verificadas; '': verificadas; outro texto: o motivo da falha.
  leituras: string | null
}
export type Painel = { erro: string; projetos: Projeto[] }
export type Sessao = {
  id: string
  projeto: string
  titulo: string
  programa: string
  situacao: 'trabalhando' | 'esperando você' | 'parada' | 'desconhecida'
  desde: number
}
// O que fica em relatorios_execucoes\prompts\.estado\<versão>.json.
export type Gravado = 'gerado' | 'aprovado' | 'aprovado (todos)' | 'aprovado (um a um)' | 'executando' | 'executando automaticamente' | 'descartado'
// manual: só o clique executa, porque a contagem foi cancelada ou é a cópia de um nome fora do padrão. hash: 8 primeiros caracteres.
// Como o usuário liberou o envio, quando a confirmação está ligada.
export type Escolha = 'todos' | 'um a um'
// escolha e escolhida: a decisão e a hora dela. lote e fila: enviado pela fila de prompts; o lote é a hora em que ela começou e a fila é a posição ("2/3").
// por: o programa que enviou o prompt; ausente nos registros antigos.
export type Programa = 'Claude Desktop' | 'VS Code' | 'OpenCode'
// Quem cria, quem executa e quem lê neste projeto. automatica e desde: a leitura automática do OpenCode, só enquanto o modo vale.
export type Etapa = 'criar' | 'executar' | 'ler'
// fornecedor: só nos do OpenCode, onde os nomes se repetem. Etapa sem modelo: o que o chat estiver usando.
export type Modelo = { id: string; fornecedor?: string; nome: string }
export type Combinacao = { criar: Programa; executar: Programa; ler: Programa; modelos?: Partial<Record<Etapa, Modelo>> }
export type Favorito = Combinacao & { id: string; nome: string }
// O formulário "Montar outra combinação". id: o favorito em edição. aberta: o seletor aberto, como "criar|modelo".
export type Montagem = Combinacao & { id: string; nome: string; aberta: string; procura: string; removendo: boolean }
// favorito: de onde vieram as escolhas. O projeto guarda a cópia delas.
export type Revezamento = Partial<Combinacao> & { ligado: boolean; favorito?: { id: string; nome: string }; automatica?: boolean; desde?: number; ilegivel?: true }
// vez: chegou a hora dela, mas ninguém começou.
export type Fase = { nome: string; quem: string; estado: 'feita' | 'agora' | 'vez' | 'falta' | 'alerta' }
export type Fases = { titulo: string; frase: string; tom: 'execucao' | 'leitura' | 'fechado' | 'alerta'; desde: number; passos: Fase[] }
// Falta abrir um programa para a próxima etapa. fala: '' enquanto a voz espera.
export type Pedido = { id: string; etapa: 'ler' | 'executar'; nome: string; texto: string; fala: string; suave: boolean; som: string }
// chat e nomeDoChat: quem reservou ou recebeu. reserva: ainda não enviado. enviado: a hora do envio. visto: a hora da descoberta. conteudo: o hash do texto sem a etiqueta e sem a própria versão.
export type Registro = { estado: Gravado; hora: string; hash: string; manual?: true; lote?: string; fila?: string; escolha?: Escolha; escolhida?: string; por?: Programa; modelo?: string; chat?: string; nomeDoChat?: string; reserva?: string; enviado?: string; visto?: string; conteudo?: string; falhou?: true }
// repetida: já executada, ou já enviada por outro arquivo. trocada: mesma versão com outro conteúdo. copia: o conteúdo de outra versão. parou: já enviada, sem a linha no INDEX.md.
export type Bloqueio = { regra: 'repetida' | 'trocada' | 'copia' | 'parou'; executada: boolean; de: string; quando: number; chat?: string; por?: Programa }
// hora: quando ligou o automático. sinal: a última vez que deu sinal de vida.
export type NaTrava = { id: string; nome: string; programa: string; hora: number; sinal: number; assumiu?: number }
// passar: a vez muda quando a execução terminar.
export type Trava = { ligada: boolean; ativo: NaTrava | null; espera: NaTrava[]; passar?: true; ilegivel?: true }
export type EstadoPrompt = Gravado | 'executado' | 'sumiu' | 'alterado' | 'inválido' | 'antigo' | 'do OpenCode'
export type Prompt = {
  nome: string
  titulo: string
  projeto: string
  // A etiqueta é de outro programa.
  deOutro?: boolean
  // O programa que a etiqueta pede; ausente em prompt inválido.
  para?: 'opencode' | 'claude'
  // O modelo escrito na etiqueta.
  pede?: string
  // A etiqueta não combina com quem executa no Modo Revezamento: não sai sozinho.
  naoCombina?: string
  existe: boolean
  tamanho: number
  mtimeMs: number
  // SHA-256 completo; a tela mostra só 8 caracteres.
  sha: string
  // Por que é inválido; '' quando não é.
  motivo: string
  // Hora do relatório de mesmo nome; 0 enquanto não existe.
  relatorio?: number
  // Mesmo hash em duas leituras seguidas.
  estavel: boolean
  // O registro em .estado não abre e foi mexido há menos de 2 minutos: ninguém envia no projeto.
  gravando?: true
  registro: Registro | null
  estado: EstadoPrompt
  conteudo: string
  bloqueio?: Bloqueio
}
export type Execucao = { hora: string; versao: string; hash: string; modo: string; resultado: string }
// leitura_em_andamento.json: gravado pelo painel do Claude ao pedir a leitura.
// ilegivel: o arquivo ainda não abre; não se sabe a versão.
export type Lendo = { versao: string; inicio: number; mtimeMs: number; chat?: string; por?: Programa; ilegivel?: true } | null
export type Prompts = { pasta: string; erro: string; itens: Prompt[]; historico: Execucao[]; lendo: Lendo }
// O automático deste chat no projeto; null: desligado. aqui: a vez é deste chat; ligado sem ela, fica em espera.
// semConfirmacao: a hora em que "Processar sem confirmação" foi ligada; ausente, desligada.
export type Automatico = { aqui: boolean; pausado: boolean; semConfirmacao?: number } | null
// A fila que este chat está contando (falta > 0) ou enviando agora; o andamento depois disso vem do disco.
export type Lote = { id: string; auto: boolean; itens: Prompt[]; falta: number } | null
// Um a um: a posição e se o prompt dela está sendo entregue ('indo') ou executando ('sim').
export type UmAUm = { id: string; itens: Prompt[]; pos: number; envio: '' | 'indo' | 'sim' } | null
export type Pergunta = { acao: 'todos' | 'descartar'; itens: Prompt[] } | null
export type Contagem = { nome: string; sha: string; falta: number } | null
// Leituras já pedidas a um chat: o mtime do relatório, a hora do último pedido e quantos já foram.
export type Pedidas = Record<string, { mtimeMs: number; hora: number; vezes?: number; chat?: string }>
// Problema que a pessoa precisa ver; fica no painel até ela dispensar. O mesmo id não se repete.
// texto: uma frase curta; detalhe: o motivo e o que fazer.
// falta: o Windows não tem voz no idioma, e a faixa ensina a instalar; gravada: enquanto isso, fala a gravação.
export type Alerta = { id: string; texto: string; detalhe: string; voz?: 'falta' | 'gravada' }
export type Aberto = { pasta: string; nome: string } | null

// Uma decisão que espera a pessoa. resposta: preenchida no déjà vu; onde é o relatório que resolveu ou o chat em que a pessoa clicou.
export type Decisao = {
  codigo: string; pergunta: string; opcoes: string[]; nome: string; titulo: string; leitura: boolean; quando: number
  resposta?: { texto: string; quando: number; onde: string; chat: boolean }
}
// Uma decisão já confirmada, para todos os programas mostrarem. como: digitada no chat ou clicada no painel.
export type Respondida = { codigo: string; opcao: string; quando: number; chat: string; por?: string; como?: 'chat' | 'painel' }

declare module 'claude-code' {
  interface PluginState {
    'ypanel-claude-code': {
      painel: Shaped<Painel>
      sessoes: Shaped<Sessao[] | null>
      vistos: Shaped<Record<string, number>>
      avisar: Shaped<boolean>
      mostrarLeitura: Shaped<boolean>
      soAbertos: Shaped<boolean>
      pausado: Shaped<boolean>
      busca: Shaped<string>
      periodo: Shaped<string>
      controles: Shaped<boolean>
      videosAbertos: Shaped<boolean>
      compacto: Shaped<boolean>
      gruposFechados: Shaped<string[]>
      explicando: Shaped<string>
      historicoEm: Shaped<number>
      versao: Shaped<string>
      exibindo: Shaped<Record<string, number>>
      leitorAuto: Shaped<'' | 'aqui'>
      quemLe: Shaped<'claude' | 'opencode'>
      semLeitor: Shaped<boolean>
      paradas: Shaped<{ id: string; texto: string; fala: string; som: string }[]>
      pedidosAbrir: Shaped<Pedido[]>
      pedidas: Shaped<Pedidas>
      aberto: Shaped<Aberto>
      prompts: Shaped<Prompts>
      pedirPermissao: Shaped<boolean>
      avisosCards: Shaped<boolean>
      voz: Shaped<boolean>
      repetir: Shaped<boolean>
      vozGravada: Shaped<boolean>
      audio: Shaped<{ quem: 'feminina' | 'masculina'; ritmo: 'calmo' | 'normal' | 'rapido' }>
      idioma: Shaped<{ escolha: 'windows' | 'pt' | 'en' | 'es'; windows: 'pt' | 'en' | 'es' }>
      skin: Shaped<'classica' | 'A' | 'B' | 'C' | 'D' | 'E'>
      escolhendoSkin: Shaped<boolean>
      abaDaTela: Shaped<string>
      secoesAbertas: Shaped<string[]>
      buscando: Shaped<boolean>
      recemConfirmadas: Shaped<string[]>
      verConfirmacoes: Shaped<boolean>
      backup: Shaped<{ estado: 'em dia' | 'conferindo' | 'parado' | 'desligada'; falhas: number; envio: { fase: 'enviando' | 'feito'; arquivos: number; arquivo: string; parte: number | null } | null; escolhido: string; nome: string; lista: { serie: string; nome: string; letra: string; aparelho: string; livre: number; total: number; impede: string }[] } | null>
      escolhendoIdioma: Shaped<boolean>
      automatico: Shaped<Automatico>
      trava: Shaped<Trava>
      revezamento: Shaped<Revezamento>
      montagem: Shaped<Montagem>
      favoritos: Shaped<{ lista: Favorito[]; ilegivel?: true }>
      doOpenCode: Shaped<Modelo[]>
      criandoCom: Shaped<string>
      contagem: Shaped<Contagem>
      confirmando: Shaped<string>
      filaPrompts: Shaped<boolean>
      lote: Shaped<Lote>
      pulso: Shaped<number>
      apagado: Shaped<boolean>
      clicado: Shaped<string>
      confirmarAntes: Shaped<boolean>
      desligandoConfirma: Shaped<boolean>
      umAUm: Shaped<UmAUm>
      pergunta: Shaped<Pergunta>
      confirmaFila: Shaped<Prompt[]>
      avisoFila: Shaped<string>
      adiados: Shaped<string[]>
      ligando: Shaped<boolean>
      semEnvio: Shaped<string>
      brilho: Shaped<number>
      mostrarVscode: Shaped<boolean>
      animacoes: Shaped<boolean>
      reduzido: Shaped<boolean>
      commitAuto: Shaped<boolean>
      alertas: Shaped<Alerta[]>
      projetoNovo: Shaped<string>
      semPasta: Shaped<string>
      // As decisões que esperam a pessoa neste projeto, e as perguntas repetidas.
      decisoes: Shaped<{ pasta: string; lista: Decisao[]; respondidas: Respondida[]; vizinhas: { raiz: string; decisao: Decisao }[]; confirmadas: Respondida[] }>
      citados: Shaped<string[]>
      concluidas: Shaped<Record<string, number>>
    }
  }
}
