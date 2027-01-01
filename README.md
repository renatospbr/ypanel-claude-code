<div align="center">

**Português** · [English](README.en.md) · [Español](README.es.md)

<img src="docs/img/capa-pt.png" alt="YPanel: Seus prompts, sob controle." width="100%">

# YPanel

**Aprove, execute em ordem e acompanhe cada relatório até ser conferido, dentro do Claude Code, do VS Code e do OpenCode.**

![0.64.0](https://img.shields.io/badge/YPanel-0.64.0-6d5dfc) ![Windows](https://img.shields.io/badge/Windows-11-0078D4) ![Claude Code](https://img.shields.io/badge/Claude%20Code-✓-D97757) ![VS Code](https://img.shields.io/badge/VS%20Code-✓-1f9cf0) ![OpenCode](https://img.shields.io/badge/OpenCode-✓-22c55e) [![MIT](https://img.shields.io/badge/MIT-green)](LICENSE)

[Vídeos](#vídeos) · [Instalação](#instalação) · [Primeiro uso](#primeiro-uso) · [Recursos](#recursos) · [Segurança](#segurança-e-privacidade) · [Problemas comuns](#problemas-comuns)

</div>

## O que é

Quem trabalha com muitos prompts perde a conta do que já rodou e do que ninguém conferiu. O YPanel fica ao lado da conversa e acompanha cada pedido em quatro passos:

| 1. Prompt | 2. Execução | 3. Leitura | 4. Fechado |
|---|---|---|---|
| O pedido fica gravado em um arquivo | Você aprova, e o painel envia à conversa | Outro chat ou modelo confere o relatório | Resultado conferido. Se faltou algo, reabre |

## Vídeos

Cada função explicada com a tela real do painel. O clique baixa o vídeo. Com o painel instalado, eles abrem pela lanterna no topo.

<p align="center"><a href="https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/completo.mp4"><img src="docs/img/previa-pt.webp" alt="Vídeo completo" width="100%"></a></p>

| Vídeo | O que mostra | Duração |
|---|---|---|
| 🎬 **[Vídeo completo](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/completo.mp4)** | Tudo em um só vídeo, com capítulos | 8:11 |
| ▶️ **[Começar](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/comecar.mp4)** | Do pedido ao resultado conferido | 0:50 |
| ▶️ **[Tela principal](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/tela-principal.mp4)** | Cada parte da tela | 2:15 |
| ▶️ **[Execução](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-execucao.mp4)** | Automático, fila, trava e git | 1:23 |
| ▶️ **[Leitura](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-leitura.mp4)** | Quem confere os relatórios | 0:52 |
| ▶️ **[Modo Revezamento](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-revezamento.mp4)** | Um programa e um modelo por etapa | 0:54 |
| ▶️ **[Áudio](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-audio.mp4)** | Voz, ritmo e repetição | 0:46 |
| ▶️ **[Avisos e tela](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-avisos-e-tela.mp4)** | Avisos, animações e layout | 0:46 |
| ▶️ **[Backup](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/pt/bloco-backup.mp4)** | Dispositivo em uso e troca | 0:36 |

## Requisitos

- Windows. Testado no Windows 11.
- **Claude Code** (aplicativo do Claude, VS Code ou terminal em tela cheia), testado na versão 2.1.346; **ou OpenCode** 2.6.4 ou mais novo.
- As datas e horas do painel seguem o horário de São Paulo.

## Instalação

### Claude Code, aplicativo do Claude e VS Code

No Claude Code, digite:

```
/plugin install ypanel-claude-code --marketplace renatospbr/ypanel-claude-code
```

Aceite a origem e instale para o usuário. Uma instalação vale para os três.

### Instalador para todos, com OpenCode

1. Clique em **Code**, depois em **Download ZIP**, e extraia em uma pasta definitiva.
2. Dê dois cliques em `instalar.cmd`. Ele mostra os programas que encontrou e pergunta uma vez antes de instalar.
3. Não apague nem mova a pasta: o Claude Code lê o plugin dela.

Para só ver o que ele faria, sem gravar nada: `instalar.cmd -Simular`. No OpenCode, aprove o painel na primeira vez.

## Primeiro uso

1. Abra uma conversa **na pasta do seu projeto** e digite `/YPanel`.
2. Peça, com as suas palavras: *"Crie um prompt para o painel executar: uma página de contato"*.
3. O prompt aparece no painel. Clique em **Executar** e em **Confirmar**.
4. Quando o relatório sair, clique na versão para abrir e em **Ler agora** para conferir.

O painel cria a pasta `relatorios_execucoes` na primeira alteração do projeto. Nada que já existe é substituído.

## Recursos

<p align="center"><img src="docs/img/controles-pt.png" alt="Blocos Execução, Modo Revezamento e Áudio dos Controles" width="100%"></p>

| Recurso | O que faz |
|---|---|
| **Confirmar antes de executar** | Nenhum prompt sai sem o seu clique. Ligado de fábrica |
| **Fila de prompts** | Até 10 em ordem, cada um depois do relatório do anterior |
| **Modo automático** | Prompts novos executam sozinhos no chat escolhido. Desligado de fábrica |
| **Nunca duas vezes** | Versão já enviada ou executada é bloqueada, com aviso |
| **Modo Revezamento** | Um programa e um modelo para criar, outro para executar, outro para conferir |
| **Quem fez cada etapa** | Programa, data e modelo que respondeu de verdade |
| **Avisos por voz** | Começo, fim e falhas, em português, inglês ou espanhol |
| **Git local** | Em projeto novo, guarda cada versão no seu computador. Nunca envia |

### Decisões com um clique

Quando um relatório traz uma pergunta, ela aparece com botões no painel e acima da caixa de mensagem. Respondida em um lugar, some nos outros. Se a mesma pergunta voltar, o **Déjà vu** mostra o que você já respondeu.

<p align="center"><img src="docs/img/decisao-pt.png" alt="Cartões Esperando você e Déjà vu" width="100%"></p>

### Seis desenhos de tela

O ícone da paleta troca o desenho. A escolha fica gravada.

<p align="center"><img src="docs/img/telas-pt.png" alt="Os seis desenhos da tela principal" width="100%"></p>

### Backup

O bloco Backup só aparece com a Sincronia, um programa à parte que não vem neste pacote.

## Segurança e privacidade

- O painel não usa a internet e não altera os seus relatórios nem prompts.
- As permissões do Claude Code e do OpenCode continuam valendo. **O OpenCode, por padrão, altera arquivos e roda comandos sem perguntar.**
- **Cuidado com o automático sem confirmação:** qualquer programa que grave na pasta `prompts` pode iniciar uma execução.
- Se o arquivo mudar depois da aprovação, o envio é bloqueado.
- Senhas e chaves em formatos conhecidos aparecem como `[removido]`. Não conte só com isso: evite segredos nos relatórios.

## Problemas comuns

| Problema | O que fazer |
|---|---|
| O painel não aparece | Digite `/YPanel`. Se o comando não existir, confira em `/plugin` |
| Atualizei e nada mudou | Digite `/reload-plugins`, ou feche e abra o programa |
| Nenhum relatório na lista | Abra a conversa na pasta do projeto, não em uma subpasta |
| Prompt "inválido" | A primeira e a última linha precisam ser iguais, com a versão do nome do arquivo |
| Fica em "executando" | Falta a linha da versão no `INDEX.md` |
| Sem voz | Confira o alto-falante no topo e as vozes do Windows no seu idioma |

**Desinstalar:** `claude plugin uninstall ypanel-claude-code@ypanel`. No OpenCode, desligue em Configurações › Extensões › Plugins. Os relatórios ficam.

## Licença

[MIT](LICENSE). Projeto independente, sem vínculo com a Anthropic ou com o OpenCode.

Voz gerada por inteligência artificial. As falas em espanhol do painel usam o modelo Supertonic 3, da Supertone ([detalhes](vozes/ORIGEM.md)).
