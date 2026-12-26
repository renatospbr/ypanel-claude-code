# YPanel para Claude Code

Painel para o Claude Code que mostra, ao lado da conversa, os prompts que esperam a sua decisão, o que está em execução, os relatórios prontos e o que falta conferir.

*English: a side panel for Claude Code on Windows that lists prompt files waiting for your approval, runs them one by one or in a queue, and tracks each execution report until it is reviewed. You can also ask Claude Duet for a status summary. The interface is in Brazilian Portuguese.*

![YPanel com três prompts esperando decisão](video/telas/lote.png)

**[Assista ao vídeo: o que faz, como instalar e como usar](video/ypanel-apresentacao.mp4)** (narração por voz de inteligência artificial, com [legendas](video/ypanel-apresentacao.srt) e [capítulos](video/capitulos.txt))

## Para que serve

Quem usa o Claude Code com muitos prompts perde a conta do que já rodou e do que ninguém conferiu. O YPanel acompanha cada prompt em quatro passos:

1. **Prompt:** o pedido fica gravado em um arquivo.
2. **Execução:** você autoriza, e o painel envia o pedido à conversa.
3. **Leitura:** o relatório é conferido, de preferência por outra conversa.
4. **Fechado:** o resultado foi conferido. Se não passou, o ciclo é reaberto.

## Requisitos

- Windows. Foi testado no Windows 11.
- Claude Code 2.1.275 ou mais novo. Foi testado na versão 2.1.346.
- As datas e horas do painel seguem o horário de São Paulo.
- Python 3.10 ou mais novo, só para a consulta em texto (opcional).

O painel aparece na área de código do aplicativo do Claude, no VS Code e no terminal em tela cheia.

## Instalação

### Pelo terminal

No Claude Code, digite:

```
/plugin install ypanel-claude-code --marketplace renatospbr/ypanel-claude-code
```

Responda `y` para adicionar a origem e escolha a instalação para o usuário.

### Pelo aplicativo do Claude

1. Clique em **+**, ao lado da caixa de mensagem, e depois em **Plugins**.
2. Escolha **Add marketplace** e informe `renatospbr/ypanel-claude-code`.
3. Escolha **Add plugin**.

### Pelo arquivo .zip

1. Extraia o arquivo em uma pasta definitiva.
2. Dê dois cliques em `instalar.cmd`.
3. Não apague nem mova a pasta depois: o plugin é lido dela.

## Primeiro uso

1. Baixe este repositório (**Code**, depois **Download ZIP**) e extraia. Se você instalou pelo .zip, já tem a pasta.
2. Arraste a pasta do seu projeto para cima de `preparar-projeto.cmd`. Ele cria `relatorios_execucoes` com o índice, as instruções e um prompt de exemplo. Nada que já existe é substituído.
3. Abra o Claude Code **na pasta do projeto** e digite `/YPanel`.
4. No cartão da `v1`, clique em **Executar** e depois em **Confirmar**.
5. Quando o relatório aparecer na lista, clique na versão para abri-lo e depois em **Ler agora**.

## Como usar

### Criar um prompt

Grave `relatorios_execucoes\prompts\v2.md` seguindo o modelo do `LEIA-ME.md` criado no seu projeto. A primeira e a última linha precisam ser iguais e trazer a mesma versão do nome do arquivo.

Uma execução só termina, para o painel, quando a linha dela aparece no `INDEX.md`. Por isso todo prompt deve pedir o relatório e essa linha, como no modelo.

### Decidir

| Botão | O que faz |
|---|---|
| Executar | Pede confirmação e envia o prompt à conversa |
| Executar todos (fila) | Envia até 10 prompts, em ordem, com uma confirmação |
| Um a um | Oferece o próximo quando o relatório do anterior fica pronto |
| Depois | Esconde o cartão nesta sessão, até o próximo aviso |
| Descartar | Tira o prompt da lista de espera |

### Acompanhar

![Termômetro com um de três prompts concluídos](video/telas/termometro.png)

A quantidade concluída é real. A porcentagem com `~` é uma estimativa, pelo tempo das execuções anteriores.

### Conferir

A leitura compara o relatório com o prompt e grava uma análise em `relatorios_execucoes\leituras`:

| Resultado | Ciclo |
|---|---|
| Conferido | Fechado |
| Conferido com ressalva | Fechado, com alerta |
| Não conferido | Reaberto |

Para que cada relatório novo seja lido sem clique, ligue **Leitura automática** nos controles de uma conversa separada.

### Controles

Clique na seta em **Controles**. As principais chaves são:

