import { ChevronLeft, ChevronRight, House, Package, Mic, Tag, Bell } from 'lucide-react'
import { daysLeft, stamp, rs } from '../data'
import { t, cat, shelf, pcs } from '../i18n'
import { useStore } from '../store'

export const go = (path) => {
  window.location.hash = path
}

export const back = (fallback = '/home') => {
  if (window.history.length > 1) window.history.back()
  else go(fallback)
}

export const ICON = { size: 18, strokeWidth: 1.6 }

// Product names stay as printed on the pack, isolated so they sit correctly inside Urdu text
export const Name = ({ children }) => <bdi>{children}</bdi>

// Signature: the date stamp. Same shape everywhere, tone carries urgency.
export function Stamp({ expiry, large }) {
  const s = stamp(daysLeft(expiry))
  return <span className={`stamp stamp-${s.tone}${large ? ' stamp-lg' : ''}`}>{s.label}</span>
}

export function TopBar({ title, sub, onBack, right }) {
  return (
    <header className="topbar">
      {onBack && (
        <button className="icon-btn" onClick={onBack} aria-label={t('back')}>
          <ChevronLeft {...ICON} size={20} className="icon-dir" />
        </button>
      )}
      <div className="topbar-text">
        {sub && <div className="topbar-sub">{sub}</div>}
        <h1 className="topbar-title">{title}</h1>
      </div>
      {right && <div className="topbar-right">{right}</div>}
    </header>
  )
}

export function ItemRow({ it, meta, trailing }) {
  return (
    <button className="row" onClick={() => go(`/item/${it.id}`)}>
      <div className="row-main">
        <div className="row-title"><Name>{it.name}</Name></div>
        <div className="row-meta">
          {meta ?? <>{cat(it.category)} · {shelf(it.shelf)} · <span className="num">{pcs(it.qty)}</span></>}
        </div>
      </div>
      {trailing ?? <Stamp expiry={it.expiry} />}
    </button>
  )
}

// Moment: the yellow markdown sticker shopkeepers put on near-expiry packs
export function Sticker({ pct, was, now, size = 'md' }) {
  return (
    <div className={`sticker sticker-${size}`} aria-label={t('sticker.aria', { p: pct, now: rs(now), was: rs(was) })}>
      <span className="sticker-hole" aria-hidden="true" />
      <span className="sticker-pct" dir="ltr">−{pct}%</span>
      <span className="sticker-now">{rs(now)}</span>
      <span className="sticker-was">{rs(was)}</span>
    </div>
  )
}

export function SectionHead({ title, action, onAction }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && (
        <button className="link-btn" onClick={onAction}>
          {action}
          <ChevronRight {...ICON} size={16} className="icon-dir" />
        </button>
      )}
    </div>
  )
}

export function Empty({ title, body }) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {body && <div className="empty-body">{body}</div>}
    </div>
  )
}

// English / Urdu toggle. Each label is written in its own language and script.
export function LangSwitch({ compact }) {
  const { state, dispatch } = useStore()
  const lang = state.settings.lang || 'en'
  const set = (l) => dispatch({ type: 'settings', settings: { lang: l } })
  return (
    <div className={`segmented${compact ? ' segmented-compact' : ''}`} role="group" aria-label={t('lang')}>
      <button lang="en" aria-pressed={lang === 'en'} className={lang === 'en' ? 'active' : ''} onClick={() => set('en')}>English</button>
      <button lang="ur" aria-pressed={lang === 'ur'} className={`ur-label${lang === 'ur' ? ' active' : ''}`} onClick={() => set('ur')}>اردو</button>
    </div>
  )
}

export function BottomNav({ route, unread, inBill }) {
  const tabs = [
    { path: '/home', label: t('nav.home'), Icon: House },
    { path: '/stock', label: t('nav.stock'), Icon: Package },
    { path: '/bill', label: t('nav.bill'), Icon: Mic, primary: true, badge: inBill },
    { path: '/deals', label: t('nav.deals'), Icon: Tag },
    { path: '/alerts', label: t('nav.alerts'), Icon: Bell, badge: unread },
  ]
  return (
    <nav className="bottom-nav" aria-label={t('nav.main')}>
      {tabs.map(({ path, label, Icon, primary, badge }) => {
        const active = route.startsWith(path)
        // Talk2Bill sits in the centre: billing is what a shop does most often
        if (primary)
          return (
            <button key={path} className={`nav-add${active ? ' active' : ''}`} onClick={() => go(path)} aria-label={label} aria-current={active ? 'page' : undefined}>
              <Icon size={22} strokeWidth={1.8} />
              {badge > 0 && <span className="nav-badge nav-badge-bill num">{badge > 99 ? '99+' : badge}</span>}
            </button>
          )
        return (
          <button key={path} className={`nav-tab${active ? ' active' : ''}`} onClick={() => go(path)} aria-current={active ? 'page' : undefined}>
            <span className="nav-icon">
              <Icon {...ICON} size={20} />
              {badge > 0 && <span className="nav-badge num">{badge > 9 ? '9+' : badge}</span>}
            </span>
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div className="toast" role="status" key={toast.id}>
      {toast.msg}
    </div>
  )
}
