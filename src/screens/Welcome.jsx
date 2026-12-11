import { useState } from 'react'
import { useStore } from '../store'
import { go, LangSwitch } from '../components/ui'
import { Logo } from '../components/Logo'
import { t } from '../i18n'

export default function Welcome() {
  const { state, dispatch } = useStore()
  const [name, setName] = useState(state.shop.name)
  const [owner, setOwner] = useState('')
  const [city, setCity] = useState(state.shop.city)

  const submit = (e) => {
    e.preventDefault()
    dispatch({ type: 'onboard', shop: { name: name.trim() || t('welcome.myShop'), owner: owner.trim(), city: city.trim() } })
    go('/home')
  }

  return (
    <div className="welcome">
      <div className="welcome-top">
        <div className="welcome-bar">
          <Logo />
          <LangSwitch compact />
        </div>
        <h1 className="welcome-title">{t('app.tagline')}</h1>
        <p className="welcome-lead">{t('welcome.lead')}</p>
        <div className="welcome-shelf" aria-hidden="true">
          <div className="shelf-tag"><span>{t('welcome.dahi')}</span><span className="stamp stamp-warn">{t('stamp.days', { n: 3 })}</span></div>
          <div className="shelf-tag"><span>{t('welcome.milk')}</span><span className="stamp stamp-danger">{t('stamp.tomorrow')}</span></div>
          <div className="shelf-tag"><span>{t('welcome.ketchup')}</span><span className="stamp stamp-ok">{t('stamp.days', { n: 45 })}</span></div>
        </div>
      </div>

      <form className="welcome-form card" onSubmit={submit}>
        <label className="field">
          <span className="field-label">{t('welcome.shop')}</span>
          <input className="input" dir="auto" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field-label">{t('welcome.owner')}</span>
            <input className="input" dir="auto" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder={t('welcome.optional')} />
          </label>
          <label className="field">
            <span className="field-label">{t('welcome.city')}</span>
            <input className="input" dir="auto" value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
        </div>
        <button className="btn btn-primary btn-block" type="submit">{t('welcome.submit')}</button>
        <p className="hint">{t('welcome.hint')}</p>
      </form>
    </div>
  )
}