- **Confirmar antes** (ligada): nenhum prompt sai sem a sua escolha.
- **Fila de prompts** (desligada): no modo automático, envia vários em ordem.
- **Modo de execução** (manual): no automático, com "Confirmar antes" desligada, o painel espera 10 segundos e envia sozinho.
- **Avisos por voz** (ligada): fala a chegada do prompt, o início, o fim e a leitura.

### Consulta em texto

```powershell
$env:YPANEL_RAIZ = "C:\MeusProjetos"; python secretario.py
```

Mostra o resumo de todos os projetos dessa pasta. Acrescente o nome de um projeto ou uma versão, como `v2`, para ver os detalhes.

### Perguntar ao Claude Duet

O [Claude Duet](https://claude.com/product/claude-duet) pode ser o seu porta-voz: você pergunta "o que falta conferir?" por texto ou mensagem de voz, até pelo celular, e ele responde com os dados do YPanel.

O Duet não lê os arquivos do seu computador. Ele envia a pergunta a uma conversa do Claude Code, que roda a consulta acima e devolve a resposta.

**Você precisa de:**

- Um plano com o Duet (Pro, Max, Ultra ou Team) em um [país atendido](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet).
- Python 3.10 ou mais novo.
- O computador ligado e uma conversa do Claude Code aberta. Dê um nome a ela, como "Painel de relatórios".

**Para configurar,** troque os dois caminhos e o nome da conversa, e cole no Duet:

```text
Você é o porta-voz dos meus projetos. Você não lê os arquivos do meu computador, então consulte a conversa do Claude Code "Painel de relatórios".

Quando eu perguntar sobre os projetos, envie a ela:
"Consulta do YPanel, só leitura. No PowerShell, rode:
$env:YPANEL_RAIZ = 'C:\MeusProjetos'; python -B 'C:\ypanel-claude-code\secretario.py' ARGUMENTO
Responda com a saída completa, sem alterar nada."

No lugar de ARGUMENTO, use:
- nada, para o resumo de todos os projetos
- o nome de um projeto, para os detalhes dele
- uma versão, como v2, para o resultado e as ressalvas dela

Se eu perguntar como o YPanel funciona, peça a ela para ler o README.md da mesma pasta.
Você só consulta e informa: nunca mande executar, aprovar nem publicar em meu nome.
Se ela não responder, diga isso claramente, sem supor.
Faça um teste agora.
```

O Duet pode pedir a sua autorização antes de falar com a conversa. A resposta é do momento da consulta: para acompanhar ao vivo, use o painel.

## Segurança e privacidade

- O painel não usa a internet e não altera relatórios nem prompts.
- Ele grava só os registros em `relatorios_execucoes\prompts\.estado` e as suas preferências.
- O único programa que ele roda é a voz do Windows, com um comando fixo. Desligar "Avisos por voz" impede isso.
- O pedido enviado à conversa leva o caminho do prompt e o código SHA-256. Se o arquivo mudar depois da aprovação, o envio é bloqueado.
- Senhas e chaves em formatos conhecidos aparecem como `[removido]`. Não conte só com isso: evite segredos nos relatórios.
- As permissões do Claude Code continuam valendo.
- Se você usar o Claude Duet, os resumos da consulta passam pela sua conta da Anthropic.
- **Cuidado com o modo automático:** quem consegue gravar na pasta `prompts` consegue iniciar uma execução.

## Configuração opcional

Sem configuração, o projeto é a pasta em que a conversa foi aberta. Se você usa a versão .zip e abre conversas em subpastas, crie `pastas.json` na pasta do plugin:

```json
[{ "raiz": "C:\\MeusProjetos" }]
```

Cada pasta logo abaixo de `raiz` passa a ser um projeto.

## Problemas comuns

| Problema | O que fazer |
|---|---|
| O painel não aparece | Digite `/YPanel`. Se o comando não existir, confira a instalação em `/plugin` |
| Nenhum relatório na lista | Abra a conversa na pasta do projeto, não em uma subpasta |
| Prompt "inválido" | Compare a primeira e a última linha e confira a versão no nome do arquivo |
| Fica em "executando" | Falta a linha no `INDEX.md`. Acrescente-a ou clique em **Descartar** |
| Sem voz | Confira a chave "Avisos por voz" e se o Windows tem uma voz em português |

## Desinstalar

```
claude plugin uninstall ypanel-claude-code@ypanel
```

Os relatórios do projeto não são apagados.

## Desenvolvimento

`claude plugin test .` roda os 140 testes, e `claude plugin validate .` confere o pacote.

## Licença e autoria

Projeto independente, sem vínculo com a Anthropic. Claude, Claude Code e Claude Duet são produtos dela.

[MIT](LICENSE): uso, cópia e alteração livres, mantendo o aviso de autoria.
