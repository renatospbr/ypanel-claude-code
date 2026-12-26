// Botões do Claude Desktop em SVG: compactos e com a mesma cor em qualquer tema do aplicativo.

export type Tom = 'principal' | 'neutro' | 'perigo'
// Fundo (de cima para baixo), contorno e texto.
export const TONS: Record<Tom, [string, string, string, string]> = {
  principal: ['#2F6BEB', '#1D4ED8', '#6EA0FF', '#FFFFFF'],
  neutro: ['#2B3D5E', '#1F2E49', '#4A6085', '#E6EDF7'],
  perigo: ['#4A1D2A', '#38141F', '#8F3B4F', '#FECACA'],
}
const ALTURA = 24

// Largura aproximada em 12 px; `textLength` ajusta o texto a ela em qualquer fonte.
const largura = (texto: string) =>
  [...texto].reduce((n, c) => n + (/[ilj.,:;|!'()ftr ]/.test(c) ? 4.1 : /[mwMW]/.test(c) ? 10 : /[A-Z0-9]/.test(c) ? 7.5 : 6.6), 0)
const escapar = (texto: string) => texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const pilula = (texto: string, tom: Tom) => {
  const [alto, baixo, borda, cor] = TONS[tom]
  const w = Math.round(largura(texto))
  const width = w + 22
  return {
    width,
    height: ALTURA,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${ALTURA}" viewBox="0 0 ${width} ${ALTURA}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${alto}"/><stop offset="1" stop-color="${baixo}"/></linearGradient></defs><rect x="0.5" y="0.5" width="${width - 1}" height="${ALTURA - 1}" rx="11.5" fill="url(#g)" stroke="${borda}"/><path d="M12 1.8H${width - 12}" stroke="#FFFFFF" stroke-opacity="0.22" stroke-linecap="round"/><text x="11" y="16.2" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-family="Segoe UI, system-ui, sans-serif" font-size="12" font-weight="600" fill="${cor}">${escapar(texto)}</text></svg>`,
  }
}

const interruptor = (ligado: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="20" viewBox="0 0 36 20"><rect x="0.5" y="0.5" width="35" height="19" rx="9.5" fill="${ligado ? '#16A34A' : '#1F2E49'}" stroke="${ligado ? '#4ADE80' : '#7C8FAE'}"/><circle cx="${ligado ? 26 : 10}" cy="10" r="6.5" fill="${ligado ? '#FFFFFF' : '#A3B3C9'}"/></svg>`
export const CHAVE = { ligada: interruptor(true), desligada: interruptor(false) }

const FONTE = 'font-family="Segoe UI, system-ui, sans-serif"'
const texto = (x: number, y: number, tamanho: number, peso: number, cor: string, valor: string) =>
  `<text x="${x}" y="${y}" textLength="${Math.round((largura(valor) * tamanho) / 12)}" lengthAdjust="spacingAndGlyphs" ${FONTE} font-size="${tamanho}" font-weight="${peso}" fill="${cor}">${escapar(valor)}</text>`

export const NOME = 'YPanel - Mod · View Monitor'
// Logo: um monitor com o Y na tela e o ponto verde de "ao vivo"; ao lado, o nome e a versão num selo com degradê.
export const topo = (versao: string) => {
  const wNome = Math.round((largura('YPanel') * 17) / 12)
  const rotulo = `v${versao}`
  const wSelo = Math.round((largura(rotulo) * 11) / 12) + 16
  const x = 42 + wNome + 6 + Math.round((largura('Mod') * 13) / 12) + 9
  const width = versao ? x + wSelo + 1 : x
  return {
    width,
    height: 34,
    alt: versao ? `${NOME}, versão ${versao}` : NOME,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="34" viewBox="0 0 ${width} 34"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B82F6"/><stop offset="1" stop-color="#7C3AED"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1D4ED8"/><stop offset="1" stop-color="#6D28D9"/></linearGradient></defs><rect x="1" y="1" width="32" height="32" rx="9" fill="url(#a)"/><rect x="5.500" y="6" width="23" height="17.500" rx="3.500" fill="#0B1220" stroke="#FFFFFF" stroke-width="1.600"/><path d="M17 23.500v4M12 28h10" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><path d="M12 9.800l5 5.400 5-5.400M17 15.200v5" fill="none" stroke="#7DB4FF" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25.400" cy="20.300" r="1.500" fill="#4ADE80"/>${
      texto(42, 16, 17, 700, '#F1F5FD', 'YPanel')}${texto(42 + wNome + 6, 16, 13, 600, '#C4B5FD', 'Mod')}${texto(42, 29.500, 11, 400, '#A3B3C9', 'View Monitor')}${
      versao ? `<rect x="${x}" y="2.500" width="${wSelo}" height="17" rx="8.5" fill="url(#b)" stroke="#8FB4FF" stroke-opacity="0.7"/>${texto(x + 8, 14.800, 11, 600, '#FFFFFF', rotulo)}` : ''}</svg>`,
  }
}

// Selo do cabeçalho, na altura do selo da versão. O sinal: ponto fixo, ponto piscando, pausa ou retomar.
export const seloRedondo = (fundo: string, valor: string, sinal: 'fixo' | 'pisca' | 'pausar' | 'retomar' = 'fixo') => {
  const width = Math.round((largura(valor) * 11) / 12) + 28
  const desenho = {
    fixo: '<circle cx="11" cy="8.500" r="2.800" fill="#FFFFFF"/>',
    pisca: '<circle cx="11" cy="8.500" r="2.800" fill="#FFFFFF"><animate attributeName="opacity" values="1;0.15;1" dur="1.4s" repeatCount="indefinite"/></circle><circle cx="11" cy="8.500" r="2.800" fill="none" stroke="#FFFFFF"><animate attributeName="r" values="2.8;5.8" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.8;0" dur="1.4s" repeatCount="indefinite"/></circle>',
    pausar: '<path d="M9.200 5.500v6M12.800 5.500v6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>',
    retomar: '<path d="M8.500 5l6 3.500-6 3.500z" fill="#FFFFFF"/>',
  }[sinal]
  return {
    width,
    height: 17,
    alt: valor,
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="17" viewBox="0 0 ${width} 17"><rect x="0.5" y="0.5" width="${width - 1}" height="16" rx="8" fill="${fundo}" stroke="#FFFFFF" stroke-opacity="0.4"/>${desenho}${texto(19, 12.300, 11, 600, '#FFFFFF', valor)}</svg>`,
  }
}

// Olho aberto: a pessoa já abriu o relatório. Olho fechado: ainda não.
const olho = (cor: string, dentro: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><g fill="none" stroke="${cor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${dentro}</g></svg>`
export const OLHO = {
  aberto: olho('#4ADE80', '<path d="M1.500 9C3.300 5.700 6 4 9 4s5.700 1.700 7.500 5c-1.800 3.300-4.500 5-7.500 5S3.300 12.300 1.500 9z"/><circle cx="9" cy="9" r="2.300" fill="#4ADE80"/>'),
  fechado: olho('#FBBF24', '<path d="M1.500 7C3.300 10.300 6 12 9 12s5.700-1.700 7.500-5M9 12v2.800M4.700 10.900l-1.400 2.200M13.300 10.900l1.400 2.200"/>'),
}

// Seta num círculo: para baixo abre a seção, para cima fecha.
const seta = (caminho: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22"><circle cx="11" cy="11" r="10.5" fill="#2B3D5E" stroke="#6EA0FF"/><path d="${caminho}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
export const SETA = { abrir: seta('M6.8 9.2l4.200 4.200 4.200-4.200'), fechar: seta('M6.8 12.800l4.200-4.200 4.200 4.200') }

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
