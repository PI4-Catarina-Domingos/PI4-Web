import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import NotFoundPage from './NotFoundPage'
import './index.css'
import './clinical.css'
import { Recovery } from './Account'

const PublicWebsite = React.lazy(() => import('./website/PublicWebsite'))
const Information = React.lazy(() => import('./website/Information'))
const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
const info = ['/privacidade', '/cookies', '/termos', '/contactos'].includes(pathname)
const isWebsite = pathname === '/' || pathname === '/website'
const area = pathname === '/clinic' ? 'clinic' : pathname === '/admin' ? 'admin' : null

const reset = area && location.hash.startsWith('#recover=') ? location.hash.slice(9) : undefined
if (reset !== undefined) history.replaceState(null, '', location.pathname)
if (!isWebsite) {
  const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex,nofollow'
  document.head.append(robots)
  if (area) document.title = (area === 'admin' ? 'Backoffice' : 'Portal da Clínica') + ' | Catarina Domingos'
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {info
      ? <React.Suspense fallback={<div role="status">A carregar…</div>}><Information path={pathname} /></React.Suspense>
      : isWebsite
        ? <React.Suspense fallback={<div role="status">A carregar…</div>}><PublicWebsite /></React.Suspense>
        : area
          ? reset !== undefined ? <Recovery token={reset} exit={()=>location.replace(location.pathname)}/> : <App area={area} />
          : <NotFoundPage />}
  </React.StrictMode>,
)
