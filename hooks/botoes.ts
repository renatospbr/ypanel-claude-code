// Botões do Claude Desktop em SVG: compactos e com a mesma cor em qualquer tema do aplicativo.

import { t as emIdioma } from './idiomas'
import type { Fases } from '../types'

export type Tom = 'principal' | 'chamada' | 'neutro' | 'perigo' | 'usar' | 'emUso' | 'clicado'
// Fundo (de cima para baixo), contorno e texto.
export const TONS: Record<Tom, [string, string, string, string]> = {
  principal: ['#2F6BEB', '#1D4ED8', '#6EA0FF', '#FFFFFF'],
  // O botão que espera o clique para seguir: o nome em amarelo destaca mesmo parado.
  chamada: ['#2457D6', '#1D4ED8', '#6EA0FF', '#FDE047'],
  neutro: ['#2B3D5E', '#1F2E49', '#4A6085', '#E6EDF7'],
  perigo: ['#4A1D2A', '#38141F', '#8F3B4F', '#FECACA'],
  // Do Modo Revezamento: cor lisa e cantos menos redondos.
  usar: ['#2A7FB5', '#2A7FB5', '#2A7FB5', '#FFFFFF'],
  emUso: ['#1F8A56', '#1F8A56', '#1F8A56', '#FFFFFF'],
  // Acabou de ser clicado: confirma que o clique foi recebido.
  clicado: ['#22A565', '#15803D', '#8DF7BC', '#FFFFFF'],
}
const ALTURA = 24

