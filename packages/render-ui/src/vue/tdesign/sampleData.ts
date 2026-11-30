/** Default demo region & search options (replace via hostHandlers in production) */
export const SAMPLE_AREA_OPTIONS = [
  {
    label: 'Guangdong',
    value: '440000',
    children: [
      {
        label: 'Shenzhen',
        value: '440300',
        children: [
          { label: 'Nanshan', value: '440305' },
          { label: 'Futian', value: '440304' },
        ],
      },
    ],
  },
  {
    label: 'California',
    value: 'US-CA',
    children: [
      {
        label: 'San Francisco',
        value: 'US-CA-SF',
        children: [{ label: 'SoMa', value: 'US-CA-SF-SOMA' }],
      },
    ],
  },
]

export const SAMPLE_COMPANY_NAMES = [
  'Acme Cloud Technologies Inc.',
  'Northstar Digital Labs LLC',
  'Prism Open Systems Ltd.',
]
