// Troca o modelo da conversa durante a tarefa do Modo Revezamento e volta ao de antes no fim. O de antes fica no disco: se o OpenCode fechar no meio, a volta acontece ao reabrir.
import type { Guardadas } from './escolhas.ts'
import type { Sessoes } from './execucao.ts'
import { DEEPSEEK } from './favoritos.ts'
import type { Modelos } from './leitor.ts'
import type { Modelo } from './tipos.ts'

export type Ref = { id: string; providerID: string; variant?: string }
// tarefa: execução ou leitura enviada pelo painel. criar: a pessoa pediu o modelo de criar nesta conversa.
export type Motivo = 'tarefa' | 'criar'
const mesmo = (a?: Ref, b?: Ref) => !!a && !!b && a.id === b.id && a.providerID === b.providerID

// DeepSeek sem fornecedor: fica o da conversa, se já for um. Senão, o V4.1 Flash e depois os outros; nunca um do OpenRouter, que pode cobrar.
const acharModelo = (m: Modelo, lista: readonly Ref[], atual?: Ref): Ref | undefined => {
  if (m.fornecedor) return lista.find(x => x.id === m.id && x.providerID === m.fornecedor)
  const deles = lista.filter(x => x.id.toLowerCase().includes(DEEPSEEK.id))
  const livres = deles.filter(x => x.providerID !== 'openrouter')
  return deles.find(x => mesmo(x, atual)) ?? livres.find(x => /v4\.1-flash/i.test(x.id)) ?? livres[0]
}

export const trocaDe = (sessoes: Sessoes, modelos: Modelos, escolhas: Guardadas) => {
  const atualDe = async (sessao: string): Promise<Ref | undefined> =>
    (await sessoes.get({ sessionID: sessao })).model ?? (await sessoes.context({ sessionID: sessao })).findLast(m => m.type === 'assistant' && m.model)?.model
  // Só volta se a pessoa não escolheu outro modelo no meio.
  const voltar = async (sessao: string, motivo: Motivo) => {
    const troca = (await escolhas.trocas(sessao))[motivo]
    if (!troca) return
    if (troca.de && mesmo(await atualDe(sessao), troca.para)) await sessoes.switchModel!({ sessionID: sessao, model: troca.de })
    await escolhas.mudarTroca(sessao, motivo, undefined)
  }
  return {
    voltar,
    // Lança antes do envio quando o modelo não existe mais ou a troca falha: nada vai com outro modelo.
    async trocar(sessao: string, modelo: Modelo, motivo: Motivo) {
      const atual = await atualDe(sessao)
      const { data } = await modelos.list()
      const para = acharModelo(modelo, data.map(({ id, providerID }) => ({ id, providerID })), atual)
      if (!para) throw new Error(`o modelo ${modelo.nome} não existe neste OpenCode: escolha outro no Modo Revezamento`)
      if (mesmo(atual, para)) return
      if (!sessoes.switchModel) throw new Error(`este OpenCode não deixa o painel trocar o modelo: escolha o ${modelo.nome} no seletor da conversa`)
      // shortcut: conversa nova, sem modelo conhecido, fica com o da tarefa no fim; guardar o padrão do OpenCode quando ele o informar.
      await escolhas.mudarTroca(sessao, motivo, { ...(atual && { de: atual }), para })
      try {
        await sessoes.switchModel({ sessionID: sessao, model: para })
      } catch (e) {
        await escolhas.mudarTroca(sessao, motivo, undefined).catch(() => undefined)
        throw e
      }
    },
  }
}
export type Troca = ReturnType<typeof trocaDe>
