// Mesmas regras de hooks/preparo.ts do YPanel do Claude Code.
import { dentroDe, raizDaPasta } from './leitura.ts'
import { subpasta } from './prompts.ts'
import { nomeNaEtiqueta, quemFaz } from './favoritos.ts'
import type { Escritor, Leitor, Revezamento } from './tipos.ts'

const DO_SISTEMA = /^(windows|program files|program files \(x86\)|programdata)$/i
const PESSOAIS = /^(desktop|documents|downloads|onedrive[^\\/]*|pictures|videos|music)$/i

// Um projeto de verdade: nunca a raiz do disco, a pasta pessoal, as pastas gerais dela nem as do próprio Claude.
export const projetoValido = (projeto: string, casa: string) => {
  const p = projeto.split(/[\\/]/).filter(Boolean)
  if (!/^[A-Za-z]:[\\/]/.test(projeto) || p.length < 2 || p.includes('..') || DO_SISTEMA.test(p[1]!)) return false
  if (p.some(x => x === '.claude' || x === 'scratch-workspaces')) return false
  if (!casa) return true
  // Temporários e dados dos programas.
  if (dentroDe(projeto, `${casa}\\AppData`)) return false
  const daCasa = casa.split(/[\\/]/).filter(Boolean).length
  return !dentroDe(casa, projeto) && !(dentroDe(projeto, casa) && p.length === daCasa + 1 && PESSOAIS.test(p.at(-1)!))
}

// Projeto novo: a pasta está vazia quando a conversa abre. O que os editores criam sozinhos não conta.
const DO_EDITOR = /^(\.claude|\.vscode|\.opencode|desktop\.ini)$/i
export const pastaVazia = async (nomes: (pasta: string) => Promise<string[]>, projeto: string) => (await nomes(projeto)).every(n => DO_EDITOR.test(n))

// Um git no projeto ou em qualquer pasta acima dele: criar outro deixaria um repositório dentro do outro.
export const temGit = async (fs: Leitor, projeto: string) => {
  const partes = projeto.split(/[\\/]/).filter(Boolean)
  for (let n = partes.length; n > 0; n--) {
    const achou = await fs.stat(`${partes.slice(0, n).join('\\')}\\.git`).then(() => true, (e: Error) => {
      if (/ENOENT/.test(e.message)) return false
      throw e
    })
    if (achou) return true
  }
  return false
}
// O -C evita procurar o programa git dentro do projeto.
export const comandoGit = (projeto: string, ...args: string[]) => ['git', '-C', projeto, ...args]

// Cria só o que falta. `ifVersion: 0` grava apenas se o arquivo não existir: nada é substituído.
export const preparar = async (fs: Leitor, escritor: Escritor, pasta: string, modelo: (nome: string) => Promise<string>, nasceuAqui = false) => {
  const existente = await raizDaPasta(fs, pasta)
  const raiz = existente ?? pasta
  const semPrompts = !existente || !(await subpasta(fs, `${raiz}\\prompts`))
  const criados: string[] = []
  const criar = async (nome: string, texto: string) => {
    if ((await escritor.write(`${raiz}\\${nome}`, texto, { ifVersion: 0 })).isSet) criados.push(nome)
  }
  // Numa pasta que já existia antes da conversa, quem decide se ela entra no git é a pessoa.
  if (!existente || nasceuAqui) await criar('.gitignore', '*\n')
  await criar('LEIA-ME.md', await modelo('LEIA-ME.md'))
  await criar('INDEX.md', await modelo('INDEX.md'))
  if (semPrompts) await criar('prompts\\LEIA-ME.md', await modelo('prompts/LEIA-ME.md'))
  return criados
}

const etiquetaDe = (r: Revezamento) => {
  const modelo = r.modelos?.executar
  if (r.executar === 'OpenCode') return modelo?.fornecedor ? `\`🔵 ${nomeNaEtiqueta(modelo.nome)}\`` : `\`🔵\` e o nome do modelo em maiúsculas (ex.: \`🔵 DEEPSEEK V4.1 FLASH\`)`
  const doClaude: Record<string, string> = { opus: '`🟣 OPUS 5`', sonnet: '`🟢 SONNET 5`', haiku: '`🟡 HAIKU 5`' }
  return doClaude[modelo?.id ?? ''] ?? '`🟣 OPUS 5`, `🟢 SONNET 5` ou `🟡 HAIKU 5`'
}
const regraDoRevezamento = (r: Revezamento, aqui?: string) => `

# Modo Revezamento (YPanel)

A pessoa escolheu quem faz cada etapa neste projeto. Cria os prompts: ${quemFaz(r, 'criar')}. Executa: ${quemFaz(r, 'executar')}. Lê e confere: ${quemFaz(r, 'ler')}.${aqui ? ` Este chat está no ${aqui}.` : ''}

- Os prompts nascem no ${r.criar}. Em outro programa, avise a pessoa antes de criar um; se ela confirmar, crie.
- A etiqueta diz quem executa: use ${etiquetaDe(r)}.
- O painel troca o modelo sozinho durante a tarefa que ele envia. O nome do modelo no texto do sistema pode estar desatualizado: nessas tarefas, não abra menu de troca de modelo nem peça confirmação dele.
- O painel recusa a execução e a leitura em outro programa. Não contorne: avise a pessoa, que troca nos Controles.`

