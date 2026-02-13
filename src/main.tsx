import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ReportPage } from './components/report/ReportPage'

const isReport = new URLSearchParams(window.location.search).has('report')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isReport ? <ReportPage /> : <App />}
  </StrictMode>,
)
