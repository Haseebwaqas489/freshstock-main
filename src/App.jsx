import { useEffect, useRef, useState } from 'react'
import { useStore } from './store'
import { buildAlerts } from './data'
import { setLang } from './i18n'
import { BottomNav, Toast } from './components/ui'
import Pitch from './components/Pitch'
import Welcome from './screens/Welcome'
import Home from './screens/Home'
import Stock from './screens/Stock'
import Item from './screens/Item'
import Add from './screens/Add'
import Deals from './screens/Deals'
import Alerts from './screens/Alerts'
import Reports from './screens/Reports'
import Plans from './screens/Plans'
import Settings from './screens/Settings'
import Bill from './screens/Bill'
import Sales from './screens/Sales'
import Sale from './screens/Sale'

// Hash routing keeps deep links working on any free static host
function useRoute() {
  const read = () => window.location.hash.slice(1) || '/home'
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

function Screen({ route }) {
  const [path, qs] = route.split('?')
  const query = new URLSearchParams(qs)
  const [, a, b] = path.split('/')
  switch (a) {
    case 'stock': return <Stock query={query} />
    case 'item': return <Item id={b} />
    case 'add': return <Add query={query} />
    case 'deals': return <Deals />
    case 'alerts': return <Alerts />
    case 'reports': return <Reports query={query} />
    case 'bill': return <Bill />
    case 'sales': return <Sales />
    case 'sale': return <Sale id={b} query={query} />
    case 'plans': return <Plans />
    case 'settings': return <Settings />
    default: return <Home />
  }
}

export default function App() {
  const { state } = useStore()
  const route = useRoute()
  const scroller = useRef(null)
  const lang = state.settings.lang === 'ur' ? 'ur' : 'en'

  // Set before children render so every t() call in this pass uses the new language
  setLang(lang)

  useEffect(() => {
    const html = document.documentElement
    html.lang = lang
    html.dir = lang === 'ur' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [route])

  const unread = buildAlerts(state.items, state.settings).filter((a) => !state.readAlerts.includes(a.id)).length
  const inBill = state.cart.lines.reduce((s, l) => s + l.qty, 0)

  return (
    <div className="stage">
      <Pitch />
      <div className="device">
        {state.onboarded ? (
          <>
            <main className="screen" ref={scroller} key={route.split('?')[0]}>
              <Screen route={route} />
            </main>
            <BottomNav route={route} unread={unread} inBill={inBill} />
          </>
        ) : (
          <main className="screen" ref={scroller}>
            <Welcome />
          </main>
        )}
        <Toast />
      </div>
    </div>
  )
}
