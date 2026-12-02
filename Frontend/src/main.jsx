import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/global.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import ToastProvider from './components/ToastProvider.jsx'
import { Provider } from 'react-redux'
import store from './redux/store.jsx'
import './styles/darkMode.css'

createRoot(document.getElementById('root')).render(
  <ToastProvider>
    <Provider store={store}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </Provider>
  </ToastProvider>,
)
