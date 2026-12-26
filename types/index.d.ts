export type Selo = 'testes ok' | 'falhas conhecidas' | 'sem número de teste'
// Só o Claude Desktop fecha ou reabre um ciclo; não tem relação com o "visto" do usuário.
export type Ciclo = 'fechado ✔' | 'fechado ⚠' | 'reaberto ✗' | 'fechado ?'
// quando: horário da linha 2; 0 se ela não trouxer um.
export type Leitura = { mtimeMs: number; ciclo: Ciclo; quando: number }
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
// manual: a contagem do automático foi cancelada; só o clique executa. hash: 8 primeiros caracteres.
// Como o usuário liberou o envio, quando a confirmação está ligada.
export type Escolha = 'todos' | 'um a um'
// escolha e escolhida: a decisão e a hora dela. lote e fila: enviado pela fila de prompts; o lote é a hora em que ela começou e a fila é a posição ("2/3").
export type Registro = { estado: Gravado; hora: string; hash: string; manual?: true; lote?: string; fila?: string; escolha?: Escolha; escolhida?: string }
export type EstadoPrompt = Gravado | 'executado' | 'sumiu' | 'alterado' | 'inválido' | 'antigo'
export type Prompt = {
  nome: string
  titulo: string
  projeto: string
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
  registro: Registro | null
  estado: EstadoPrompt
}
export type Execucao = { hora: string; versao: string; hash: string; modo: string; resultado: string }
// O Claude Desktop grava leitura_em_andamento.json ao começar a ler e apaga ao terminar.
export type Lendo = { versao: string; inicio: number; mtimeMs: number } | null
export type Prompts = { pasta: string; erro: string; itens: Prompt[]; historico: Execucao[]; lendo: Lendo }
// O automático do projeto deste chat; null: modo manual. aqui: foi ligado neste chat.
export type Automatico = { aqui: boolean; pausado: boolean } | null
// A fila que este chat está contando (falta > 0) ou enviando agora; o andamento depois disso vem do disco.
export type Lote = { id: string; auto: boolean; itens: Prompt[]; falta: number } | null
// Um a um: a posição e se o prompt dela está sendo entregue ('indo') ou executando ('sim').
export type UmAUm = { id: string; itens: Prompt[]; pos: number; envio: '' | 'indo' | 'sim' } | null
export type Pergunta = { acao: 'todos' | 'descartar'; itens: Prompt[] } | null
export type Contagem = { nome: string; sha: string; falta: number } | null
// Leituras já pedidas a um chat: o mtime do relatório e a hora do pedido.
export type Pedidas = Record<string, { mtimeMs: number; hora: number }>
export type Aberto = { pasta: string; nome: string } | null

declare module 'claude-code' {
  interface PluginState {
    'ypanel-mod-view-monitor': {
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
      compacto: Shaped<boolean>
      gruposFechados: Shaped<string[]>
      historicoEm: Shaped<number>
      versao: Shaped<string>
      exibindo: Shaped<Record<string, number>>
      leitorAuto: Shaped<'' | 'aqui' | 'outro'>
      pedidas: Shaped<Pedidas>
      aberto: Shaped<Aberto>
      prompts: Shaped<Prompts>
      pedirPermissao: Shaped<boolean>
      avisosCards: Shaped<boolean>
      voz: Shaped<boolean>
      automatico: Shaped<Automatico>
      contagem: Shaped<Contagem>
      confirmando: Shaped<string>
      filaPrompts: Shaped<boolean>
      lote: Shaped<Lote>
      pulso: Shaped<number>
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
      concluidas: Shaped<Record<string, number>>
    }
  }
}
