# API Nexa - Finance

Base URL: `http://localhost:8000`

## Autenticacao

Use JWT no header:

```
Authorization: Bearer <access>
```

## Categories

### GET /api/v1/categories

Query params opcionais:
- `kind=INCOME|EXPENSE`

Exemplo:

```bash
curl -H "Authorization: Bearer <access>" \
  "http://localhost:8000/api/v1/categories?kind=EXPENSE"
```

Resposta:

```json
[
  {
    "id": "uuid",
    "name": "Alimentacao",
    "kind": "EXPENSE",
    "icon": "",
    "is_default": true,
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T10:00:00Z"
  }
]
```

### POST /api/v1/categories

```bash
curl -X POST -H "Authorization: Bearer <access>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Mercado","kind":"EXPENSE","icon":"food"}' \
  http://localhost:8000/api/v1/categories
```

### PATCH /api/v1/categories/{id}

Apenas categorias do usuario.

### DELETE /api/v1/categories/{id}

Apenas categorias do usuario.

## Transactions

### GET /api/v1/transactions

Query params opcionais:
- `start=AAAA-MM-DD`
- `end=AAAA-MM-DD`
- `kind=INCOME|EXPENSE`

```bash
curl -H "Authorization: Bearer <access>" \
  "http://localhost:8000/api/v1/transactions?start=2024-01-01&end=2024-01-31"
```

### POST /api/v1/transactions

```bash
curl -X POST -H "Authorization: Bearer <access>" \
  -H "Content-Type: application/json" \
  -d '{"kind":"EXPENSE","amount":"120.50","category":null,"note":"Mercado"}' \
  http://localhost:8000/api/v1/transactions
```

### GET /api/v1/transactions/{id}

### PATCH /api/v1/transactions/{id}

### DELETE /api/v1/transactions/{id}

## Summary

### GET /api/v1/summary/month

Query params opcionais:
- `start=AAAA-MM-DD`
- `end=AAAA-MM-DD`

```bash
curl -H "Authorization: Bearer <access>" \
  "http://localhost:8000/api/v1/summary/month"
```

Resposta:

```json
{
  "income_total": "0.00",
  "expense_total": "0.00",
  "net_total": "0.00"
}
```

## Seed de categorias

```bash
python manage.py seed_categories
```

Idempotente: nao duplica categorias.

## Budgets

### GET /api/v1/budgets?month=AAAA-MM

```bash
curl -H "Authorization: Bearer <access>" \
  "http://localhost:8000/api/v1/budgets?month=2024-02"
```

### POST /api/v1/budgets (upsert)

```bash
curl -X POST -H "Authorization: Bearer <access>" \
  -H "Content-Type: application/json" \
  -d '{"category_id":"<uuid>","month":"2024-02","limit_amount":"200.00"}' \
  http://localhost:8000/api/v1/budgets
```

### DELETE /api/v1/budgets/{id}

```bash
curl -X DELETE -H "Authorization: Bearer <access>" \
  http://localhost:8000/api/v1/budgets/<id>
```

### GET /api/v1/budgets/progress?month=AAAA-MM

```bash
curl -H "Authorization: Bearer <access>" \
  "http://localhost:8000/api/v1/budgets/progress?month=2024-02"
```

Resposta:

```json
{
  "month": "2024-02",
  "totals": {
    "spent": "0.00",
    "limit": "0.00",
    "remaining": "0.00"
  },
  "categories": [
    {
      "category_id": "uuid",
      "name": "Alimentacao",
      "spent": "50.00",
      "limit": "200.00",
      "percent_used": 25,
      "remaining": "150.00"
    }
  ],
  "uncategorized": {
    "spent": "0.00",
    "limit": null,
    "percent_used": null,
    "remaining": null
  }
}
```

## Modo decisao

### POST /api/v1/decision/check

```bash
curl -X POST -H "Authorization: Bearer <access>" \
  -H "Content-Type: application/json" \
  -d '{"amount":"79.90","month":"2024-02","category_id":"<uuid>"}' \
  http://localhost:8000/api/v1/decision/check
```

Resposta:

```json
{
  "can_spend": true,
  "title": "Pode gastar.",
  "message": "Isso nao deve atrapalhar seu mes.",
  "details": {
    "spent": "50.00",
    "limit": "200.00",
    "after": "129.90"
  }
}
```
