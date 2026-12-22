// Pasargad Electronic Payment, PEP: a company that gives shops the means to take card payments.
// On a Tehran street just after sunrise the visitor follows one card terminal from PEP's wall of
// terminals, through the merchant checks and the Shaparak registration that Hesam's system
// handles, to a shop's counter, where it takes its first payment. Walking tells the whole
// story; two optional actions let the visitor change the shop and pay again. No brand marks.

import { useEffect } from 'react'
import { registerAction } from '../../actions'
import { zones } from '../../conductor/timeline'
import Ground from '../Ground'
import { Coin } from '../kit'
import { useZoneFrame } from '../slot'
import Checks from './Checks'
import { LABELS } from './labels'
import { PAVEMENT, PAVEMENT_SIDE } from './palette'
import { PAY_REACH, PAY_X, canPay, pay, updatePayment } from './payment'
import Shaparak from './Shaparak'
import ShopFront from './ShopFront'
import { nextShop } from './shops'
import Street from './Street'
import TerminalWall from './TerminalWall'
import Traveller from './Traveller'

const zone = zones.pasargad

/** The keypad and the shop's raised pavement are built with their places. */
const streetLevel = (y: number) => y < 0.01

const COINS: [number, number][] = [
  [1.6, 0.8],
  [5.9, 1.9],
  [9.35, 1.8],
  [13, 0.8],
  [16.95, 1.7],
  [19.4, 1.3],
]

function useActions() {
  useEffect(() => {
    const remove = [
      // From where the resume card no longer covers the terminal and its name.
      registerAction({ id: 'pasargad-shop', zone: 'pasargad', x: 3.6, reach: 1.6, label: LABELS.changeShop, run: nextShop }),
      registerAction({ id: 'pasargad-pay', zone: 'pasargad', x: PAY_X, reach: PAY_REACH, label: LABELS.pay, enabled: canPay, run: pay }),
    ]
    return () => remove.forEach((off) => off())
  }, [])
}

export default function Pasargad() {
  useActions()
  // Before the parts below read it, so everything shows the same moment.
  useZoneFrame(({ clock }) => updatePayment(clock.elapsedTime), -0.5)
  return (
    <group>
      <Ground zone={zone} top={PAVEMENT} side={PAVEMENT_SIDE} filter={streetLevel} />
      <group position={[zone.origin[0], zone.origin[1], 0]}>
        <Street />
        <TerminalWall />
        <Checks />
        <Shaparak />
        <ShopFront />
        <Traveller />
        {COINS.map(([x, y]) => (
          <Coin key={x} x={x} y={y} />
        ))}
      </group>
    </group>
  )
}
