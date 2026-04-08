

# CSV Import — Generic Implementation Plan

## Approach

The import logic will be fully generic — it parses based on the **standard Skool CSV column headers**, not your specific data. Your CSVs were only used to understand the format. Any Skool community owner exporting their members will get the same column structure.

## Key columns used (by header name, not position)

| Header | Purpose |
|---|---|
| `JoinedDate` | When member joined |
| `Price` | Membership price (dollar sign stripped) |
| `Recurring Interval` | `"month"` or `"year"` — yearly converted to monthly equivalent |
| `LTV` | Lifetime value — used to estimate churn date for churned members |

All other columns (`FirstName`, `LastName`, `Email`, `Invited By`, `Question1-3`, `Answer1-3`, `Tier`) are ignored by the import logic. No member PII is stored in the database — only aggregated monthly metrics.

## Implementation Details

### 1. CSV Parser (`src/lib/csvImport.ts`)
- Finds columns by **header name** (case-insensitive, trimmed) — works regardless of column order or extra columns
- Strips `$` and commas from Price/LTV fields
- Handles missing/empty values gracefully (skip rows with no price)
- Normalizes `Recurring Interval` to lowercase for comparison

### 2. History Reconstruction (same file)
- Groups members into monthly buckets based on `JoinedDate`
- For churned members: estimates churn month as `JoinedDate + (LTV / Price)` months
- Calculates per-month: **active members**, **MRR**, **New MRR**, **Churn Revenue**
- No hardcoded tier names, prices, or date ranges — everything derived from the data

### 3. Settings UI (`SettingsTab.tsx`)
- New "Import Skool Data" card with two file inputs:
  - "Active Members CSV"
  - "Churned Members CSV"
- Shows a preview summary after parsing (member counts, date range detected)
- "Import" button upserts aggregated data into `monthly_entries` and `daily_entries`
- Option to re-import (overwrites existing data for those months)

### 4. Data Storage
- Only **aggregated numbers** are written to the database — no member names, emails, or personal data
- Uses existing `monthly_entries` table (new_mrr, churn_revenue per month)
- Uses existing `daily_entries` table (mrr, members snapshot on 1st of each month)
- No database migrations needed

### 5. Privacy by Design
- CSV parsing happens entirely **client-side** — raw CSV data never leaves the browser
- No new tables for individual member records
- The app stores only: member count, MRR, new MRR, churn revenue per month

