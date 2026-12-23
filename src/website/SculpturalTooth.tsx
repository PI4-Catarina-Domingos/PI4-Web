import { useRef, useState } from 'react'

export default function SculpturalTooth() {
  const figure = useRef<HTMLDivElement>(null)
  const [technical, setTechnical] = useState(false)
  return <div className={`df-sculpture ${technical ? 'df-technical' : ''}`}>
    <div ref={figure} className="df-object" onPointerMove={event => {
      if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const bounds = event.currentTarget.getBoundingClientRect()
      event.currentTarget.style.transform = `perspective(900px) rotateY(${((event.clientX - bounds.left) / bounds.width - .5) * 12}deg) rotateX(${((event.clientY - bounds.top) / bounds.height - .5) * -8}deg)`
    }} onPointerLeave={() => { if (figure.current) figure.current.style.transform = '' }}>
      <svg viewBox="0 0 600 650" role="img" aria-labelledby="df-object-title">
        <title id="df-object-title">Estudo escultórico ilustrativo de uma coroa dentária em cerâmica</title>
        <defs>
          <linearGradient id="df-chrome" x1="0" x2="1" y1="0" y2=".45">
            <stop stopColor="#747981"/><stop offset=".2" stopColor="#feffff"/>
            <stop offset=".4" stopColor="#a8acb4"/><stop offset=".55" stopColor="#434953"/>
            <stop offset=".58" stopColor="#f4f4f5"/><stop offset=".86" stopColor="#abb7c4"/>
            <stop offset="1" stopColor="#f5f6f7"/>
          </linearGradient>
          <linearGradient id="df-ceramic" x1="0" y1="0" x2="1" y2=".6"><stop stopColor="#fffdf5"/><stop offset=".3" stopColor="#e6dfcf"/><stop offset=".58" stopColor="#a9a394"/><stop offset=".8" stopColor="#ece7dc"/><stop offset="1" stopColor="#49483f"/></linearGradient>
          <radialGradient id="df-cusp"><stop stopColor="#fffef8"/><stop offset=".55" stopColor="#e6e0d3"/><stop offset="1" stopColor="#868173"/></radialGradient>
          <linearGradient id="df-neck" x2="0" y2="1"><stop stopColor="#eee9df"/><stop offset="1" stopColor="#676458"/></linearGradient>
          <filter id="df-shadow"><feGaussianBlur stdDeviation="15"/></filter>
          <path id="df-crown" d="M154 237 C134 190 158 130 206 127 C245 98 281 135 303 145 C333 112 388 118 407 154 C455 162 469 211 451 259 C443 304 425 346 415 397 C406 443 379 462 333 451 C296 440 276 457 238 448 C197 439 178 417 176 378 C175 328 150 286 154 237Z"/>
          <clipPath id="df-clip"><use href="#df-crown"/></clipPath>
        </defs>
        <g className="df-guides" fill="none" stroke="#B89B5E" strokeWidth=".7">
          <ellipse cx="300" cy="335" rx="246" ry="102" transform="rotate(-23 300 335)"/>
          <ellipse cx="300" cy="335" rx="213" ry="246" strokeDasharray="2 9"/>
          <path d="M54 490H546M300 60V559M95 185H166M435 407H521"/>
          <circle cx="300" cy="335" r="5"/><path d="M54 482v16m492-16v16"/>
        </g>
        <ellipse cx="306" cy="499" rx="125" ry="16" fill="#b89b5e" opacity=".14" filter="url(#df-shadow)"/>
        <g className="df-material">
          <use href="#df-crown" fill="url(#df-ceramic)"/>
          <path d="M176 358C220 399 254 376 291 392C335 414 389 381 425 355L415 397C406 443 379 462 333 451C296 440 276 457 238 448C197 439 178 417 176 378Z" fill="url(#df-neck)" opacity=".5"/>
          <path d="M155 234C146 196 167 139 206 133C245 116 263 153 286 177C261 209 229 228 219 265C192 266 174 250 155 234Z" fill="url(#df-cusp)"/>
          <path d="M294 178C313 135 369 124 396 156C405 181 390 222 360 236C336 234 316 208 294 178Z" fill="url(#df-cusp)"/>
          <path d="M365 244C400 219 403 172 429 183C456 195 464 228 442 263C425 295 390 296 365 277Z" fill="url(#df-cusp)"/>
          <path d="M224 270C241 236 270 216 291 192C312 222 334 240 351 252C337 278 318 308 288 308C258 306 240 295 224 270Z" fill="url(#df-cusp)"/>
          <path d="M213 267Q252 263 287 185M288 190Q314 242 365 247M287 300Q320 276 358 253" fill="none" stroke="#6c685b" strokeWidth="3" opacity=".35"/>
        </g>
        <g className="df-mesh" clipPath="url(#df-clip)" fill="none" stroke="url(#df-chrome)" strokeWidth="1.25">
          {Array.from({length: 20}, (_, i) => <path key={i} d={`M110 ${140+i*17} Q300 ${245+i*10} 480 ${125+i*18} M${135+i*17} 110 Q${80+i*22} 280 ${180+i*12} 470`}/>)}
        </g>
        <use href="#df-crown" fill="none" stroke="url(#df-chrome)" strokeWidth="1.6"/>
        <g fill="#bdb5a4" fontFamily="monospace" fontSize="9" letterSpacing="2"><text x="62" y="174">SURFACE / 01</text><text x="435" y="425">MORFOLOGIA</text><text x="235" y="535">ESTUDO DE FORMA</text></g>
      </svg>
    </div>
    <div className="df-material-control"><span>ESTUDO DIGITAL · ILUSTRATIVO</span><button type="button" aria-pressed={technical} onClick={() => setTechnical(!technical)}>{technical ? '01 / VER CERÂMICA' : '02 / VER MALHA CAD'} <span aria-hidden="true">↗</span></button></div>
  </div>
}
