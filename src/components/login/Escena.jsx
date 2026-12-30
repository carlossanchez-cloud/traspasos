import * as S from './siluetas'
import * as V from './vehiculos'

// Fondo animado del inicio de sesión: atardecer sobre la cordillera, puerto, ciudad y obra, y una vía con vehículos
// livianos, pesados y maquinaria pasando en los dos sentidos. Todo son siluetas (components/login/siluetas.js).
// Con "reducir movimiento" activado en el equipo, la escena queda quieta (ver index.css).

// Carriles: los vehículos de un carril van a la misma velocidad, así nunca se alcanzan entre sí. La fase reparte
// el espacio según el largo de cada uno, para que no se monten ni en la pantalla del celular.
const ATRAS = { dur: 84, lista: [[V.tractomula, 0.81], [V.suv, 0.4], [V.volqueta, 0.22], [V.pickup, 0]] }
const ADELANTE = { dur: 56, lista: [[V.furgon, 0.77], [V.sedan, 0.56], [V.retro, 0.26], [V.pickup, 0.03]] }
const LEJOS = S.cordillera(1600, 400, 3, 0.2, 0.62, 7)

// Estrellas tenues en lo alto del cielo (posiciones fijas)
let semilla = 7
const azar = () => ((semilla = (semilla * 9301 + 49297) % 233280) / 233280)
const ESTRELLAS = Array.from({ length: 46 }, () => ({ x: azar() * 100, y: azar() * 42, r: azar() < 0.2 ? 1.6 : 1, d: azar() * 6 }))

export default function Escena() {
  return (
    <div aria-hidden className="escena absolute inset-0 overflow-hidden [--s:clamp(1.05px,0.175vw,3px)]">
      {/* Cielo y resplandor del horizonte */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#011614_0%,#022a26_42%,#0a4c44_68%,#126b5c_80%)]" />
      <div className="escena-brillo absolute left-[62%] top-[80%] w-[110vw] h-[70vh] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(0_215_156/0.32),rgb(0_215_156/0.08)_55%,transparent)]" />
      {ESTRELLAS.map((e, i) => (
        <span key={i} className="escena-estrella absolute rounded-full bg-menta-50" style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.r, height: e.r, animationDelay: `-${e.d}s` }} />
      ))}

      {/* Cordillera de los Andes con nieve en los picos, y neblina que pasa */}
      <svg className="absolute inset-x-0 bottom-[24%] w-full h-[46vh]" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice">
        <defs><clipPath id="escena-nieve"><rect width="1600" height="118" /></clipPath></defs>
        <path d={LEJOS} fill="#11594f" />
        <path d={LEJOS} fill="#cffff0" opacity="0.13" clipPath="url(#escena-nieve)" />
        <path d={S.cordillera(1600, 400, 8, 0.08, 0.42, 11)} fill="#0c4b43" />
        <path d={S.cordillera(1600, 400, 13, 0.02, 0.22, 15)} fill="#093e38" />
      </svg>
      <div className="escena-niebla absolute bottom-[23%] left-0 w-[200%] h-[18vh]" />

      <Horizonte />

      {/* Vía */}
      <div className="absolute inset-x-0 bottom-0 h-[24%]">
        <div className="absolute inset-x-0 top-0 h-[72%] bg-[linear-gradient(180deg,#0f5b50,#073a34)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-menta-200/30" />
        <div className="escena-lineas absolute inset-x-0 top-[38%] h-[2px]" />
        <div className="absolute inset-x-0 top-[72%] h-[2px] bg-menta-200/20" />
        <div className="absolute inset-x-0 top-[72%] bottom-0 bg-[linear-gradient(180deg,#03201d,#010c0b)]" />
      </div>
      <Carril {...ATRAS} atras className="bottom-[18.6%] text-[#03231f] [--vidrio:#105047] [--k:0.74]" />
      <Carril {...ADELANTE} className="bottom-[8.4%] text-[#010e0d] [--vidrio:#0b3a34] [--k:1]" />
    </div>
  )
}

function Carril({ dur, lista, atras, className }) {
  const max = Math.max(...lista.map(([v]) => v.ancho))
  return (
    <div className={`escena-carril ${atras ? 'atras' : ''} absolute inset-x-0 h-0 ${className}`}
      style={{ '--dur': `${dur}s`, '--desde': `calc(-${max} * var(--s) * var(--k))` }}>
      {lista.map(([v, fase], i) => (
        <div key={i} style={{ width: `calc(${v.ancho} * var(--s) * var(--k))`, animationDelay: `-${(fase * dur).toFixed(1)}s` }}>
          <Vehiculo v={v} className={atras ? '-scale-x-100' : ''} />
        </div>
      ))}
    </div>
  )
}

