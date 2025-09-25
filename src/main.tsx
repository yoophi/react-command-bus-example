import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { CommandBusProvider } from './context/command-bus'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CommandBusProvider>
      <App />
    </CommandBusProvider>
  </StrictMode>,
)
