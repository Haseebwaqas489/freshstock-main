import { useEffect } from 'react'
import { CalendarX2, Clock, Undo2, PackageMinus, MessageSquareText } from 'lucide-react'
import { useStore } from '../store'
import { buildAlerts, rs } from '../data'
import { t, shelf, supplier, pcs } from '../i18n'
import { TopBar, Empty, go, ICON } from '../components/ui'

const KIND = {
  expired: { Icon: CalendarX2, tone: 'danger' },
  urgent: { Icon: Clock, tone: 'danger' },
  near: { Icon: Clock, tone: 'warn' },
  return: { Icon: Undo2, tone: 'accent', dir: true },
  low: { Icon: PackageMinus, tone: 'muted' },
}

function vars(a) {
  const it = a.it
  return {
    name: <bdi>{it.name}</bdi>,
    pcs: pcs(it.qty),
    shelf: shelf(it.shelf),
    supplier: <bdi>{supplier(it.supplier)}</bdi>,
    p: a.pct,
    d: a.d,
    rs: rs(it.qty * it.cost),
    n: it.qty,
    min: it.minQty,
  }
}

export default function Alerts() {
  const { state, dispatch } = useStore()
  const alerts = buildAlerts(state.items, state.settings)
  const unreadIds = alerts.filter((a) => !state.readAlerts.includes(a.id)).map((a) => a.id)

  // Opening the screen marks alerts as seen, but keep the dots visible for this visit
  useEffect(() => {
    if (unreadIds.length) {
      const tm = setTimeout(() => dispatch({ type: 'readAlerts', ids: unreadIds }), 1500)
      return () => clearTimeout(tm)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <TopBar sub={t('alerts.sub', { n: alerts.length })} title={t('alerts.title')} />
      <div className="screen-body">
        <div className="note">
          <MessageSquareText {...ICON} size={16} />
          <span>
            {state.plan === 'free' ? t('alerts.summaryFree') : t('alerts.summary', { time: state.settings.summaryTime })}
          </span>
        </div>
        {alerts.length ? (
          <div className="list card">
            {alerts.map((a) => {
              const { Icon, tone, dir } = KIND[a.kind]
              const unread = unreadIds.includes(a.id)
              const v = vars(a)
              return (
                <button key={a.id} className="alert-row" onClick={() => go(`/item/${a.itemId}`)}>
                  <span className={`alert-icon tone-${tone}`}><Icon {...ICON} size={16} className={dir ? 'icon-dir' : undefined} /></span>
                  <span className="alert-text">
                    <span className="row-title">{t(a.title, v)}</span>
                    <span className="row-meta">{t(a.body, v)}</span>
                  </span>
                  {unread && <span className="unread-dot" aria-label={t('alerts.new')} />}
                </button>
              )
            })}
          </div>
        ) : (
          <Empty title={t('alerts.emptyT')} body={t('alerts.emptyB')} />
        )}
      </div>
    </>
  )
}
