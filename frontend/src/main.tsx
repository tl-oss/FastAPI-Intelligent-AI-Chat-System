import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import App from './App'
import './index.css'
import { useThemeStore } from './store/theme'
import { useAuthStore } from './store/auth'

const theme = localStorage.getItem('theme') as 'light' | 'dark' | null
if (theme === 'dark') {
  document.documentElement.classList.add('dark')
}

function Root() {
  useThemeStore.getState()
  useAuthStore.getState().loadAuth()

  return (
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        theme={theme || 'light'}
        closeButton
        richColors
        toastOptions={{
          style: {
            borderRadius: '12px',
          },
        }}
      />
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)