// Silueta trazada de una foto (vehiculos.js), con rines, faro encendido con su haz de luz y luz trasera.
function Vehiculo({ v, className = '' }) {
  const k = v.w / v.ancho // píxeles del dibujo por decímetro
  const [hx, hy] = v.frente
  const [tx, ty] = v.atras
  return (
    <svg viewBox={`0 0 ${v.w} ${v.h}`} overflow="visible" className={`block w-full h-auto ${className}`}>
      <polygon points={`${hx},${hy - 0.8 * k} ${hx + 46 * k},${hy - 5 * k} ${hx + 46 * k},${v.h + 1.5 * k} ${hx},${hy + k}`} fill="url(#escena-haz)" />
      <path d={v.d} fill="currentColor" />
      <g fill="var(--vidrio)">{v.ruedas.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * 0.58} />)}</g>
      <g fill="currentColor">{v.ruedas.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r * 0.2} />)}</g>
      <circle cx={hx} cy={hy} r={k} fill="#eafff7" />
      <circle cx={tx} cy={ty} r={2.6 * k} fill="#ff4545" opacity="0.25" />
      <circle cx={tx} cy={ty} r={0.8 * k} fill="#ff6a6a" />
    </svg>
  )
}

// Cuerpo, ruedas, vidrios y, si tiene, el brazo (que se mueve cuando `cavar`).
function Figura({ v, cavar }) {
  const rellenos = (lista) => lista.map((d, i) => <path key={i} d={d} />)
  const trazos = (lista) => lista.map((t, i) => <path key={i} d={t.d} strokeWidth={t.w} />)
  return (
    <>
      <g fill="currentColor">{rellenos(v.cuerpo)}{v.ruedas.map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={r.r} />)}</g>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">{trazos(v.trazos)}</g>
      <g fill="var(--vidrio)">{rellenos(v.vidrios)}{v.ruedas.map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={r.r * 0.55} />)}</g>
      <g fill="currentColor">
        {v.ruedas.map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={r.r * 0.2} />)}
        {(v.rodillos || []).map((r, i) => <circle key={i} cx={r.x} cy={r.y} r={r.r} />)}
      </g>
      {v.brazo && (
        <g className={cavar ? 'escena-cavar' : ''} style={{ transformBox: 'view-box', transformOrigin: `${v.brazo.pivote[0]}px ${v.brazo.pivote[1]}px` }}>
          <g fill="currentColor">{rellenos(v.brazo.cuerpo)}</g>
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">{trazos(v.brazo.trazos)}</g>
        </g>
      )}
    </>
  )
}

// Puerto con buque y grúas, bodega, ciudad y obra con grúa torre y excavadora trabajando.
function Horizonte() {
  const { ancho, alto } = S.HORIZONTE
  const ex = S.excavadora
  const k = 0.95 // escala de la excavadora en el horizonte
  const rellenos = (lista) => lista.map((d, i) => <path key={i} d={d} />)
  const trazos = (lista) => lista.map((t, i) => <path key={i} d={t.d} strokeWidth={t.w} />)
  const t = S.obra.torre
  return (
    <svg className="absolute inset-x-0 bottom-[24%] w-full h-[max(20vh,min(33vh,15vw))] text-[#062f2a] [--vidrio:#0b443d]" viewBox={`0 0 ${ancho} ${alto}`} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="escena-bruma" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.62" stopColor="#126b5c" stopOpacity="0" />
          <stop offset="1" stopColor="#126b5c" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="escena-haz" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c8ffec" stopOpacity="0.55" />
          <stop offset="1" stopColor="#c8ffec" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="currentColor">
        {rellenos(S.bodega)}{rellenos(S.buque)}{rellenos(S.contenedores)}{rellenos(S.ciudad)}{rellenos(S.obra.rellenos)}{rellenos(t.rellenos)}
        {S.gruas.map((g, i) => <g key={i}>{rellenos(g.rellenos)}</g>)}
      </g>
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        {S.gruas.map((g, i) => <g key={i}>{trazos(g.trazos)}</g>)}
        {trazos(t.trazos)}
      </g>
      {/* Spreaders subiendo y bajando contenedores, y el carro de la grúa torre */}
      {S.gruas.map((g, i) => (
        <g key={i} className="escena-spreader" style={{ animationDelay: `-${i * 4.5}s` }}>
          <path d={g.spreader.cables.d} stroke="currentColor" strokeWidth={g.spreader.cables.w} fill="none" />
          <path d={g.spreader.caja} fill="currentColor" />
        </g>
      ))}
      <g className="escena-carro">
        <path d={t.carro.cables.d} stroke="currentColor" strokeWidth={t.carro.cables.w} fill="none" />
        <path d={t.carro.carga} fill="currentColor" />
      </g>
      <svg x="1292" y={alto - 25 - ex.alto * k} width={ex.ancho * k} height={ex.alto * k} viewBox={`0 0 ${ex.ancho} ${ex.alto}`} overflow="visible">
        <Figura v={ex} cavar />
      </svg>
      {S.ventanas.map((w, i) => <rect key={i} className="escena-ventana" x={w.x} y={w.y} width="3" height="4" fill="#9dffd9" style={{ animationDelay: `-${w.d}s` }} />)}
      <rect x="0" y="0" width={ancho} height={alto} fill="url(#escena-bruma)" />
      {[...S.gruas.map((g) => g.luz), t.luz].map(([x, y], i) => (
        <circle key={i} className="escena-baliza" cx={x} cy={alto - y} r="2.2" fill="#ff4d4d" style={{ animationDelay: `-${i * 0.7}s` }} />
      ))}
    </svg>
  )
}
