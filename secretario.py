"""Consulta do YPanel para o secretário (Claude Duet). Só lê: não grava, não usa rede, não roda comandos.

python -B secretario.py                      resumo de todos os projetos
python -B secretario.py MeuProjeto           um projeto, com os últimos relatórios e as ressalvas
python -B secretario.py v197 [MeuProjeto]    uma versão: resultado, leitura e resumo do relatório
python -B secretario.py --teste              confere as funções
"""
import json
import os
import re
import sqlite3
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

VERSAO_DOCUMENTO = "1.2"
AQUI = Path(__file__).resolve().parent
# A pasta que contém os projetos: a de cima desta, ou a de YPANEL_RAIZ.
RAIZ = Path(os.environ.get("YPANEL_RAIZ") or AQUI.parent)
LEITURAS = AQUI / "leituras"
CLAUDE = Path.home() / ".claude"
LOJA = CLAUDE / "plugins" / "store"
OPENCODE = Path.home() / ".local" / "share" / "opencode" / "opencode.db"
# O aplicativo cria este arquivo ao abrir e o Windows o apaga ao fechar.
OPENCODE_ABERTO = Path.home() / "AppData" / "Roaming" / "ai.opencode.desktop" / "lockfile"
SP = timezone(timedelta(hours=-3))
LINHA = re.compile(r"^- \*\*(v\d[^*]*)\*\* · (\d\d/\d\d/\d{4} \d\d:\d\d) · (.+?) · \[[^\]]*\]\((v\d[^)/\\]*\.md)\) · (.+)$", re.M)
SITUACAO = {"busy": "trabalhando", "waiting": "esperando você", "idle": "parada"}
PROGRAMA = {"claude-vscode": "VS Code", "claude-desktop": "Claude Desktop", "cli": "Terminal"}
SEGREDOS = [
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)", "[removido]"),
    (r"(?i)\bBearer[ \t]+\S+", "Bearer [removido]"),
    (r"(?i)((?:password|passwd|pwd|senha|secret|token|api[_-]?key|access[_-]?key)[\"']?[ \t]*[:=][ \t]*)\S+", r"\1[removido]"),
    (r"\b(?:sk-|gh[opusr]_|github_pat_|xox[a-z]-|AKIA|AIza|eyJ)[\w.-]{12,}", "[removido]"),
    (r"[\w.+-]+@[\w-]+\.[\w.]+", "[e-mail]"),
]


def mascarar(texto):
    for padrao, troca in SEGREDOS:
        texto = re.sub(padrao, troca, texto)
    return texto


def ler(arquivo, limite=1_048_576):
    """Texto do arquivo, ou '' se não existe. Links são recusados, como no painel."""
    if arquivo.is_symlink() or not arquivo.is_file():
        return ""
    with arquivo.open("rb") as f:
        return f.read(limite).decode("utf-8-sig", "replace")


def ler_json(arquivo):
    try:
        return json.loads(ler(arquivo) or "{}")
    except ValueError:
        return {}


def indice(pasta):
    """Execuções na ordem do INDEX.md: a mais nova primeiro."""
    return [dict(zip(("versao", "hora", "commits", "arquivo", "resultado"), m)) for m in LINHA.findall(ler(pasta / "INDEX.md").replace("\r\n", "\n"))]


def leitura(projeto, arquivo):
    """(situação, análise) da leitura; situação None quando ainda não foi lido."""
    comum = LEITURAS / projeto
    pasta = comum if comum.is_dir() else RAIZ / projeto / "relatorios_execucoes" / "leituras"
    linhas = ler(pasta / arquivo.replace(".md", ".leitura.md"), 65_536).strip().splitlines()
    if not linhas:
        return None, []
    return linhas[0].removeprefix("Situação:").strip(), [x for x in linhas[2:] if x.strip()]


def prompts(pasta, executados):
    """Prompts sem relatório no INDEX: [(nome, estado)]."""
    achados = []
    for p in sorted((pasta / "prompts").glob("v*.md"), key=lambda p: p.stat().st_mtime):
        if p.name in executados:
            continue
        estado = ler_json(pasta / "prompts" / ".estado" / f"{p.stem}.json").get("estado", "gerado")
        achados.append((p.stem, "esperando a sua escolha no painel" if estado == "gerado" else estado))
    return achados


