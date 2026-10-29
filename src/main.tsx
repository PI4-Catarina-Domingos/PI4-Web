import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

const PublicWebsite = React.lazy(() => import('./website/PublicWebsite'))
const isWebsite = window.location.pathname.replace(/\/$/, '') === '/website'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isWebsite ? <React.Suspense fallback={<div role="status">A carregar…</div>}><PublicWebsite /></React.Suspense> : <App />}
  </React.StrictMode>,
)
