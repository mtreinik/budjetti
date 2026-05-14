import { parse } from 'csv-parse/sync'
import { stringify } from 'csv-stringify/sync'
import * as fs from 'node:fs'

type BankRecord = {
  Tili: number
  Kirjauspäivä: string
  Määrä: number
  Maksaja: string
  Maksunsaaja: string
  Nimi: string
  Otsikko: string
  Viesti: string
  Viitenumero: string
  Saldo: number
  Valuutta: string
}

type AccountRule = {
  Tili: number
  amountSign: 'positive' | 'negative'
  match: Record<string, Array<string>>
}

function loadRules(): AccountRule[] {
  const localAccountRulesPath = './local-account-rules.json'
  const accountRulesPath = './account-rules.json'
  const path = fs.existsSync(localAccountRulesPath)
    ? localAccountRulesPath
    : accountRulesPath
  const rulesData = fs.readFileSync(path, 'utf8')
  return JSON.parse(rulesData) as AccountRule[]
}

function evaluateRule(record: BankRecord, rule: AccountRule): boolean {
  const amountSign = record.Määrä >= 0 ? 'positive' : 'negative'
  if (rule.amountSign !== amountSign) {
    return false
  }

  return Object.entries(rule.match).every(([field, values]) => {
    const fieldValue = String(record[field as keyof BankRecord])
    return values.some((value) =>
      fieldValue.toLowerCase().includes(value.toLowerCase())
    )
  })
}

function guessAccount(record: BankRecord, rules: AccountRule[]): number {
  for (const rule of rules) {
    if (evaluateRule(record, rule)) {
      return rule.Tili
    }
  }
  return 0
}

function fromFinnishDecimalNumber(value) {
  const normalized = String(value).replace(/\s/g, '').replace(',', '.')
  const num = Number(normalized)
  return Number.isNaN(num) ? value : num
}

async function main() {
  const argv = process.argv.slice(2)
  const file = argv[0]
  const raw = fs.readFileSync(file, 'utf8')
  const records = parse(raw, {
    delimiter: ';',
    columns: (columns: string[]) =>
      columns.map((c) => c.replace(/^\uFEFF/, '').trim()),
    skip_empty_lines: true,
    trim: true,
    cast: (value, context) => {
      if (context.column === 'Määrä' || context.column === 'Saldo') {
        return fromFinnishDecimalNumber(value)
      }
      return value
    },
  }) as BankRecord[]

  const rules = loadRules()

  const sumsPerAccount = records.reduce(
    (acc, record) => {
      const account = guessAccount(record, rules)
      const amount = record.Määrä
      if (!acc[account]) {
        acc[account] = `=${amount}`
      } else {
        if (amount > 0) {
          acc[account] += `+${amount}`
        } else {
          acc[account] += `-${-amount}`
        }
      }
      return acc
    },
    {} as Record<string, string>
  )
  Object.entries(sumsPerAccount).forEach(([account, sum]) => {
    console.log(`Account ${account} ${sum}`)
  })

  const recordsWithTili = records.map((record) => ({
    ...record,
    Tili: guessAccount(record, rules),
  }))

  const recordsWithUnknownAccount = recordsWithTili.filter(
    (record) => record.Tili === 0
  )
  const output = stringify(recordsWithUnknownAccount, {
    header: true,
    delimiter: ';',
    columns: [
      'Tili',
      'Määrä',
      'Kirjauspäivä',
      'Maksaja',
      'Maksunsaaja',
      'Nimi',
      'Otsikko',
      'Viesti',
      'Viitenumero',
      'Saldo',
      'Valuutta',
    ],
  })
  console.log('\nRecords with unknown account:\n\n')
  console.log(output)
}

main().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