def quando(ms):
    return datetime.fromtimestamp(ms / 1000, SP).strftime("%d/%m %H:%M")


def sessoes(projeto=None):
    linhas = []
    for f in sorted((CLAUDE / "sessions").glob("[0-9]*.json")):
        s = ler_json(f)
        cwd = str(s.get("cwd", ""))
        if s.get("kind") != "interactive" or not cwd.lower().startswith(str(RAIZ).lower() + "\\"):
            continue
        dono = Path(cwd).relative_to(cwd[: len(str(RAIZ))]).parts[0]
        if projeto and dono.lower() != projeto.lower():
            continue
        linhas.append(f"- {dono} no {PROGRAMA.get(s.get('entrypoint'), 'outro programa')}, \"{s.get('name', '')}\": "
                      f"{SITUACAO.get(s.get('status'), 'desconhecida')} desde {quando(s.get('statusUpdatedAt', 0))}")
    return linhas or ["- nenhuma sessão aberta"]


def opencode(projeto=None, banco=OPENCODE):
    """Última sessão do OpenCode em cada projeto: horários e erro. Nunca lê o texto das conversas nem as credenciais."""
    if not banco.is_file():
        return ["- OpenCode não encontrado neste computador"]
    # Sem o -wal, o modo ro criaria arquivos ao lado do banco; immutable não grava nada.
    modo = "mode=ro" if Path(f"{banco}-wal").exists() else "immutable=1"
    linhas = [f"- Aplicativo: {'aberto' if OPENCODE_ABERTO.exists() else 'fechado'}"]
    vistos = set()
    try:
        c = sqlite3.connect(f"{banco.as_uri()}?{modo}", uri=True, timeout=5)
        try:
            for id_, pasta, titulo, ocupada, parada, fim in c.execute(
                    "select id, directory, title, time_busy, time_idle, idle_outcome from session_v2 "
                    "where parent_id is null and time_archived is null order by time_updated desc"):
                pasta = Path(pasta or "")
                if str(pasta.parent).lower() != str(RAIZ).lower() or pasta.name.lower() in vistos:
                    continue
                vistos.add(pasta.name.lower())
                if projeto and pasta.name.lower() != projeto.lower():
                    continue
                trabalhando = (ocupada or 0) > (parada or 0)
                linhas.append(f"- {pasta.name}, \"{titulo or 'sem título'}\": " + (f"trabalhando desde {quando(ocupada)}" if trabalhando else
                              f"parada desde {quando(parada)}, última tarefa iniciada em {quando(ocupada)}" if ocupada and parada else "sem tarefa registrada"))
                if fim == "failed" and not trabalhando:
                    e = c.execute("select json_extract(data, '$.error.message') from session_message "
                                  "where session_id = ? and type = 'idle' order by seq desc limit 1", (id_,)).fetchone()
                    linhas.append(f"  - Parou com erro: {' '.join(str(e and e[0] or 'motivo não informado').split())[:200]}")
        finally:
            c.close()
    except (sqlite3.Error, OSError, ValueError) as erro:
        return [linhas[0], f"- Não deu para ler as sessões do OpenCode ({type(erro).__name__})"]
    return linhas if len(linhas) > 1 else [*linhas, "- nenhuma sessão " + ("deste projeto" if projeto else "nos projetos")]


def preferencias():
    achados = sorted(LOJA.glob("ypanel-mod-view-monitor_*.json"), key=lambda f: -f.stat().st_mtime)
    return ler_json(achados[0]) if achados else {}


def projetos():
    return sorted((d for d in RAIZ.iterdir() if (d / "relatorios_execucoes").is_dir()), key=lambda d: d.name.lower())


def nao_vistos(pasta, itens, vistos):
    def aberto(i):
        f = pasta / i["arquivo"]
        marca = vistos.get(f"{pasta}|{i['arquivo']}")
        return f.is_file() and marca is not None and abs(marca - f.stat().st_mtime * 1000) < 1
    return [i["versao"] for i in itens if not aberto(i)]


def lista(nomes, limite=10):
    return ", ".join(nomes[:limite]) + (f" e mais {len(nomes) - limite}" if len(nomes) > limite else "")


