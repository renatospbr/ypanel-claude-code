# relatorios_execucoes: como usar

O YPanel lê esta pasta. Ela pode ficar fora do git: acrescente `/relatorios_execucoes/` ao `.gitignore` do projeto.

## Pastas

- `prompts\vNNN.md`: os prompts a executar.
- `vNNN.md`: o relatório de cada execução, com o mesmo nome do prompt.
- `INDEX.md`: uma linha por execução.
- `leituras\vNNN.leitura.md`: a conferência de cada relatório.
- `prompts\.estado\`: registros do painel. Não edite.

## Modelo de prompt

Grave como `prompts\v2.md`, em UTF-8. A primeira e a última linha precisam ser **iguais**, e a versão, a mesma do nome do arquivo.

```
🟣 OPUS 5 — v2 — 31/12/2026 10:00 — Projeto: NOME DO PROJETO

OBJETIVO
O que você quer que seja feito.

REGRAS
- O que não pode ser alterado.
- Sem segredos no relatório.

FAZER
1. Primeira tarefa.
2. Segunda tarefa.
3. Gravar o relatório em relatorios_execucoes\v2.md.
4. Depois do relatório, acrescentar a linha da v2 no topo da lista do INDEX.md, no formato do LEIA-ME.md.

🟣 OPUS 5 — v2 — 31/12/2026 10:00 — Projeto: NOME DO PROJETO
```

- A linha começa com `🟣 OPUS 5` ou `🟢 SONNET 5`. É só uma etiqueta: o painel não troca o modelo da conversa.
- Continuações: `v2_adendo1.md` ou `v2_parte2.md`, com `v2 adendo 1` ou `v2 parte 2` na etiqueta.
- Limite de 64 KB por prompt.

## Linha do INDEX.md

```
- **v2** · 31/12/2026 10:05 · sem commit · [v2.md](v2.md) · testes ok: 12 de 12
```

- Depois da data vem `sem commit` ou o código do commit.
- O resultado começa com `testes ok`, `falhas conhecidas` ou `sem número de teste`. Um detalhe pode vir depois de dois-pontos.
- O painel só considera a execução terminada quando esta linha existe.

## Leitura (conferência)

```
Situação: conferido com ressalva
Leitura do Claude Desktop · 31/12/2026 10:10

- O que foi conferido, em poucas linhas.
```

A primeira linha é `Situação: conferido`, `Situação: conferido com ressalva` ou `Situação: não conferido`.
