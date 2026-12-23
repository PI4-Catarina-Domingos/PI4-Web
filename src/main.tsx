import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import NotFoundPage from './NotFoundPage'
import './index.css'

const PublicWebsite = React.lazy(() => import('./website/PublicWebsite'))
const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
const isWebsite = pathname === '/' || pathname === '/website'
const area = pathname === '/clinic' ? 'clinic' : pathname === '/admin' ? 'admin' : null

if (!isWebsite) {
  const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex,nofollow'
  document.head.append(robots)
  if (area) document.title = (area === 'admin' ? 'Backoffice' : 'Portal da Clínica') + ' | Catarina Domingos'
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isWebsite
      ? <React.Suspense fallback={<div role="status">A carregar…</div>}><PublicWebsite /></React.Suspense>
      : area
        ? <App area={area} />
        : <NotFoundPage />}
  </React.StrictMode>,
)