def painel(d, detalhe):
    pasta = d / "relatorios_execucoes"
    itens = indice(pasta)
    pend = prompts(pasta, {i["arquivo"] for i in itens})
    lidas = {i["arquivo"]: leitura(d.name, i["arquivo"]) for i in itens}
    dias = {(datetime.now(SP) - timedelta(days=n)).strftime("%d/%m/%Y") for n in (0, 1)}
    recentes = [i for i in itens if i["hora"][:10] in dias]
    saida = [f"## {d.name}", f"- Relatórios no INDEX: {len(itens)}; de hoje e ontem: {len(recentes)}"]
    if itens:
        i = itens[0]
        saida.append(f"- Última execução: {i['versao']}, {i['hora']}, {i['resultado']}, {i['commits']}")
    saida.append("- Prompts sem relatório: " + ("; ".join(f"{n} ({e})" for n, e in pend) or "nenhum"))
    sem = [i["versao"] for i in recentes if lidas[i["arquivo"]][0] is None]
    saida.append("- Aguardando leitura (hoje e ontem): " + (lista(sem) or "nenhum"))
    abertos = [i["versao"] for i in recentes if lidas[i["arquivo"]][0] == "não conferido"]
    saida.append("- Reabertos, não conferidos: " + (lista(abertos) or "nenhum"))
    ressalva = [i["versao"] for i in recentes if (lidas[i["arquivo"]][0] or "").endswith("com ressalva")]
    saida.append("- Fechados com ressalva (hoje e ontem): " + (lista(ressalva) or "nenhum"))
    falhas = [i["versao"] for i in recentes if i["resultado"].startswith("falhas")]
    saida.append("- Com falhas conhecidas (hoje e ontem): " + (lista(falhas) or "nenhum"))
    if detalhe:
        saida.append("- Ainda não vistos por você: " + (lista(nao_vistos(pasta, recentes, preferencias().get("vistos", {}))) or "nenhum"))
        saida.append("\n### Últimas execuções")
        for i in itens[:8]:
            situacao, analise = lidas[i["arquivo"]]
            saida.append(f"- {i['versao']} · {i['hora']} · {i['resultado']} · {i['commits']} · leitura: {situacao or 'aguardando'}")
            saida += [f"  - {x.lstrip('- ')}" for x in analise if x.lstrip("- ").startswith("Ressalva")]
        historico = ler_json(pasta / "prompts" / ".estado" / "historico.json")
        if isinstance(historico, list) and historico:
            saida.append("\n### Últimas decisões no painel")
            for h in historico[-5:][::-1]:
                saida.append(f"- {h.get('versao')}: {h.get('modo')}, {h.get('resultado')}")
        saida += ["\n### Sessões deste projeto", *sessoes(d.name), "\n### OpenCode neste projeto", *opencode(d.name)]
    return saida


def uma_versao(alvo, donos):
    chave = re.sub(r"[ _]+", "", alvo.lower())
    saida = []
    for d in donos:
        pasta = d / "relatorios_execucoes"
        itens = indice(pasta)
        for i in itens:
            if re.sub(r"[ _]+", "", i["versao"].lower()) != chave:
                continue
            situacao, analise = leitura(d.name, i["arquivo"])
            saida += [f"## {i['versao']} · {d.name}", f"- Execução: {i['hora']}", f"- Resultado: {i['resultado']}", f"- Commits: {i['commits']}",
                      f"- Leitura: {situacao or 'aguardando'}", *analise]
            relatorio = ler(pasta / i["arquivo"]).replace("\r\n", "\n")
            blocos = re.findall(r"^```[^\n]*\n(.*?)^```", relatorio, re.S | re.M)
            saida += ["\n### Resumo do relatório", (blocos[-1] if blocos else relatorio[:3000]).strip()]
        for nome, estado in prompts(pasta, {i["arquivo"] for i in itens}):
            if re.sub(r"[ _]+", "", nome.lower()) == chave:
                saida += [f"## {nome} · {d.name}", f"- Ainda sem relatório: {estado}"]
    return saida


