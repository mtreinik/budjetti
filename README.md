# budjetti

Budgeting helper application

## Usage

```
nvm use
npm install
node index.ts bank-records.csv account-rules.json
```

where `bank-records.csv` is a CSV file with the following columns:

```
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
```

and `account-rules.json` is a JSON file with the following structure:

```json
[
  {
    "Tili": 101,
    "amountSign": "positive",
    "match": {
      "Nimi": ["VIHDIN KUNTA"],
      "Viesti": ["Palkka"]
    }
  },
  {
    "Tili": 102,
    "amountSign": "positive",
    "match": {
      "Nimi": ["REAKTOR INNOVATIONS OY"]
    }
  },
  ...
  {
    "Tili": 201,
    "amountSign": "negative",
    "match": {
      "Nimi": ["NORDEA LAINAT"]
    }
  },
  {
    "Tili": 211,
    "amountSign": "negative",
    "match": {
      "Nimi": ["ABC ", "ST1", "NESTE EXPRESS "]
    }
  }
]
```

The program outputs equations for calculating the balance of each known account and a list of transactions that could
not be automatically categorized into any account.
