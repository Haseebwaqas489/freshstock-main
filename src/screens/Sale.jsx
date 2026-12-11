import { CircleCheck, Mic } from 'lucide-react'
import { useStore } from '../store'
import { t } from '../i18n'
import { TopBar, Empty, back, go, ICON } from '../components/ui'
import { Receipt, ReceiptActions } from '../components/Receipt'

// One bill: shown straight after checkout (?new=1) and when opened from Sales history
export default function Sale({ id, query }) {
  const { state } = useStore()
  const sale = state.sales.find((s) => s.id === id)
  const fresh = query.get('new') === '1'

  if (!sale) return (<><TopBar title={t('rc.receipt')} onBack={() => back('/sales')} /><div className="screen-body"><Empty title={t('rc.notFound')} /></div></>)

  return (
    <>
      <TopBar sub={t('rc.receipt')} title={<span className="mono-title" dir="ltr">{sale.no}</span>} onBack={() => (fresh ? go('/bill') : back('/sales'))} />
      <div className="screen-body">
        {fresh && (
          <div className="done fade-in" role="status">
            <CircleCheck size={28} strokeWidth={1.6} />
            <div>
              <div className="done-title">{t('rc.saleDone')}</div>
              <div className="done-sub">{t('pay.done')}</div>
            </div>
          </div>
        )}
        {sale.sample && <div className="note">{t('rc.sample')}</div>}
        <div className="receipt-wrap"><Receipt sale={sale} shop={state.shop} /></div>
        <ReceiptActions sale={sale} />
        {fresh && (
          <button className="btn btn-primary btn-block" onClick={() => go('/bill')}><Mic {...ICON} size={18} />{t('rc.newBill')}</button>
        )}
      </div>
    </>
  )
}
