import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/500.css'
import '@fontsource/tajawal/700.css'
import '@fontsource/aref-ruqaa/400.css'
import '@fontsource/aref-ruqaa/700.css'

import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/paper.css'
import './styles/forms.css'
import './styles/notebook.css'
import './styles/editor.css'
import './styles/reliability.css'

import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
