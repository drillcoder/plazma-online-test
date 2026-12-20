import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './App'
import { DEFAULT_VIEW } from './data/scenarios'

export const render = () =>
  renderToString(
    <StrictMode>
      <App initialView={DEFAULT_VIEW} />
    </StrictMode>,
  )
