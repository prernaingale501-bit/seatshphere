import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { store } from './store'
import { App } from './app/App'
import './styles.css'
createRoot(document.getElementById('root')!).render(<Provider store={store}><BrowserRouter basename={import.meta.env.BASE_URL}><App/></BrowserRouter></Provider>)
