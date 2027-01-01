<div align="center">

[Português](README.md) · **English** · [Español](README.es.md)

<img src="docs/img/capa-en.png" alt="YPanel: Your prompts, under control." width="100%">

# YPanel

**Approve, run in order, and track every report until it is reviewed, right inside Claude Code, VS Code and OpenCode.**

![0.64.0](https://img.shields.io/badge/YPanel-0.64.0-6d5dfc) ![Windows](https://img.shields.io/badge/Windows-11-0078D4) ![Claude Code](https://img.shields.io/badge/Claude%20Code-✓-D97757) ![VS Code](https://img.shields.io/badge/VS%20Code-✓-1f9cf0) ![OpenCode](https://img.shields.io/badge/OpenCode-✓-22c55e) [![MIT](https://img.shields.io/badge/MIT-green)](LICENSE)

[Videos](#videos) · [Install](#install) · [First steps](#first-steps) · [Features](#features) · [Security](#security-and-privacy) · [Troubleshooting](#troubleshooting)

</div>

## What it is

When you work with many prompts, it is easy to lose track of what already ran and what nobody checked. YPanel sits next to the chat and follows each request through four steps:

| 1. Prompt | 2. Run | 3. Review | 4. Closed |
|---|---|---|---|
| The request is saved to a file | You approve, and the panel sends it to the chat | Another chat or model checks the report | Result reviewed. If something is missing, it reopens |

## Videos

Every feature explained on the panel's real screen. A click downloads the video. Once the panel is installed, they open from the flashlight at the top.

<p align="center"><a href="https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/completo.mp4"><img src="docs/img/previa-en.webp" alt="Full guide" width="100%"></a></p>

| Video | What it shows | Length |
|---|---|---|
| 🎬 **[Full guide](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/completo.mp4)** | Everything in one video, with chapters | 7:52 |
| ▶️ **[Get started](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/comecar.mp4)** | From request to reviewed result | 0:49 |
| ▶️ **[Main screen](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/tela-principal.mp4)** | Every part of the screen | 2:12 |
| ▶️ **[Run](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-execucao.mp4)** | Automatic mode, queue, lock and git | 1:18 |
| ▶️ **[Review](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-leitura.mp4)** | Who reviews the reports | 0:49 |
| ▶️ **[Relay mode](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-revezamento.mp4)** | One program and model per step | 0:53 |
| ▶️ **[Audio](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-audio.mp4)** | Voice, pace and repeat | 0:46 |
| ▶️ **[Alerts and display](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-avisos-e-tela.mp4)** | Alerts, animations and layout | 0:41 |
| ▶️ **[Backup](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/en/bloco-backup.mp4)** | Device in use and how to switch | 0:36 |

## Requirements

- Windows. Tested on Windows 11.
- **Claude Code** (Claude app, VS Code or full-screen terminal), tested on version 2.1.346; **or OpenCode** 2.6.4 or later.
- Dates and times in the panel use São Paulo time (UTC−3).

The panel, its voice and these videos are in English. Files it creates in your project, and the requests it sends to the chat, are in Portuguese.

## Install

### Claude Code, Claude app and VS Code

In Claude Code, type:

```
/plugin install ypanel-claude-code --marketplace renatospbr/ypanel-claude-code
```

Accept the source and install it for your user. One install covers all three.

### Installer for everything, including OpenCode

1. Click **Code**, then **Download ZIP**, and extract it to a permanent folder.
2. Double-click `instalar.cmd`. It lists the programs it found and asks once before installing. Its messages are in Portuguese; answer `S` for yes.
3. Do not delete or move the folder: Claude Code reads the plugin from it.

To see what it would do without writing anything: `instalar.cmd -Simular`. In OpenCode, approve the panel the first time.

## First steps

1. Open a chat **in your project folder** and type `/YPanel`.
2. Ask in your own words: *"Create a prompt for the panel to run: a contact page"*.
3. The prompt shows up in the panel. Click **Run**, then **Confirm**.
4. When the report is ready, click the version to open it, then **Review now**.

The panel creates the `relatorios_execucoes` folder on the first change to the project. Nothing that already exists is replaced.

## Features

<p align="center"><img src="docs/img/controles-en.png" alt="Run, Relay mode and Audio blocks in Controls" width="100%"></p>

| Feature | What it does |
|---|---|
| **Confirm before running** | No prompt leaves without your click. On by default |
| **Prompt queue** | Up to 10 in order, each after the previous report |
| **Automatic mode** | New prompts run by themselves in the chat you choose. Off by default |
| **Never twice** | A version already sent or run is blocked, with an alert |
| **Relay mode** | One program and model to create, another to run, another to review |
| **Who did each step** | Program, date and the model that really answered |
| **Voice alerts** | Start, end and failures, in English, Portuguese or Spanish |
| **Local git** | In new projects, saves each version on your computer. It never pushes |

### One-click decisions

When a report asks a question, it appears with buttons in the panel and above the message box. Answer in one place and it disappears from the others. If the same question comes back, **Déjà vu** shows what you already answered.

<p align="center"><img src="docs/img/decisao-en.png" alt="Waiting for you and Déjà vu cards" width="100%"></p>

### Six screen designs

The palette icon switches the design. Your choice is saved.

<p align="center"><img src="docs/img/telas-en.png" alt="The six main screen designs" width="100%"></p>

### Backup

The Backup block only appears with Sincronia, a separate program that is not included in this package.

## Security and privacy

- The panel does not use the internet and does not change your reports or prompts.
- Claude Code and OpenCode permissions still apply. **By default, OpenCode changes files and runs commands without asking.**
- **Be careful with automatic mode without confirmation:** any program that writes to the `prompts` folder can start a run.
- If the file changes after you approve it, sending is blocked.
- Passwords and keys in known formats appear as `[removido]`. Do not rely on that alone: keep secrets out of reports.

## Troubleshooting

| Problem | What to do |
|---|---|
| The panel does not appear | Type `/YPanel`. If the command does not exist, check `/plugin` |
| I updated and nothing changed | Type `/reload-plugins`, or close and reopen the program |
| No reports in the list | Open the chat in the project folder, not in a subfolder |
| "Invalid" prompt | The first and last lines must match and carry the version in the file name |
| Stuck on "running" | The version's line is missing from `INDEX.md` |
| No voice | Check the speaker at the top and the Windows voices for your language |

**Uninstall:** `claude plugin uninstall ypanel-claude-code@ypanel`. In OpenCode, turn it off in Settings › Extensions › Plugins. Your reports stay.

## License

[MIT](LICENSE). Independent project, not affiliated with Anthropic or OpenCode.

AI-generated voice. The panel's Spanish voice messages use Supertone's Supertonic 3 model ([details, in Portuguese](vozes/ORIGEM.md)).
