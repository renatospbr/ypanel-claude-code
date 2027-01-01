export type Selo = 'testes ok' | 'falhas conhecidas' | 'sem número de teste'
export type Ciclo = 'fechado ✔' | 'fechado ⚠' | 'reaberto ✗' | 'fechado ?'
export type Leitura = { mtimeMs: number; ciclo: Ciclo; quando: number; quem?: string }
export type Item = {
  nome: string
  mtimeMs: number
  selo: Selo
  titulo: string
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
  itens: Item[]
  // '': verificadas; outro texto: o motivo da falha.
  leituras: string
}
export type Sessao = {
  id: string
  projeto: string
  titulo: string
  programa: string
  situacao: 'trabalhando' | 'esperando você' | 'parada' | 'desconhecida'
  desde: number
}
// O que fica em relatorios_execucoes\prompts\.estado\<versão>.json: o mesmo formato do YPanel do Claude Code.
export type Gravado = 'gerado' | 'aprovado' | 'aprovado (todos)' | 'aprovado (um a um)' | 'executando' | 'executando automaticamente' | 'descartado'
export type Escolha = 'todos' | 'um a um'
// por: o programa que enviou o prompt; ausente nos registros antigos.
export type Programa = 'Claude Desktop' | 'VS Code' | 'OpenCode'
// Quem cria, quem executa e quem lê neste projeto. automatica e desde: a leitura automática do OpenCode, só enquanto o modo vale.
export type Etapa = 'criar' | 'executar' | 'ler'
// fornecedor: só nos do OpenCode, onde os nomes se repetem. Etapa sem modelo: o que o chat estiver usando.
export type Modelo = { id: string; fornecedor?: string; nome: string }
export type Combinacao = { criar: Programa; executar: Programa; ler: Programa; modelos?: Partial<Record<Etapa, Modelo>> }
export type Favorito = Combinacao & { id: string; nome: string }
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
  sha: string
  motivo: string
  relatorio?: number
  estavel: boolean
  // O registro em .estado não abre e foi mexido há menos de 2 minutos: ninguém envia no projeto.
  gravando?: true
  registro: Registro | null
  estado: EstadoPrompt
  conteudo: string
  bloqueio?: Bloqueio
}
export type Execucao = { hora: string; versao: string; hash: string; modo: string; resultado: string }
// ilegivel: o arquivo ainda não abre; não se sabe a versão.
export type Lendo = { versao: string; inicio: number; mtimeMs: number; chat?: string; por?: Programa; ilegivel?: true } | null
export type Prompts = { itens: Prompt[]; lendo: Lendo }
export type UmAUm = { id: string; itens: Prompt[]; pos: number; envio: '' | 'indo' | 'sim' } | null
// parte e total: de 0 a 1. comum: 0 quando ainda não há execuções para comparar.
export type Termometro = {
  fila: boolean
  total: number
  feitos: number
  quantos: number
  itens: { titulo: string; estado: string }[]
  atual: { titulo: string; parte: number; fase: string; passou: number; comum: number } | null
}
export type Fala = { id: string; texto: string; som: string; novo?: true; suave?: boolean }
type Tipo = 'file' | 'dir' | 'other'
// Só leitura: nenhuma função aqui grava, move, apaga ou executa. agora e dormir: o respiro entre uma leitura e outra.
export type Leitor = {
  agora(): number | Promise<number>
  dormir(ms: number): Promise<unknown>
  read(caminho: string, opcoes: { offset: number; length: number }): Promise<string>
  bytes(caminho: string, limite: number): Promise<Uint8Array>
  list(pasta: string): Promise<{ name: string; kind: Tipo; isLink: boolean; mtimeMs: number; size: number }[]>
  stat(caminho: string, opcoes?: { resolve: true }): Promise<{ kind: Tipo; isLink: boolean; size: number; mtimeMs: number; version?: number; realPath?: string }>
}
// prompts\.estado (prompts.ts), a pasta e os completos (preparo.ts, completos.ts) e a leitura feita aqui (leitor.ts). ifVersion: grava apenas se ninguém gravou antes; 0 é arquivo que ainda não existe.
export type Escritor = { write(caminho: string, texto: string, opcoes: { ifVersion: number }): Promise<{ isSet: boolean }> }
