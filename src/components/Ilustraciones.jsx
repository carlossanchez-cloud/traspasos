// Ilustraciones de las tarjetas del menú principal (SVG propio, colores de la marca).
// Todas usan el mismo lienzo 220 x 150 para que se vean del mismo tamaño.

const P = { petroleo: '#003633', petroleo5: '#12504b', petroleo3: '#5d8c88', menta: '#00d79c', menta2: '#8cecd0', menta7: '#00936c' }

// Contorno de un engranaje con `n` dientes trapezoidales y agujero central.
function engranaje(cx, cy, r, n, hueco) {
  const alto = r * 0.18
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const paso = (Math.PI * 2) / n
    for (const [da, rr] of [[-0.3, r], [-0.18, r + alto], [0.18, r + alto], [0.3, r]]) {
      const t = a + da * paso
      pts.push(`${(cx + Math.cos(t) * rr).toFixed(1)},${(cy + Math.sin(t) * rr).toFixed(1)}`)
    }
  }
  const h = hueco
  return `M${pts.join('L')}Z M${cx + h},${cy} a${h},${h} 0 1,0 ${-2 * h},0 a${h},${h} 0 1,0 ${2 * h},0Z`
}

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={P.petroleo5} /><stop offset="1" stopColor={P.petroleo} /></linearGradient>
      <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4fe2b8" /><stop offset="1" stopColor={P.menta7} /></linearGradient>
      <radialGradient id={`${id}-luz`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={P.menta} stopOpacity="0.28" /><stop offset="1" stopColor={P.menta} stopOpacity="0" /></radialGradient>
      <filter id={`${id}-s`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#00221f" floodOpacity="0.28" /></filter>
    </defs>
  )
}

export function IlusOperaciones({ className = '' }) {
  const id = 'ilo'
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden="true">
      <Defs id={id} />
      <circle cx="120" cy="78" r="72" fill={`url(#${id}-luz)`} />
      <g filter={`url(#${id}-s)`}>
        <path d={engranaje(92, 72, 40, 12, 13)} fill={`url(#${id}-p)`} fillRule="evenodd" />
        <circle cx="92" cy="72" r="24" fill="none" stroke={P.petroleo3} strokeOpacity="0.5" strokeWidth="2" />
        <path d={engranaje(152, 100, 26, 9, 8)} fill={`url(#${id}-m)`} fillRule="evenodd" />
        <path d={engranaje(150, 38, 17, 8, 5)} fill={P.petroleo3} fillRule="evenodd" />
      </g>
      {/* tablero con lista de chequeo */}
      <g filter={`url(#${id}-s)`}>
        <rect x="22" y="92" width="44" height="52" rx="6" fill="#fff" />
        <rect x="34" y="87" width="20" height="9" rx="3" fill={P.petroleo} />
        {[106, 119, 132].map((y, i) => (
          <g key={y}>
            <circle cx="32" cy={y} r="4" fill={i < 2 ? P.menta : '#e2e8f0'} />
            {i < 2 && <path d={`M30 ${y} l1.6 1.6 l3 -3.2`} stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="40" y={y - 2} width={i === 1 ? 14 : 20} height="4" rx="2" fill="#cbd5e1" />
          </g>
        ))}
      </g>
    </svg>
  )
}

export function IlusRecobros({ className = '' }) {
  const id = 'ilr'
  const barras = [[96, 40], [116, 58], [136, 50], [156, 78], [176, 96]]
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden="true">
      <Defs id={id} />
      <circle cx="130" cy="80" r="72" fill={`url(#${id}-luz)`} />
      {/* gráfica que sube */}
      <g filter={`url(#${id}-s)`}>
        {barras.map(([x, h], i) => <rect key={x} x={x} y={132 - h} width="14" height={h} rx="3" fill={i === barras.length - 1 ? `url(#${id}-m)` : `url(#${id}-p)`} opacity={i === barras.length - 1 ? 1 : 0.55 + i * 0.1} />)}
      </g>
      <path d="M90 92 L112 74 L132 82 L156 54 L184 30" stroke={P.menta} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M174 28 L186 28 L186 40" stroke={P.menta} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* factura */}
      <g filter={`url(#${id}-s)`}>
        <path d="M24 34 h46 v86 l-7.7 -5 l-7.6 5 l-7.7 -5 l-7.7 5 l-7.6 -5 l-7.7 5 z" fill="#fff" />
        <rect x="32" y="44" width="22" height="5" rx="2.5" fill={P.petroleo} />
        {[58, 67, 76].map((y) => <rect key={y} x="32" y={y} width="30" height="3.5" rx="1.75" fill="#cbd5e1" />)}
        <rect x="32" y="90" width="30" height="12" rx="3" fill={P.menta2} />
        <text x="47" y="99.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={P.petroleo} fontFamily="Open Sans, sans-serif">$</text>
      </g>
      {/* monedas */}
      <g filter={`url(#${id}-s)`}>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <ellipse cx="78" cy={134 - i * 8} rx="18" ry="6" fill={P.menta7} />
            <ellipse cx="78" cy={131 - i * 8} rx="18" ry="6" fill={`url(#${id}-m)`} />
          </g>
        ))}
        <text x="78" y="117.5" textAnchor="middle" fontSize="8" fontWeight="800" fill={P.petroleo} fontFamily="Open Sans, sans-serif">$</text>
      </g>
    </svg>
  )
}

export function IlusAdmin({ className = '' }) {
  const id = 'ila'
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden="true">
      <Defs id={id} />
      <circle cx="115" cy="76" r="72" fill={`url(#${id}-luz)`} />
      {/* computador */}
      <g filter={`url(#${id}-s)`}>
        <rect x="40" y="22" width="132" height="88" rx="8" fill={`url(#${id}-p)`} />
        <rect x="47" y="29" width="118" height="74" rx="4" fill="#f8fafc" />
        {/* barra lateral y contenido de la pantalla */}
        <rect x="47" y="29" width="24" height="74" fill={P.petroleo5} />
        {[38, 48, 58, 68].map((y, i) => <rect key={y} x="52" y={y} width="14" height="4" rx="2" fill={i === 0 ? P.menta : P.petroleo3} />)}
        <rect x="78" y="36" width="36" height="20" rx="3" fill={P.menta2} />
        <rect x="120" y="36" width="38" height="20" rx="3" fill="#e2e8f0" />
        {[64, 74, 84, 94].map((y) => (
          <g key={y}>
            <circle cx="82" cy={y} r="3" fill={P.petroleo3} />
            <rect x="89" y={y - 2} width="46" height="4" rx="2" fill="#cbd5e1" />
            <rect x="142" y={y - 2} width="16" height="4" rx="2" fill={y === 64 ? P.menta : '#e2e8f0'} />
          </g>
        ))}
        <path d="M94 110 h24 l4 16 h-32 z" fill={P.petroleo5} />
        <rect x="78" y="124" width="56" height="6" rx="3" fill={P.petroleo} />
      </g>
      {/* escudo */}
      <g filter={`url(#${id}-s)`}>
        <path d="M172 82 l22 8 v16 c0 15 -10 24 -22 29 c-12 -5 -22 -14 -22 -29 v-16 z" fill={`url(#${id}-m)`} />
        <path d="M163 108 l6 6 l12 -13" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