// Largura aproximada em 12 px; `textLength` ajusta o texto a ela em qualquer fonte.
const largura = (texto: string) =>
  [...emIdioma(texto)].reduce((n, c) => n + (/[ilj.,:;|!'()ftr ]/.test(c) ? 4.1 : /[mwMW]/.test(c) ? 10 : /[A-Z0-9]/.test(c) ? 7.5 : 6.6), 0)
const escapar = (texto: string) => emIdioma(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const pilula = (texto: string, tom: Tom, pisca = false) => {
  const [alto, baixo, borda, cor] = TONS[tom]
  const w = Math.round(largura(texto))
  const width = w + 22
  return {
    width,
    height: ALTURA,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${ALTURA}" viewBox="0 0 ${width} ${ALTURA}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${alto}"/><stop offset="1" stop-color="${baixo}"/></linearGradient></defs><rect x="0.5" y="0.5" width="${width - 1}" height="${ALTURA - 1}" rx="${alto === baixo ? 6 : 11.5}" fill="${alto === baixo ? alto : 'url(#g)'}" stroke="${borda}"/>${alto === baixo ? '' : `<path d="M12 1.8H${width - 12}" stroke="#FFFFFF" stroke-opacity="0.22" stroke-linecap="round"/>`}<text x="11" y="16.2" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-family="Segoe UI, system-ui, sans-serif" font-size="12" font-weight="600" fill="${cor}">${escapar(texto)}${pisca && tom !== 'clicado' ? '<animate attributeName="opacity" values="1;0.25;1" dur="1.6s" repeatCount="indefinite"/>' : ''}</text>${tom === 'clicado' && pisca ? '<animate attributeName="opacity" values="0.3;1" dur="0.35s"/>' : ''}</svg>`,
  }
}

const interruptor = (ligado: boolean, [fundo, borda, bola = '#FFFFFF'] = ligado ? ['#16A34A', '#4ADE80'] : ['#DC2626', '#FCA5A5']) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="20" viewBox="0 0 36 20"><rect x="0.5" y="0.5" width="35" height="19" rx="9.5" fill="${fundo}" stroke="${borda}"/><circle cx="${ligado ? 26 : 10}" cy="10" r="6.5" fill="${bola}"/></svg>`
export const CHAVE = { revezando: interruptor(true, ['#1F8A56', '#1F8A56', '#8DF7BC']), ligada: interruptor(true), desligada: interruptor(false), espera: interruptor(true, ['#CA8A04', '#FDE047']) }

const FONTE = 'font-family="Segoe UI, system-ui, sans-serif"'
const texto = (x: number, y: number, tamanho: number, peso: number, cor: string, valor: string) =>
  `<text x="${x}" y="${y}" textLength="${Math.round((largura(valor) * tamanho) / 12)}" lengthAdjust="spacingAndGlyphs" ${FONTE} font-size="${tamanho}" font-weight="${peso}" fill="${cor}">${escapar(valor)}</text>`

export const NOME = 'YPanel'
export const LOGO_LADO = 34
// O que vai ao lado do logo (logo.ts): o nome e a versão num selo com degradê.
export const topo = (versao: string) => {
  const wNome = Math.round((largura(NOME) * 17) / 12)
  const rotulo = `v${versao}`
  const wSelo = Math.round((largura(rotulo) * 11) / 12) + 16
  const x = 42 + wNome + 9
  const width = versao ? x + wSelo + 1 : x
  return {
    width: width - LOGO_LADO,
    height: LOGO_LADO,
    alt: versao ? `${NOME}, versão ${versao}` : NOME,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width - LOGO_LADO}" height="34" viewBox="${LOGO_LADO} 0 ${width - LOGO_LADO} 34"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1D4ED8"/><stop offset="1" stop-color="#6D28D9"/></linearGradient></defs>${
      texto(42, 23, 17, 700, '#F1F5FD', NOME)}${
      versao ? `<rect x="${x}" y="8.500" width="${wSelo}" height="17" rx="8.5" fill="url(#b)" stroke="#8FB4FF" stroke-opacity="0.7"/>${texto(x + 8, 20.800, 11, 600, '#FFFFFF', rotulo)}` : ''}</svg>`,
  }
}

// Selo do cabeçalho, na altura do selo da versão, com um ponto antes do texto.
export const seloRedondo = (fundo: string, valor: string) => {
  const width = Math.round((largura(valor) * 11) / 12) + 28
  return {
    width,
    height: 17,
    alt: valor,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="17" viewBox="0 0 ${width} 17"><rect x="0.5" y="0.5" width="${width - 1}" height="16" rx="8" fill="${fundo}" stroke="#FFFFFF" stroke-opacity="0.4"/><circle cx="11" cy="8.500" r="2.800" fill="#FFFFFF"/>${texto(19, 12.300, 11, 600, '#FFFFFF', valor)}</svg>`,
  }
}

// Botões do topo: só o ícone, de um traço. O YPanel do OpenCode usa os mesmos traços, em gui/desenhos/botao-*.svg.
const TRACOS = {
  Controles: '<g stroke-width="1.3"><path d="M6.86 3.44L7.02 1.47L8.98 1.47L9.14 3.44L10.42 3.97L11.93 2.69L13.31 4.07L12.03 5.58L12.56 6.86L14.53 7.02L14.53 8.98L12.56 9.14L12.03 10.42L13.31 11.93L11.93 13.31L10.42 12.03L9.14 12.56L8.98 14.53L7.02 14.53L6.86 12.56L5.58 12.03L4.07 13.31L2.69 11.93L3.97 10.42L3.44 9.14L1.47 8.98L1.47 7.02L3.44 6.86L3.97 5.58L2.69 4.07L4.07 2.69L5.58 3.97z"/><circle cx="8" cy="8" r="1.9"/></g>',
  Som: '<g stroke-width="1.4"><path d="M2.500 6.200h2.300L8 3.500v9L4.800 9.800H2.500z"/><path d="M10.300 6.100a2.700 2.700 0 0 1 0 3.800M12.200 4.300a5.300 5.300 0 0 1 0 7.400"/></g>',
  Mudo: '<g stroke-width="1.4"><path d="M2.500 6.200h2.300L8 3.500v9L4.800 9.800H2.500z"/><path d="M10.700 6.300l3.400 3.400M14.100 6.300l-3.400 3.400"/></g>',
  Pausar: '<g stroke-width="2"><path d="M5.700 4v8M10.300 4v8"/></g>',
  Retomar: '<g stroke-width="1.5"><path d="M5.500 3.800l6.500 4.200-6.500 4.200z"/></g>',
  Skins: '<g stroke-width="1.4"><path d="M8 1.800a6.200 6.200 0 1 0 0 12.400c1.300 0 1.700-.9 1.300-1.800-.5-1 .1-1.900 1.200-1.900h1.600c1.300 0 2.100-.9 2.100-2.200C14.200 4.600 11.400 1.800 8 1.800z"/></g><g stroke="none"><circle cx="5" cy="7.800" r="1.100" fill="#C084FC"/><circle cx="7.300" cy="4.900" r="1.100" fill="#38BDF8"/><circle cx="10.700" cy="5.700" r="1.100" fill="#FB923C"/></g>',
}
// O de idioma é em relevo: base escura embaixo, camadas que clareiam para cima, brilho e letra com sombra. Sem gradiente: o painel recusa referência dentro do desenho.
const IDIOMA_3D = (() => {
  const letras = '<path d="M1.500 4.300h7.400M5.200 2.400v1.900M7.700 4.300C6.900 7.300 4.700 9.300 1.900 10.300M2.900 4.300c.8 2.500 2.500 4.400 4.900 5.500"/><path d="M8.300 14.200l3-7.600 3 7.600M9.300 11.700h4"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><rect x="0.5" y="2.500" width="37" height="19" rx="9.500" fill="#1E1B4B"/><rect x="0.5" y="0.5" width="37" height="18.500" rx="9.250" fill="#5B34DB"/><rect x="1" y="0.8" width="36" height="15.500" rx="7.750" fill="#3F5FEA"/><rect x="1.800" y="1" width="34.400" height="11" rx="5.500" fill="#5C8DF8"/><rect x="0.5" y="0.5" width="37" height="18.500" rx="9.250" fill="none" stroke="#BFD7FF" stroke-opacity="0.75"/><path d="M9 2.300h20" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.300" stroke-linecap="round"/><g fill="none" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(11.500 2.300)" stroke="#1E1B4B" stroke-opacity="0.8">${letras}</g><g transform="translate(11 1.500)" stroke="#FFFFFF">${letras}</g></g></svg>`
})()
// Ícone do topo que acabou de ser clicado: do mesmo tamanho, verde com ✓.
export const ICONE_CLICADO = `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><rect x="0.5" y="0.5" width="37" height="21" rx="10.5" fill="${TONS.clicado[0]}" stroke="${TONS.clicado[2]}"/><path d="M13 11.500l4 4 8-9" fill="none" stroke="#FFFFFF" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`
export const botaoIcone = (nome: keyof typeof TRACOS | 'Idioma') => ({
  width: 38,
  height: 22,
  alt: nome,
  source: nome === 'Idioma' ? IDIOMA_3D : `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><rect x="0.5" y="0.5" width="37" height="21" rx="10.5" fill="${nome === 'Mudo' ? '#7F1D1D' : '#2B3D5E'}" stroke="#FFFFFF" stroke-opacity="0.4"/><g transform="translate(11 3)" fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">${TRACOS[nome]}</g></svg>`,
})

// Backup em andamento: do computador para o dispositivo. O OpenCode usa o mesmo desenho, em gui/desenhos/sinal-*.
export const SINAL_BACKUP = {
  vivo: '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" viewBox="0 0 104 20"><style>@media (prefers-reduced-motion: reduce){.vivo{display:none}}</style><path d="M28 10h48" stroke="#24405F" stroke-width="2.400" stroke-linecap="round"/><g class="vivo"><circle cx="28" cy="10" r="2.8" fill="#38BDF8" opacity="0"><animate attributeName="cx" values="28;76" dur="1.5s" begin="-0.25s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.5s" begin="-0.25s" repeatCount="indefinite"/></circle><circle cx="28" cy="10" r="2.8" fill="#818CF8" opacity="0"><animate attributeName="cx" values="28;76" dur="1.5s" begin="-1.25s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.5s" begin="-1.25s" repeatCount="indefinite"/></circle><circle cx="28" cy="10" r="2.8" fill="#C084FC" opacity="0"><animate attributeName="cx" values="28;76" dur="1.5s" begin="-0.75s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.5s" begin="-0.75s" repeatCount="indefinite"/></circle></g><g fill="none" stroke="#7DD3FC" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.500" width="16" height="10" rx="1.500"/><path d="M1.500 16.500h21"/><rect x="82.500" y="4" width="19" height="12" rx="2.500"/><path d="M86.500 12.800h5"/><circle cx="97" cy="12.800" r="1.400" fill="#7DD3FC" stroke="none"><animate class="vivo" attributeName="opacity" values="1;0.2;1" dur="0.5s" repeatCount="indefinite"/></circle></g></svg>',
  parado: '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" viewBox="0 0 104 20"><path d="M28 10h48" stroke="#24405F" stroke-width="2.400" stroke-linecap="round"/><circle cx="34" cy="10" r="2.6" fill="#38BDF8"/><circle cx="52" cy="10" r="2.6" fill="#818CF8"/><circle cx="70" cy="10" r="2.6" fill="#C084FC"/><g fill="none" stroke="#7DD3FC" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.500" width="16" height="10" rx="1.500"/><path d="M1.500 16.500h21"/><rect x="82.500" y="4" width="19" height="12" rx="2.500"/><path d="M86.500 12.800h5"/><circle cx="97" cy="12.800" r="1.400" fill="#7DD3FC" stroke="none"></circle></g></svg>',
  // Com os efeitos do Windows desligados, nada desliza: os pontos só acendem em sequência.
  calmo: '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" viewBox="0 0 104 20"><path d="M28 10h48" stroke="#24405F" stroke-width="2.400" stroke-linecap="round"/><circle cx="34" cy="10" r="2.6" fill="#38BDF8"><animate attributeName="opacity" values="1;0.15;0.15;1" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="52" cy="10" r="2.6" fill="#818CF8"><animate attributeName="opacity" values="0.15;1;0.15;0.15" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="70" cy="10" r="2.6" fill="#C084FC"><animate attributeName="opacity" values="0.15;0.15;1;0.15" dur="1.2s" repeatCount="indefinite"/></circle><g fill="none" stroke="#7DD3FC" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.500" width="16" height="10" rx="1.500"/><path d="M1.500 16.500h21"/><rect x="82.500" y="4" width="19" height="12" rx="2.500"/><path d="M86.500 12.800h5"/><circle cx="97" cy="12.800" r="1.400" fill="#7DD3FC" stroke="none"></circle></g></svg>',
  alerta: '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" viewBox="0 0 104 20"><path d="M28 10h48" stroke="#24405F" stroke-width="2.400" stroke-linecap="round"/><circle cx="34" cy="10" r="2.6" fill="#57534E"/><circle cx="52" cy="10" r="2.6" fill="#57534E"/><circle cx="70" cy="10" r="2.6" fill="#57534E"/><g fill="none" stroke="#FDE047" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.500" width="16" height="10" rx="1.500"/><path d="M1.500 16.500h21"/><rect x="82.500" y="4" width="19" height="12" rx="2.500"/><path d="M86.500 12.800h5"/><circle cx="97" cy="12.800" r="1.400" fill="#FDE047" stroke="none"></circle></g></svg>',
  feito: '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" viewBox="0 0 104 20"><path d="M28 10h48" stroke="#24405F" stroke-width="2.400" stroke-linecap="round"/><path d="M28 10h48" stroke="#22C55E" stroke-width="2.4"/><g fill="none" stroke="#4ADE80" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.500" width="16" height="10" rx="1.500"/><path d="M1.500 16.500h21"/><rect x="82.500" y="4" width="19" height="12" rx="2.500"/><path d="M87 10.500l3 3 6-7" stroke-width="2"/></g></svg>',
}

// Ícones dos blocos dos Controles. O OpenCode usa os mesmos traços, em gui/desenhos/bloco-*.svg.
const TRACOS_BLOCO = {
  Execução: '<circle cx="8" cy="8" r="6.2"/><path d="M6.600 5.400l4 2.600-4 2.600z"/>',
  Leitura: '<path d="M8 4.200C6.500 3 4.300 2.700 2 3v9.500c2.300-.3 4.500 0 6 1.200 1.500-1.200 3.700-1.500 6-1.200V3c-2.300-.3-4.500 0-6 1.200zM8 4.200v9.500"/>',
  Áudio: '<path d="M2.500 6.200h2.300L8 3.500v9L4.800 9.800H2.500z"/><path d="M10.300 6.100a2.700 2.700 0 0 1 0 3.800M12.200 4.300a5.300 5.300 0 0 1 0 7.400"/>',
  'Modo Revezamento': '<path d="M2.500 6h10.500l-2.600-2.600M13.500 10H3l2.600 2.600"/>',
  Backup: '<rect x="2" y="4" width="12" height="8" rx="1.5"/><path d="M4.500 9.500h3.500M11.300 9.500h.1"/>',
  'Avisos e tela': '<path d="M4 11V7a4 4 0 0 1 8 0v4l1.200 1.300H2.800zM6.700 14.200h2.600"/>',
}
export type Bloco = keyof typeof TRACOS_BLOCO
export const iconeDoBloco = (nome: Bloco, cor: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><g fill="none" stroke="${cor}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${TRACOS_BLOCO[nome]}</g></svg>`
// Quem cria os prompts, no resumo do Modo Revezamento. No OpenCode, gui/desenhos/etapa-criar.svg.
export const LAPIS = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><g fill="none" stroke="#C4B5FD" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13l.7-3 7.100-7.100 2.300 2.300L6 12.300zM9.300 4.400l2.300 2.300"/></g></svg>`

// Olho aberto: a pessoa já abriu o relatório. Olho fechado: ainda não.
const olho = (cor: string, dentro: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><g fill="none" stroke="${cor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${dentro}</g></svg>`
export const OLHO = {
  aberto: olho('#4ADE80', '<path d="M1.500 9C3.300 5.700 6 4 9 4s5.700 1.700 7.500 5c-1.800 3.300-4.500 5-7.500 5S3.300 12.300 1.500 9z"/><circle cx="9" cy="9" r="2.300" fill="#4ADE80"/>'),
  fechado: olho('#FBBF24', '<path d="M1.500 7C3.300 10.300 6 12 9 12s5.700-1.700 7.500-5M9 12v2.800M4.700 10.900l-1.400 2.200M13.300 10.900l1.400 2.200"/>'),
}

export type Termometro = { total: number; feitos: number; quantos: number; atual: { titulo: string; parte: number; fase: string; tempo: string } | null }
const porcento = (parte: number, exato: boolean) => `${exato ? '' : '~'}${Math.round(parte * 100)}%`
export const lerTermometro = ({ total, feitos, quantos, atual }: Termometro) =>
  `Total ${porcento(total, !atual)}, ${feitos} de ${quantos} ${quantos === 1 ? 'concluído' : 'concluídos'}${atual ? `; ${atual.titulo} ${atual.fase} ${porcento(atual.parte, false)}` : ''}`

// Termômetro deitado: o bulbo traz o total, o tubo de vidro enche até ele e a barra de baixo é o prompt atual.
export const termometro = (t: Termometro, anima: boolean) => {
  const [x0, x1, fim] = [58, 388, !t.atual]
  const comprimento = x1 - x0
  const cheio = Math.max(14, comprimento * t.total)
  const cores = fim ? ['#16A34A', '#4ADE80', '#86EFAC'] : ['#3B82F6', '#A855F7', '#FB923C']
  const bulbo = fim ? ['#BBF7D0', '#22C55E', '#14532D'] : ['#BFDBFE', '#3B82F6', '#1E1B6B']
  const direita = (y: number, tamanho: number, peso: number, cor: string, valor: string) =>
    texto(x1 - Math.round((largura(valor) * tamanho) / 12), y, tamanho, peso, cor, valor)
  const centro = (y: number, tamanho: number, valor: string) =>
    texto(34 - Math.round((largura(valor) * tamanho) / 24), y, tamanho, 700, '#FFFFFF', valor)
  const bolha = (i: number) => {
    const [y, dur] = [[31, 39, 34][i]!, 2.6 + i * 0.7]
    return `<circle cx="${x0}" cy="${y}" r="${[2, 1.4, 1.7][i]}" fill="#FFFFFF" opacity="0"><animate attributeName="cx" values="${x0};${(x0 + cheio - 8).toFixed(0)}" dur="${dur}s" begin="${i * 0.6}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.75;0" dur="${dur}s" begin="${i * 0.6}s" repeatCount="indefinite"/></circle>`
  }
  // Uma marca no fim de cada prompt; a concluída leva um visto.
  const marcas = Array.from({ length: t.quantos }, (_, i) => {
    const x = x0 + (comprimento * (i + 1)) / t.quantos - (i + 1 === t.quantos ? 9 : 0)
    return i < t.feitos
      ? `<circle cx="${x.toFixed(1)}" cy="35" r="6.5" fill="#15803D" stroke="#DCFCE7" stroke-width="1.2"/><path d="M${(x - 2.8).toFixed(1)} 35.200l2 2.200 3.800-4.300" fill="none" stroke="#FFFFFF" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<circle cx="${x.toFixed(1)}" cy="35" r="3" fill="#0B1220" stroke="#7C8FAE" stroke-width="1.2"/>`
  }).join('')
  const parte = t.atual ? Math.max(8, comprimento * t.atual.parte) : 0
  const altura = t.atual ? 88 : 68
  return {
    alt: lerTermometro(t),
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="${Math.round((altura * 560) / 396)}" viewBox="0 0 396 ${altura}"><style>@media (prefers-reduced-motion: reduce){.vivo{display:none}}</style><defs><linearGradient id="a" gradientUnits="userSpaceOnUse" x1="${x0}" y1="0" x2="${x1}" y2="0"><stop offset="0" stop-color="${cores[0]}"/><stop offset="0.55" stop-color="${cores[1]}"/><stop offset="1" stop-color="${cores[2]}"/></linearGradient><radialGradient id="b" cx="0.35" cy="0.28" r="0.85"><stop offset="0" stop-color="${bulbo[0]}"/><stop offset="0.45" stop-color="${bulbo[1]}"/><stop offset="1" stop-color="${bulbo[2]}"/></radialGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1220"/><stop offset="1" stop-color="#31446A"/></linearGradient></defs>${
      `<rect x="40" y="24" width="${x1 - 40}" height="22" rx="11" fill="url(#g)" stroke="#7C8FAE" stroke-opacity="0.8"/>`}${
      `<rect x="44" y="27" width="${(x0 - 44 + cheio - 3).toFixed(1)}" height="16" rx="8" fill="url(#a)"/><rect x="60" y="29" width="${Math.max(4, cheio - 14).toFixed(1)}" height="3.5" rx="1.700" fill="#FFFFFF" opacity="0.38"/>`}${
      anima && !fim ? `<g class="vivo"><circle cx="${(x0 + cheio - 11).toFixed(1)}" cy="35" r="8" fill="#FFFFFF" opacity="0.3"><animate attributeName="opacity" values="0.1;0.6;0.1" dur="1.6s" repeatCount="indefinite"/></circle>${[0, 1, 2].map(bolha).join('')}</g>` : ''}${marcas}${
      `<circle cx="34" cy="35" r="32" fill="${cores[0]}" opacity="0.22">${anima && !fim ? '<animate class="vivo" attributeName="opacity" values="0.1;0.38;0.1" dur="2.4s" repeatCount="indefinite"/>' : ''}</circle><circle cx="34" cy="35" r="28" fill="url(#b)" stroke="#DBEAFE" stroke-opacity="0.75" stroke-width="1.2"/><path d="M15 26A21 21 0 0 1 31 13" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>`}${
      centro(40, t.total >= 1 ? 17 : 18, porcento(t.total, fim))}${centro(52, 9, 'TOTAL')}${
      texto(72, 16, 12, 600, '#E6EDF7', `${t.feitos} de ${t.quantos} ${t.quantos === 1 ? 'concluído' : 'concluídos'}`)}${
      t.atual
        ? `${direita(16, 11, 400, '#A3B3C9', t.atual.tempo)}${texto(72, 66, 12, 700, t.atual.fase === 'finalizando' ? '#86EFAC' : '#7DD3FC', `${t.atual.titulo} ${t.atual.fase}`)}${direita(66, 13, 700, '#FFFFFF', porcento(t.atual.parte, false))}<rect x="70" y="73" width="${x1 - 70}" height="9" rx="4.5" fill="url(#g)" stroke="#4A6085"/><rect x="71" y="74" width="${Math.min(x1 - 72, parte * ((x1 - 72) / comprimento)).toFixed(1)}" height="7" rx="3.5" fill="${t.atual.fase === 'finalizando' ? '#22C55E' : '#0EA5E9'}">${anima ? '<animate class="vivo" attributeName="opacity" values="1;0.65;1" dur="1.4s" repeatCount="indefinite"/>' : ''}</rect>`
        : texto(72, 62, 12, 700, '#86EFAC', 'Tudo concluído')}</svg>`,
  }
}

const CORES_FASE = {
  execucao: ['#1D4ED8', '#3B82F6', '#93C5FD'], leitura: ['#C2410C', '#F97316', '#FDBA74'], fechado: ['#15803D', '#22C55E', '#86EFAC'], alerta: ['#B91C1C', '#F87171', '#FCA5A5'],
} as const
export const lerFases = ({ frase, passos }: Fases) => `${frase}. ${passos.map(p => `${p.nome}: ${p.quem || 'falta'}${p.estado === 'agora' ? ', agora' : p.estado === 'vez' ? ', é a vez' : ''}`).join('; ')}`

// Quadro das fases: a frase diz quem trabalha agora; embaixo, os quatro passos com o nome de cada um.
export const quadroDeFases = (f: Fases, tempo: string, anima: boolean) => {
  const [forte, viva, clara] = CORES_FASE[f.tom]
  const vivo = f.passos.some(p => p.estado === 'agora')
  const corDo = (i: number) => CORES_FASE[i === 2 ? 'leitura' : i === 3 ? 'fechado' : 'execucao']
  const meio = (x: number, y: number, tamanho: number, peso: number, cor: string, valor: string) =>
    texto(x - Math.round((largura(valor) * tamanho) / 24), y, tamanho, peso, cor, valor)
  const wTempo = Math.round((largura(tempo) * 11) / 12)
  // Título comprido, como o de um adendo, diminui a letra em vez de passar por cima do tempo.
  const letra = Math.min(15, (340 - wTempo) / (largura(f.frase) / 12))
  // O VS Code põe os desenhos na mesma página: cada tom tem o próprio nome de degradê.
  const degrade = `fase-${f.tom}`
  const X = [52, 149, 247, 344]
  const trilho = X.slice(1).map((x, i) => {
    const alvo = f.passos[i + 1]!.estado
    const [, media, clarinha] = alvo === 'alerta' ? CORES_FASE.alerta : corDo(i + 1)
    const linha = `x1="${X[i]! + 17}" y1="62" x2="${x - 17}" y2="62" stroke-linecap="round"`
    return alvo === 'falta' ? `<line ${linha} stroke="#33445F" stroke-width="3"/>`
      : alvo === 'agora' && anima ? `<line ${linha} stroke="${media}" stroke-opacity="0.3" stroke-width="3"/><line ${linha} stroke="${clarinha}" stroke-width="3" stroke-dasharray="6 10"><animate class="vivo" attributeName="stroke-dashoffset" values="16;0" dur="0.8s" repeatCount="indefinite"/></line>`
      : `<line ${linha} stroke="${media}" stroke-width="3"/>`
  }).join('')
  const passos = f.passos.map(({ nome, quem, estado }, i) => {
    const x = X[i]!
    const [fundo, borda, letraClara] = estado === 'alerta' ? CORES_FASE.alerta : corDo(i)
    const ativo = estado === 'agora' || estado === 'vez' || estado === 'alerta'
    const halo = estado === 'agora' ? `<circle cx="${x}" cy="62" r="19" fill="${borda}" opacity="0.28">${anima ? '<animate class="vivo" attributeName="r" values="15;22;15" dur="1.8s" repeatCount="indefinite"/><animate class="vivo" attributeName="opacity" values="0.45;0.1;0.45" dur="1.8s" repeatCount="indefinite"/>' : ''}</circle>` : ''
    const bola = estado === 'falta'
      ? `<circle cx="${x}" cy="62" r="13" fill="#131C2E" stroke="#4A6085" stroke-width="1.5"/>${meio(x, 66, 12, 600, '#A3B3C9', `${i + 1}`)}`
      : `<circle cx="${x}" cy="62" r="14" fill="${estado === 'vez' ? '#131C2E' : fundo}" stroke="${estado === 'agora' ? '#FFFFFF' : borda}" stroke-width="${ativo ? 2 : 1.2}"/>${
        estado === 'feita' ? `<path d="M${x - 5.5} 62.500l4 4.200 7.500-8.700" fill="none" stroke="#FFFFFF" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`
        : meio(x, 66.500, 13, 700, '#FFFFFF', estado === 'alerta' ? '!' : `${i + 1}`)}`
    return `${halo}${bola}${meio(x, 92, 11.500, ativo ? 700 : 600, ativo ? '#FFFFFF' : estado === 'falta' ? '#A3B3C9' : '#E6EDF7', nome)}${quem ? meio(x, 106, 10.500, ativo ? 700 : 400, estado === 'falta' ? '#A3B3C9' : letraClara, quem) : ''}`
  }).join('')
  return {
    alt: lerFases(f),
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="167" viewBox="0 0 396 118">${vivo && anima ? '<style>@media (prefers-reduced-motion: reduce){.vivo{display:none}}</style>' : ''}<defs><linearGradient id="${degrade}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${forte}" stop-opacity="0.55"/><stop offset="0.6" stop-color="#101A2E"/><stop offset="1" stop-color="#0B1220"/></linearGradient></defs><rect x="1" y="1" width="394" height="116" rx="12" fill="#0B1220"/><rect x="1" y="1" width="394" height="116" rx="12" fill="url(#${degrade})" stroke="${viva}" stroke-width="1.5"/><circle cx="19" cy="22" r="5" fill="${vivo ? '#4ADE80' : clara}">${vivo && anima ? '<animate class="vivo" attributeName="opacity" values="1;0.25;1" dur="1.2s" repeatCount="indefinite"/>' : ''}</circle>${
      texto(31, 27, Number(letra.toFixed(1)), 700, '#FFFFFF', f.frase)}${tempo ? texto(382 - wTempo, 26, 11, 400, '#D3DDEC', tempo) : ''}${trilho}${passos}</svg>`,
  }
}

// ---- Skins ----
const miniatura = (dentro: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="48" viewBox="0 0 72 48"><rect x="0.5" y="0.5" width="71" height="47" rx="5" fill="#0B1220" stroke="#4A6085"/><path d="M5 6.500h62" stroke="#33445F" stroke-width="4" stroke-linecap="round"/>${dentro}</svg>`
const tres = (y: number) => `<rect x="4" y="${y}" width="19" height="8" rx="2" fill="#6D28D9"/><rect x="26" y="${y}" width="19" height="8" rx="2" fill="#1D4ED8"/><rect x="48" y="${y}" width="20" height="8" rx="2" fill="#C2410C"/>`
const riscos = (ys: number[], x = 5) => ys.map(y => `<path d="M${x} ${y}h34" stroke="#7DB4FF" stroke-width="2"/><path d="M56 ${y}h11" stroke="#4ADE80" stroke-width="2"/>`).join('')
// O OpenCode usa os mesmos desenhos, em gui/desenhos/skin-*.svg.
export const MINIATURA = {
  C: miniatura(`${tres(11)}<path d="M5 24h11M21 24h11M37 24h11M53 24h13" stroke="#FDE047" stroke-width="5"/><path d="M8 30v14" stroke="#33445F" stroke-width="2"/><circle cx="8" cy="31" r="2" fill="#3B82F6"/><circle cx="8" cy="37" r="2" fill="#22C55E"/><circle cx="8" cy="43" r="2" fill="#22C55E"/>${riscos([31, 37, 43], 14)}`),
  A: miniatura(`${tres(11)}${riscos([25, 31, 37, 43])}`),
  B: miniatura(`${tres(11)}<rect x="4" y="22" width="19" height="6" rx="2" fill="#1D4ED8"/><path d="M28 25h11M43 25h11M58 25h9" stroke="#A3B3C9" stroke-width="2"/>${riscos([33, 38, 43])}`),
  D: miniatura(`<rect x="4" y="11" width="19" height="22" rx="2" fill="#2B2650" stroke="#A78BFA"/><rect x="26" y="11" width="19" height="22" rx="2" fill="#1A2D52" stroke="#3B82F6"/><rect x="48" y="11" width="20" height="22" rx="2" fill="#38281F" stroke="#F97316"/><path d="M6 40h13M26 40h13M46 40h13" stroke="#4ADE80" stroke-width="5" stroke-linecap="round"/>`),
  E: miniatura('<rect x="4" y="11" width="64" height="16" rx="3" fill="#241C4A" stroke="#4F6FD0"/><circle cx="13" cy="19" r="5" fill="none" stroke="#3B82F6" stroke-width="2"/><path d="M23 17h26M23 22h16" stroke="#E6EDF7" stroke-width="2"/><path d="M5 32h62M5 38h62M5 44h62" stroke="#33445F" stroke-width="3"/>'),
  classica: miniatura('<rect x="4" y="11" width="64" height="7" rx="2" fill="#131C2E" stroke="#33445F"/><path d="M5 23h22M31 23h16" stroke="#FFFFFF" stroke-width="4"/><path d="M5 31h62M5 37h62M5 43h62" stroke="#33445F" stroke-width="3"/>'),
}
// A linha do tempo: o risco liga um ponto ao outro, sem sobrar nas pontas.
export const pontoDaLinha = (cor: string, primeiro: boolean, ultimo: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="38" viewBox="0 0 14 38"><path d="M7 ${primeiro ? 19 : 0}V${ultimo ? 19 : 38}" stroke="#33445F" stroke-width="2"/><circle cx="7" cy="19" r="4.500" fill="${cor}"/></svg>`
const semSinais = (texto: string) => texto.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
// O anel da skin Foco: a versão no meio e quanto do caminho ela já andou.
export const anel = (titulo: string, legenda: string, parte: number, cor: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88"><circle cx="44" cy="44" r="37" fill="none" stroke="#24385C" stroke-width="7"/><circle cx="44" cy="44" r="37" fill="none" stroke="${cor}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${Math.round(232.5 * parte)} 233" transform="rotate(-90 44 44)"/><text x="44" y="${legenda ? 44 : 50}" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, sans-serif" font-weight="700" font-size="${titulo.length > 5 ? 14 : 18}">${semSinais(titulo)}</text><text x="44" y="59" text-anchor="middle" fill="#A3B3C9" font-family="Segoe UI, sans-serif" font-size="10">${semSinais(legenda)}</text></svg>`