def responder(args):
    todos = projetos()
    versoes = [a for a in args if re.match(r"^v\d", a, re.I)]
    nomes = [a for a in args if a not in versoes]
    donos = todos
    if nomes:
        pedido = re.sub(r"[ _-]+", "", " ".join(nomes).lower())
        donos = [d for d in todos if pedido in re.sub(r"[ _-]+", "", d.name.lower())]
        if not donos:
            return [f"Projeto não encontrado: {' '.join(nomes)}. Projetos: {', '.join(d.name for d in todos)}"]
    if versoes:
        return [x for v in versoes for x in (uma_versao(v, donos) or [f"{v}: não há relatório nem prompt com esse nome."])]
    if nomes:
        return [x for d in donos for x in [*painel(d, True), ""]]
    ativos = [d for d in todos if indice(d / "relatorios_execucoes") or prompts(d / "relatorios_execucoes", set())]
    vazios = [d.name for d in todos if d not in ativos]
    p = preferencias()
    ligado = lambda chave, padrao: "ligado" if p.get(chave, padrao) else "desligado"
    return ["## Sessões abertas agora", *sessoes(), "", "## OpenCode", *opencode(), "", *[x for d in ativos for x in [*painel(d, False), ""]],
            "## Sem relatórios ainda", f"- {', '.join(vazios) or 'nenhum'}", "",
            "## Painel", f"- Confirmar antes de executar: {ligado('confirmarAntes', True)}; fila: {ligado('filaPrompts', False)}; voz: {ligado('voz', True)}"]


def teste():
    linha = "- **v9 adendo 1** · 25/12/2026 13:55 · sem commit · [v9_adendo1.md](v9_adendo1.md) · testes ok: 3 de 3"
    assert LINHA.findall(linha) == [("v9 adendo 1", "25/12/2026 13:55", "sem commit", "v9_adendo1.md", "testes ok: 3 de 3")]
    assert not LINHA.findall(linha.replace("(v9_adendo1.md)", "(../../.env)"))
    assert mascarar("token=abc123 a@b.com sk-abcdefghijklmnop") == "token=[removido] [e-mail] [removido]"
    assert lista(["a", "b", "c"], 2) == "a, b e mais 1"
    with tempfile.TemporaryDirectory() as t:
        banco = Path(t) / "o.db"
        assert opencode(banco=banco) == ["- OpenCode não encontrado neste computador"]
        banco.write_text("não é um banco")
        assert "Não deu para ler" in opencode(banco=banco)[1]
        banco = Path(t) / "p.db"
        c = sqlite3.connect(banco)
        c.execute("create table session_v2 (id, parent_id, directory, title, time_busy, time_idle, idle_outcome, time_archived, time_updated)")
        c.execute("create table session_message (session_id, type, seq, data)")
        c.executemany("insert into session_v2 values (?,?,?,?,?,?,?,null,?)", [
            ("a", None, str(RAIZ / "Loja"), "antiga", 1, 2, "succeeded", 1), ("b", None, str(RAIZ / "Loja"), "nova", 3000, 4000, "failed", 9),
            ("c", "b", str(RAIZ / "Loja"), "filha", 1, 2, "failed", 10), ("d", None, str(RAIZ / "Blog"), "ativa", 5000, 4000, "failed", 5),
            ("e", None, str(RAIZ.parent / "fora"), "fora", 1, 2, "failed", 20)])
        c.execute("""insert into session_message values ('b', 'idle', 1, '{"error":{"message":"limite atingido"}}')""")
        c.commit()
        c.close()
        s = opencode(banco=banco)
        assert len(s) == 4 and '"nova": parada' in s[1] and s[2] == "  - Parou com erro: limite atingido" and '"ativa": trabalhando' in s[3]
        assert len(opencode("blog", banco)) == 2 and "nenhuma sessão deste projeto" in opencode("Outro", banco)[1]
        assert sorted(f.name for f in Path(t).iterdir()) == ["o.db", "p.db"]
    print("ok")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["--teste"]:
        teste()
    else:
        print(f"# YPanel · consulta v{VERSAO_DOCUMENTO} · {datetime.now(SP):%d/%m/%Y %H:%M} (São Paulo)\n")
        print(mascarar("\n".join(responder(sys.argv[1:]))).strip())
