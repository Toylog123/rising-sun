import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import App from './App'
import { initAppearance } from './store/appearance'
import './index.css'

// 在 React 挂载前把外观偏好写到 <html>，避免首帧用错配色再闪一下
initAppearance()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
