

# Fix CSV Import: Member Count & MRR Discrepancy

## Root Cause

Two bugs in `reconstructHistory()` in `src/lib/csvImport.ts`:

**Bug 1 — Churned members counted as still active in the current month.** The churn date is *estimated* using `JoinedDate + (LTV / Price)`. If that estimate lands in the future, the churned member gets counted in the current month — even though they're definitively churned (they're in the churned CSV). This inflates both member count and MRR.

**Bug 2 — Free churned members miscounted.** Free churned members have `originalPrice = 0`, so `monthsActive = 0`, making `churnDate = joinedDate`. They vanish from history almost immediately. While they don't affect MRR, they could affect member counts in edge cases.

Together, these explain the +2 members (170 vs 168) and +$65 MRR ($3,037 vs $2,972) — a few churned members with overestimated churn dates are being included in the current month.

## Fix

**One change in `src/lib/csvImport.ts` → `reconstructHistory()`:**

For the **current month** (the last month in the loop), never count churned members as active. They are in the churned CSV, meaning they've already left. The estimated churn date should only be used for **historical months** to approximate when they were still around.

Specifically, add a check: if the month being calculated is the current month (i.e., `current.getTime() === endMonth.getTime()`), skip churned members entirely from the active count and MRR. For historical months, keep the existing estimation logic.

This is a one-file, ~5-line change.

