import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from '@/app/App'
import '@/app/theme.css'
import '@/app/styles.css'

const container = document.getElementById('root')

if (container === null) {
  throw new Error("Anansi's Web cannot start: #root is missing from index.html.")
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
