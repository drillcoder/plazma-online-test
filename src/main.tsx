import '@fontsource-variable/golos-text'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { DEFAULT_VIEW, parseView, viewToSearch } from './data/scenarios'
import './styles.css'

const root = document.getElementById('root')!
const view = parseView(window.location.search)
const app = (
  <StrictMode>
    <App initialView={view} />
  </StrictMode>
)

// В собранной странице уже лежит HTML начального состояния, для остальных рисуем заново.
const isPrerendered = root.childElementCount > 0
if (isPrerendered && viewToSearch(view) === viewToSearch(DEFAULT_VIEW)) {
  hydrateRoot(root, app)
} else {
  root.replaceChildren()
  createRoot(root).render(app)
}
root.hidden = false
