import { useState } from 'react'
import { Check } from 'lucide-react'
import { useStore } from '../store'
import { rs } from '../data'
import { t } from '../i18n'
import { TopBar, back, ICON } from '../components/ui'

export const PLANS = [
  { id: 'free', monthly: 0, features: ['f.50', 'f.alerts', 'f.scan', 'f.bill'] },
  { id: 'dukaan', monthly: 1499, features: ['f.unlimited', 'f.discounts', 'f.salesReports', 'f.wa', 'f.share', 'f.returns'] },
  { id: 'superstore', monthly: 4999, features: ['f.everything', 'f.branches', 'f.staff', 'f.pdf', 'f.support'] },
]

export const planName = (id) => t('plan.' + id)

export default function Plans() {
  const { state, dispatch, notify } = useStore()
  const [yearly, setYearly] = useState(false)

  const price = (p) => (yearly ? p.monthly * 10 : p.monthly)

  return (
    <>
      <TopBar sub={t('plans.sub')} title={t('plans.title')} onBack={() => back('/settings')} />
      <div className="screen-body">
        <div className="segmented" role="tablist" aria-label={t('plans.period')}>
          <button role="tab" aria-selected={!yearly} className={!yearly ? 'active' : ''} onClick={() => setYearly(false)}>{t('plans.monthly')}</button>
          <button role="tab" aria-selected={yearly} className={yearly ? 'active' : ''} onClick={() => setYearly(true)}>{t('plans.yearly')}</button>
        </div>

        {PLANS.map((p) => {
          const current = state.plan === p.id
          const name = planName(p.id)
          return (
            <section key={p.id} className={`card plan${p.id === 'dukaan' ? ' plan-main' : ''}`}>
              <div className="plan-head">
                <div>
                  <div className="plan-name">{name}</div>
                  <div className="plan-for">{t(`plan.${p.id}.for`)}</div>
                </div>
                <div className="plan-price">
                  <span className="num">{p.monthly ? rs(price(p)) : t('plans.free')}</span>
                  {p.monthly > 0 && <span className="plan-per">{yearly ? t('plans.perYear') : t('plans.perMonth')}</span>}
                </div>
              </div>
              <ul className="plan-features">
                {p.features.map((f) => (
                  <li key={f}><Check {...ICON} size={16} />{t(f)}</li>
                ))}
              </ul>
              <button
                className={`btn btn-block ${current ? 'btn-ghost' : p.id === 'dukaan' ? 'btn-primary' : 'btn-secondary'}`}
                disabled={current}
                onClick={() => { dispatch({ type: 'plan', plan: p.id }); notify(t('toast.plan', { name })) }}
              >
                {current ? t('plans.current') : p.monthly ? t('plans.choose', { name }) : t('plans.toStarter')}
              </button>
            </section>
          )
        })}
        <p className="hint">{t('plans.hint')}</p>
      </div>
    </>
  )
}
