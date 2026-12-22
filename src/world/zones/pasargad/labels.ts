// Every word on the area's signs, in one place so a label can change without touching the
// scene. The label fonts only have Latin letters.

export const LABELS = {
  wall: 'PEP card terminals',
  /** One per key, in walking order. `system` is the national service that does the check. */
  checks: [
    { title: 'Phone + ID', system: 'Shahkar' },
    { title: 'Bank account', system: 'Sayah' },
    { title: 'Address', system: 'Postal code' },
  ],
  network: 'Shaparak',
  /** What Shaparak is, for visitors who don't know the name. */
  networkKind: 'Card network',
  pending: 'Pending',
  approved: 'Approved',
  openingSoon: 'Opening soon',
  /** The stops of a payment, in order. */
  route: ['Terminal', 'PEP', 'Shaparak', 'Bank'],
  changeShop: 'Change shop',
  pay: 'Pay',
}
