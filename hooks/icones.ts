// Ícones 3D em SVG, só desenho: sem script, sem rede e sem arquivo externo.
// O programa que mostra o painel anima e para sozinho quando ele não está visível.

const QUADROS = 12
const f = (n: number) => n.toFixed(1)
const ponto = (x: number, y: number) => `${f(x)},${f(y)}`
const quadros = <T>(fn: (parte: number) => T) => Array.from({ length: QUADROS + 1 }, (_, i) => fn(i / QUADROS))
const animar = (atributo: string, valores: string[], dur: string, resto = '') =>
  `<animate attributeName="${atributo}" values="${valores.join(';')}" dur="${dur}" repeatCount="indefinite"${resto}/>`

// `parado` aparece no lugar de `vivo` para quem pediu menos movimento.
const svg = (animado: boolean, vivo: string, parado: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${
    animado
      ? `<style>@media (prefers-reduced-motion: reduce){.vivo{display:none}.parado{display:inline}}</style><g class="vivo">${vivo}</g><g class="parado" display="none">${parado}</g>`
      : parado
  }</svg>`

// ---- Cubo girando: processamento ----
const RAIO = 15
const ALTURA = 17
const canto = (graus: number, alto: boolean) => {
  const a = (graus * Math.PI) / 180
  return ponto(24 + RAIO * Math.cos(a), 25 + RAIO * 0.5 * Math.sin(a) + (alto ? -ALTURA / 2 : ALTURA / 2))
}
const lado = (inicio: number, giro: number) =>
  [canto(inicio + giro, true), canto(inicio + 90 + giro, true), canto(inicio + 90 + giro, false), canto(inicio + giro, false)].join(' ')
const topo = (giro: number) => [0, 90, 180, 270].map(c => canto(c + giro, true)).join(' ')
// Luz vinda da esquerda: a face clareia ao passar por ali.
const tom = (inicio: number, giro: number) => {
  const luz = Math.max(0, Math.cos(((inicio + 45 + giro - 135) * Math.PI) / 180))
  return `rgb(${[29, 78, 200].map((c, i) => Math.round(c + ([96, 165, 250][i]! - c) * luz)).join(',')})`
}
const TRACO = 'stroke="#DBEAFE" stroke-width="0.7" stroke-linejoin="round"'
const cubo = (vivo: boolean) => {
  const base = 25
  const face = (inicio: number) =>
    `<polygon points="${lado(inicio, base)}" fill="${tom(inicio, base)}" ${TRACO}>${
      vivo ? animar('points', quadros(p => lado(inicio, p * 90)), '2.4s') + animar('fill', quadros(p => tom(inicio, p * 90)), '2.4s') : ''
    }</polygon>`
  const faisca = (x: number, y: number, atraso: number) =>
    `<circle cx="${x}" cy="${y}" r="1.3" fill="#93C5FD" opacity="0">${
      animar('cy', [f(y), f(y - 12)], '2.4s', ` begin="${atraso}s"`) + animar('opacity', ['0', '0.9', '0'], '2.4s', ` begin="${atraso}s"`)
    }</circle>`
  // Os três lados possíveis, do fundo para a frente; os de trás ficam cobertos.
  return `<ellipse cx="24" cy="38" rx="19" ry="7" fill="#3B82F6" opacity="0.22">${vivo ? animar('opacity', ['0.12', '0.32', '0.12'], '2.4s') : ''}</ellipse>${
    face(270)}${face(90)}${face(0)}<polygon points="${topo(base)}" fill="#BFDBFE" ${TRACO}>${vivo ? animar('points', quadros(p => topo(p * 90)), '2.4s') : ''}</polygon>${
    vivo ? faisca(6, 32, 0) + faisca(42, 30, 0.8) + faisca(39, 18, 1.6) : ''}`
}

// ---- Livro folheando com lupa: leitura ----
const folha = (parte: number) => {
  const a = parte * Math.PI
  const [x, y] = [18 * Math.cos(a), -11 * Math.sin(a)]
  return [ponto(24, 17), ponto(24 + x, 13 + y), ponto(24 + x, 33 + y), ponto(24, 38)].join(' ')
}
const linhas = (d: (y: number) => string) => [18, 22, 26, 30].map(y => `<path d="${d(y)}" stroke="#9A3412" stroke-width="1.1" opacity="0.7"/>`).join('')
const livro = (vivo: boolean) =>
  `<ellipse cx="24" cy="41" rx="20" ry="4.5" fill="#F97316" opacity="0.2"/>${
    '<polygon points="24,20 3,15 3,37 24,42 45,37 45,15" fill="#C2410C" stroke="#FDBA74" stroke-width="0.7" stroke-linejoin="round"/>'}${
    '<polygon points="24,17 6,13 6,33 24,38" fill="#FFEDD5"/><polygon points="24,17 42,13 42,33 24,38" fill="#FED7AA"/>'}${
    linhas(y => `M9 ${y - 1.5}L21 ${y + 1.2}`)}${linhas(y => `M27 ${y + 1.2}L39 ${y - 1.5}`)}${
    vivo ? `<polygon points="${folha(0)}" fill="#FFF7ED" stroke="#FDBA74" stroke-width="0.6">${animar('points', quadros(folha), '2.8s')}</polygon>` : ''}${
    '<g>'}${vivo ? '<animateTransform attributeName="transform" type="translate" values="0 0;9 2;0 5;9 7;0 0" dur="5.6s" repeatCount="indefinite"/>' : ''}${
    '<path d="M22 28L27 34" stroke="#E2E8F0" stroke-width="2.8" stroke-linecap="round"/><circle cx="17" cy="22" r="6.5" fill="#7DD3FC" fill-opacity="0.35" stroke="#E2E8F0" stroke-width="2"/><path d="M13.5 20.5A4 4 0 0 1 17 17.8" stroke="#FFFFFF" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>'}`

const par = (desenho: (vivo: boolean) => string) => ({ animado: svg(true, desenho(true), desenho(false)), parado: svg(false, '', desenho(false)) })
export const CUBO = par(cubo)
export const LIVRO = par(livro)

// ---- Engrenagem girando: sessão trabalhando ----
const DENTES = 8
const engrenagem = Array.from({ length: DENTES }, (_, i) =>
  [[-15, 14], [-9, 20], [9, 20], [15, 14]].map(([graus, raio]) => {
    const a = ((i * 360) / DENTES + graus!) * (Math.PI / 180)
    return ponto(raio! * Math.cos(a), raio! * Math.sin(a))
  }).join(' ')).join(' ')
const FURO = 'M6 0A6 6 0 1 0 -6 0A6 6 0 1 0 6 0Z'
const roda = (vivo: boolean) => {
  // Camadas empilhadas dão a espessura; o achatamento dá a inclinação.
  const camada = (y: number, cor: string, traco = '') =>
    `<g transform="translate(24 ${y}) scale(1 0.8)"><g><path d="M${engrenagem.replace(/ /g, 'L')}Z${FURO}" fill="${cor}" fill-rule="evenodd" ${traco}/>${
      vivo ? '<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/>' : ''}</g></g>`
  return `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#86EFAC"/><stop offset="1" stop-color="#22C55E"/></linearGradient></defs><ellipse cx="24" cy="40" rx="19" ry="5" fill="#22C55E" opacity="0.22"/>${
    camada(29, '#14532D')}${camada(27, '#166534')}${camada(25, '#15803D')}${camada(22, 'url(#g)', 'stroke="#DCFCE7" stroke-width="0.8" stroke-linejoin="round"')}`
}

// ---- Botão de pausa que respira: sessão parada ----
const pausa = (vivo: boolean) => {
  const barra = (x: number) =>
    `<rect x="${x}" y="16" width="5.500" height="14" rx="1.800" fill="#1E293B" opacity="0.55"/><rect x="${x}" y="14" width="5.500" height="14" rx="1.800" fill="#FFFFFF"/>`
  return `<defs><radialGradient id="g" cx="0.35" cy="0.25" r="0.9"><stop offset="0" stop-color="#CBD5E1"/><stop offset="0.55" stop-color="#7C8FAE"/><stop offset="1" stop-color="#52647F"/></radialGradient></defs><ellipse cx="24" cy="42" rx="16" ry="4" fill="#94A3B8" opacity="0.25">${
    vivo ? animar('rx', ['16', '12', '16'], '3.6s') : ''}</ellipse><ellipse cx="24" cy="29" rx="18" ry="15" fill="#26344D"/><g>${
    vivo ? '<animateTransform attributeName="transform" type="translate" values="0 2;0 -3;0 2" dur="3.6s" repeatCount="indefinite"/>' : ''}<ellipse cx="24" cy="25" rx="18" ry="15" fill="#3B4C69"/><ellipse cx="24" cy="21.500" rx="18" ry="15" fill="url(#g)" stroke="#E2E8F0" stroke-width="0.8"/><path d="M11 16A15 11 0 0 1 24 9" stroke="#FFFFFF" stroke-width="1.600" fill="none" stroke-linecap="round" opacity="0.7"/>${barra(16.5)}${barra(26)}</g>`
}
export const ENGRENAGEM = par(roda)
export const PAUSA = par(pausa)

// ---- Setinha dos blocos dos Controles: fechado, ela pisca devagar para mostrar que abre ----
// Só acende e apaga, sem se mover: por isso vale também com os efeitos do Windows desligados. Quem manda é a chave de animações do painel.
const pisca = (valores: string[]) => animar('opacity', valores, '2.4s')
const moldura = (dentro: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">${dentro}</svg>`
const halo = (cor: string) => `<circle cx="10" cy="10" r="9" fill="${cor}" opacity="0">${pisca(['0', '0.4', '0'])}</circle>`
export const setaDoBloco = (cor: string, fechado: boolean, anima: boolean) =>
  moldura(`${fechado && anima ? halo(cor) : ''}<path d="${fechado ? 'M7 4.500L15 10L7 15.500Z' : 'M4.500 7L15.500 7L10 15Z'}" fill="${cor}" stroke="${cor}" stroke-width="1.4" stroke-linejoin="round">${
    fechado && anima ? pisca(['1', '0.25', '1']) : ''}</path>`)