export const regraDosRelatorios = (pasta: string, r?: Revezamento, aqui?: string) => `# Relatórios de execução (YPanel)

O YPanel, painel ao lado desta conversa, acompanha o trabalho pelos arquivos de \`${pasta}\`. Se a pessoa ou o AGENTS.md dela pedir outra coisa, vale o que ela pediu. Só a conversa principal grava relatório; subagente, não.

Ao terminar uma tarefa que altere arquivos do projeto, rode testes ou entregue uma análise, ou ao parar por falha ou decisão pendente, sem esperar que a pessoa peça:

1. Grave o relatório em \`vNNN.md\` nessa pasta (adendo: \`vNNN_adendo1.md\`; parte: \`vNNN_parte2.md\`), em UTF-8: objetivo, o que foi feito, arquivos alterados, testes com os números reais, o que não foi testado, ressalvas e o que espera decisão.
2. Só depois, acrescente a linha dele no \`INDEX.md\`, acima das outras. O painel só dá a execução por terminada quando ela existe. Formato exato:

- **v2** · 31/12/2026 10:05 · sem commit · [v2.md](v2.md) · testes ok: 12 de 12

- Versão: a do pedido. Sem versão no pedido, a seguinte à maior do \`INDEX.md\`, dos \`vNNN.md\` e dos commits do projeto; se não houver nenhuma, v1. Continuar uma tarefa mantém a versão dela.
- Adendo: \`**v2 adendo 1**\` e \`[v2_adendo1.md](v2_adendo1.md)\`. Com commit: \`commit abc1234\` no lugar de \`sem commit\`. Data e hora reais, no horário de São Paulo, conferidas no PowerShell com \`Get-Date -Format 'dd/MM/yyyy HH:mm'\`; o \`date\` do Git Bash sai em UTC, 3 horas adiante.
- O resultado começa com \`testes ok\`, \`falhas conhecidas\` ou \`sem número de teste\`. Detalhe só depois de dois-pontos, nunca entre parênteses.
- Perguntas e consultas simples não geram relatório.
- Nunca substitua um relatório existente nem use a pasta de outro projeto. Se faltar a pasta ou o \`INDEX.md\`, crie.
- Nunca grave senhas, tokens, chaves nem dados de clientes. O relatório não autoriza commit, push nem exclusão.
- Prompt colado na conversa: depois da linha no \`INDEX.md\`, nunca antes, grave-o como veio em \`prompts\\vNNN.md\`, com o mesmo nome do relatório e sem segredos. Antes da linha, o painel o trataria como prompt novo e poderia executá-lo de novo. Se o arquivo já existir, não o altere.
- Antes de executar uma versão pedida em palavras comuns, confira a linha dela no \`INDEX.md\` e o registro em \`prompts\\.estado\\vNNN.json\`: se ela já tem relatório ou já foi enviada a outro chat, pare e avise. O pedido que começa com "Execute o prompt do arquivo" já foi conferido pelo painel, que registra o envio antes de ele chegar.
- Decisão que depende da pessoa: além do texto, grave no relatório uma linha para cada uma, fora de bloco de código, com 2 a 4 opções curtas. O painel mostra os botões. Formato exato: \`Decisão [instalar-1.2.0]: Instalar a 1.2.0 agora? | Instalar | Corrigir antes\`. O código entre colchetes é em minúsculas, sem espaço nem acento, e é o mesmo sempre que a decisão for a mesma. No chat, cite o código entre colchetes, como [instalar-1.2.0]: os botões aparecem no YPanel e logo acima da caixa de mensagem, e a resposta dada em um lugar trava os outros. Não faça a mesma pergunta com os botões do próprio aplicativo: esses o painel não consegue travar.
- Antes de fazer uma pergunta à pessoa, procure se ela já foi resolvida, nos relatórios mais novos e em \`prompts\\.estado\\decisoes.json\`. Se foi, não pergunte de novo: diga a resposta e onde está. Esse registro só evita repetir a pergunta; não autoriza nada além dela.
- Se a pessoa responder a uma decisão pelo chat, antes de executar registre a resposta em \`prompts\\.estado\\decisoes.json\`, sem mudar as outras: o painel tira os botões na hora, e ninguém executa duas vezes. Formato: \`{"instalar-1.2.0": {"hora": 1798754580000, "resposta": "Instalar", "chat": "nome do chat", "como": "chat"}}\`, com a hora do PowerShell, \`[DateTimeOffset]::Now.ToUnixTimeMilliseconds()\`. Se o painel já registrou esta mesma resposta, siga; se a resposta é de antes desta mensagem, pare e avise.
- Ao resolver uma decisão, grave no relatório, com o mesmo código: \`Resolvido [instalar-1.2.0]: instalada às 20:13\`.
- A subpasta \`completos\` é montada pelo painel: não grave nem edite nada nela.
- Se a pessoa pedir um prompt para o painel executar, grave-o em \`prompts\\vNNN.md\` no modelo do \`LEIA-ME.md\` dessa pasta e não o execute: ela decide no painel. Na segunda linha dele, logo abaixo da etiqueta, escreva quem o criou: \`Criado por: programa · modelo\`.${r?.ligado ? regraDoRevezamento(r, aqui) : ''}`
