import { useCoins } from '../world/coins'
import s from './CoinCount.module.css'

/** Coins picked up on this trip. Appears with the first one and bounces with each. */
export default function CoinCount() {
  const coins = useCoins()
  if (!coins) return null
  return (
    <p className={s.coins} aria-label={`${coins} ${coins === 1 ? 'coin' : 'coins'} collected`}>
      <span key={coins} className={s.coin} aria-hidden="true" />
      <span aria-hidden="true">{coins}</span>
    </p>
  )
}
