// Every word on the area's signs, in one place so a label can change without touching the
// scene. The label fonts only have Latin letters.

export const LABELS = {
  wall: 'PEP card terminals',
  /** One per key, in walking order. `detail` is an optional second line. */
  checks: [
    { title: 'Phone + ID', detail: 'Shahkar' },
    { title: 'Bank account' },
    { title: 'Address', detail: 'Postal code' },
  ] as { title: string; detail?: string }[],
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
