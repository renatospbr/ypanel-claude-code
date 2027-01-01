// Git local: cada versão terminada vira um commit neste computador. Só no git que o próprio painel criou; nunca envia.
import { lerArquivo, raizDaPasta, listar } from './leitura.ts'
import { comandoGit, pastaVazia, projetoValido, temGit } from './preparo.ts'
import { avisoDosDeFora, marcasDe, salvarVersao } from './salvar.ts'
import type { Git } from './salvar.ts'
import type { Leitor } from './tipos.ts'

export const marcaDe = (v: { nome: string; quando: number }) => `${v.nome}|${v.quando}`

export const criarGit = async (git: Git) => {
  // A marca fica no próprio repositório: só o git criado aqui recebe commit do painel.
  for (const args of [['init', '--quiet'], ['config', '--local', 'ypanel.criado', 'true']]) {
    const { exitCode, stderr } = await git(...args)
    if (exitCode !== 0) throw new Error(stderr.trim().slice(0, 200) || `código ${exitCode}`)
  }
}

export const historicoDe = (
  fs: Leitor, nomes: (pasta: string) => Promise<string[]>, rodar: (comando: string[]) => ReturnType<Git>, projeto: string, casa: string, pastaDe: () => Promise<string>, podeSalvar: () => Promise<boolean>,
) => {
  const git: Git = (...args) => rodar(comandoGit(projeto, ...args))
  const vazia = () => pastaVazia(nomes, projeto)
  let aviso = { texto: '', erro: false }
  // Visto na abertura, antes de qualquer alteração: só projeto novo ganha um git.
  const nova = projetoValido(projeto, casa) ? pastaDe().then(vazia).catch(() => false) : Promise.resolve(false)

  const salvar = async () => {
    if ((await nova) && !(await temGit(fs, projeto)) && !(await vazia())) await criarGit(git)
    if (!(await podeSalvar())) {
      aviso = { texto: '', erro: false }
      return
    }
    if (!(await fs.stat(`${projeto}\\.git`).then(() => true, () => false))) return
    const { criado, ultima } = await marcasDe(git)
    if (!criado) return
    const raiz = await raizDaPasta(fs, await pastaDe())
    const versao = raiz ? (await listar(fs, raiz)).find(i => i.commits !== '') : undefined
    if (!raiz || !versao || marcaDe(versao) === ultima) return
    const qual = versao.titulo
    const r = await salvarVersao(git, c => fs.stat(c), projeto, `${qual} — ${versao.selo} (YPanel)`, (await lerArquivo(fs, raiz, versao.nome)).texto)
    if (r.fim === 'ocupado') return
    if (r.fim === 'salvo' || r.fim === 'nada') {
      await git('config', '--local', 'ypanel.ultima', marcaDe(versao))
      aviso = r.fora.length > 0 ? { texto: `${avisoDosDeFora(qual, r)}.`, erro: true } : { texto: r.fim === 'salvo' ? `${qual} salva no git deste computador` : '', erro: false }
      return
    }
    const porque =
      r.fim === 'demais' ? `são ${r.quantos} arquivos novos ou alterados. Ponha no .gitignore as pastas geradas`
      : r.fim === 'pesado' ? `${r.arquivo} passa de 10 MB. Ponha-o no .gitignore`
      : `${r.arquivo} parece ter senha ou chave. Tire-a do arquivo ou ponha o arquivo no .gitignore`
    aviso = { texto: `${qual} não foi salva no git: ${porque}. O painel tenta de novo no fim da próxima resposta.`, erro: true }
  }
  let vez: Promise<unknown> = Promise.resolve()
  return {
    aviso: () => aviso,
    // No fim de cada resposta, uma de cada vez.
    salvar: () =>
      (vez = vez.then(salvar).catch((e: Error & { code?: string }) => {
        aviso = { texto: e.code === 'ENOENT' ? 'Git não encontrado neste computador: o projeto ficou sem histórico.' : `Versão não salva no git: ${e.message}`, erro: true }
      })),
  }
}
