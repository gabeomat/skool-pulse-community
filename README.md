# Skool Community Tracker

A personal dashboard for **Skool community owners** to track daily metrics, log member acquisitions, manage recurring tasks, and get AI-powered strategic insights — all in one place.

---

## What This App Does

This is a single-user SaaS-style dashboard designed for solopreneurs running paid Skool communities. It helps you:

1. **Track daily Skool metrics** — MRR, retention, members, traffic, discovery, profile/group activity, plus qualitative CEO notes (biggest win, bottleneck, real priority).
2. **Log member acquisitions** — Quick-select tier price and interval (monthly/annual/free) with optional source note. Acquisitions auto-update MRR and member count from a baseline.
3. **Track monthly revenue** — Manually enter monthly new MRR, churn revenue, and churn % (metrics available once a month from Skool).
4. **Manage weighted daily tasks** — A task tracker with 3 categories and impact weights (x1–x5) plus a 35-day visual heatmap.
5. **Get AI strategic insights** — An AI Strategist analyzes your metrics, trends, and community context to give you actionable advice.

---

## Features In Detail

### Overview Tab
- **MRR Goal Progress Bar** — Visual bar showing progress toward your MRR target.
- **KPI Cards** — Current MRR (baseline + acquisition MRR), Members (baseline + acquisitions), Retention, Avg Engagement, Days Tracked, New via Acquisitions.
- **Strategic Snapshot** — Auto-generated signal cards comparing latest vs previous entry: "What Changed", "What Looks Off", "What to Focus on Next", plus CEO notes.
- **AI Strategist Card** — On-demand AI analysis returning: Main Insight, Biggest Risk, Best Next Move, and Deprioritize. Cached per date.
- **MRR Trend Chart** — Line chart of MRR over time.

### Skool Metrics Tab
- **Daily Entry Form** — Date picker defaulting to yesterday. Fields: MRR, Retention %, Members, Traffic, Discovery, Profile Activity, Group Activity, One Thing, Biggest Win, Biggest Bottleneck, Real Priority. Pre-fills from previous entry for numeric fields.
- **Log Acquisition** — Quick-select with count, tier price, interval (monthly/annual/free), and optional note (e.g. "paid ads", "organic", "YouTube"). Each acquisition adds to the running MRR and member totals.
- **Monthly Revenue Section** — Three manual input cards: Monthly New MRR, Monthly Churn Revenue, Monthly Churn %. These are entered once a month from Skool community data.
- **KPI Summary Cards** — Latest MRR, Retention, Members, Avg Traffic, Avg Discovery.
- **Charts** — MRR over time, Retention %, Traffic & Discovery (dual axis), Community Activity (bar chart: profile vs group).
- **Data Table** — All daily entries with click-to-edit. Export to CSV button.

### Tasks Tab
- **3 task categories:**
  - **Daily Ops** — Enter Skool Metrics, Post in My Community, Engage with my members
  - **Content & Visibility** — Post in Other Community, Share Social Media Content, Share YouTube Video, Email my list
  - **Product & Value** — Work on current projects, Deliver something new to the community, DM members – extra touch points
- **Weighted impact scoring** — Each task has a weight (x1–x5). Daily impact score = sum of completed task weights.
- **Auto-seeding** — Default tasks are automatically created for each new day.
- **Custom tasks** — Users can add/remove tasks per day.
- **35-day Impact Heatmap** — Visual grid showing daily impact scores with color intensity.
- **Date navigation** — Browse between days with prev/next arrows.

### Settings Tab
- **Community Name** — Displayed in the header.
- **MRR Goal** — Target for the progress bar (default $5,000).
- **Membership Tiers** — Configurable tier labels and prices used for acquisition quick-select.
- **Community Context** — Free-text (max 500 words) describing your niche, audience, and goals. Fed to the AI Strategist for personalized advice.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 18 + TypeScript 5 |
| **Build tool** | Vite 5 |
| **Styling** | Tailwind CSS v3 with custom Memphis/neo-brutalist design system |
| **UI components** | shadcn/ui (Radix primitives) |
| **Charts** | Recharts |
| **Backend** | Supabase (Postgres database, Auth, Edge Functions, Row-Level Security) |
| **AI** | Lovable AI Gateway → Google Gemini 3 Flash (via Edge Function) |
| **Routing** | React Router DOM v6 |
| **State** | React hooks + Supabase client (no Redux/Zustand) |
| **Notifications** | Sonner toast library |
| **Fonts** | Fredoka (display), Space Grotesk (body) |

---

## Design System

The app uses a **Memphis / neo-brutalist** design language:

- **Bold black borders** (2.5px) on cards, inputs, and buttons
- **Offset box shadows** (`3px 3px 0` solid black)
- **Color palette:**
  - Primary (sky blue): `hsl(193, 59%, 70%)` — progress bars, active states, fills
  - Secondary (near-black): `hsl(0, 0%, 8%)` — text, borders, dark buttons
  - Tertiary (warm amber): `hsl(30, 90%, 55%)` — accent cards, highlights
  - Accent (deep teal): `hsl(193, 50%, 35%)` — chart lines, focus elements, AI strategist
  - Background (soft sky): `hsl(193, 59%, 89%)`
  - Card (white): `hsl(0, 0%, 100%)`
  - Foreground (near-black): `hsl(0, 0%, 8%)`
  - Destructive (red): `hsl(0, 84%, 50%)`
- **Custom CSS classes:** `memphis-card`, `memphis-card-coral`, `memphis-card-teal`, `memphis-card-yellow`, `memphis-btn-primary`, `memphis-btn-outline`, `memphis-input`
- **KPI cards** with subtle CSS rotation tilts (`kpi-tilt-1` through `kpi-tilt-5`)

---

## Database Schema

### `daily_entries`
Stores one row per user per date for daily Skool metrics.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| date | date | Entry date |
| mrr | numeric | Monthly recurring revenue |
| retention | numeric | Retention percentage |
| members | integer | Total member count |
| traffic | integer | Daily traffic |
| discovery | integer | Discovery score |
| profile_activity | integer | Profile activity score |
| group_activity | integer | Group activity score |
| one_thing | text | #1 priority for the day |
| biggest_win | text | CEO note |
| biggest_bottleneck | text | CEO note |
| real_priority | text | CEO note |
| tier_conversions | jsonb | Reserved for tier tracking |

### `acquisitions`
Logs individual member acquisition events. Used to calculate running MRR and member count from baseline.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| date | date | Acquisition date |
| count | integer | Number of members acquired |
| tier_price | numeric | Price per member |
| interval | text | `month`, `year`, or `free` |
| note | text | Source note (e.g. "paid ads", "organic") |

### `monthly_revenue`
Manual monthly revenue tracking — entered once a month from Skool data.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| month | date | First of month (YYYY-MM-01) |
| new_mrr | numeric | New MRR added this month |
| churn_revenue | numeric | Revenue lost to churn |
| churn_percent | numeric | Churn percentage for the month |

### `tasks`
Weighted daily tasks with categories.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| date | date | Task date |
| label | text | Task description |
| category | text | `daily_ops`, `content_visibility`, or `product_value` |
| is_completed | boolean | Default false |
| is_default | boolean | Whether auto-seeded |
| weight | integer | Impact weight (1–5) |
| sort_order | integer | Display order within category |

### `user_settings`
One row per user.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| community_name | text | Display name |
| mrr_goal | numeric | Target MRR (default 5000) |
| membership_tiers | jsonb | Array of `{label, price}` |
| community_context | text | Free-text for AI context (max 500 words) |

### `ai_insights`
Cached AI-generated insights per user/date/module.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid (PK) | Auto-generated |
| user_id | uuid | References auth user |
| date | date | Insight date |
| module | text | Always `strategist` |
| insight_data | jsonb | `{main_insight, biggest_risk, best_next_move, deprioritize}` |

### Row-Level Security
All tables have RLS enabled with a single policy: **users can only read/write their own rows** (`auth.uid() = user_id`).

---

## Authentication

Email/password auth via Supabase Auth. No social login. The app shows:
- A login/signup form at `/` when not authenticated
- The dashboard when authenticated
- A sign-out button in the header

---

## Edge Functions

### `ai-strategist`
- **Trigger**: User clicks "Generate Insight" on the AI Strategist card
- **Input**: Today's metrics, 5-day trend, 3-month revenue history, community context, latest churn %
- **AI Model**: Google Gemini 3 Flash (via Lovable AI Gateway)
- **Output**: JSON with `main_insight`, `biggest_risk`, `best_next_move`, `deprioritize`
- **Caching**: Result is upserted into `ai_insights` table, keyed by `(user_id, date, module)`

---

## File Structure

```
src/
├── App.tsx                          # Router setup
├── main.tsx                         # Entry point with providers
├── index.css                        # Design system tokens + Memphis styles
├── pages/
│   ├── Index.tsx                    # Auth gate → Dashboard or AuthPage
│   ├── AuthPage.tsx                 # Login/signup form
│   ├── Dashboard.tsx                # Tab layout (Overview, Metrics, Tasks, Settings)
│   └── NotFound.tsx
├── components/
│   ├── NavLink.tsx                  # Reusable navigation link component
│   └── dashboard/
│       ├── OverviewTab.tsx          # KPIs + snapshot + AI + MRR chart
│       ├── MetricsTab.tsx           # Daily entry form + acquisitions + monthly revenue + charts
│       ├── TasksTab.tsx             # Weighted task manager + heatmap
│       ├── SettingsTab.tsx          # Community settings + tiers + context
│       ├── KpiCard.tsx              # Reusable KPI display card
│       ├── MrrGoalBar.tsx           # Progress bar toward MRR goal
│       ├── StrategicSnapshot.tsx    # Auto-generated signal analysis
│       └── AiStrategistCard.tsx     # AI insight generation + display
├── hooks/
│   ├── useAuth.tsx                  # Auth context provider
│   ├── useDailyEntries.tsx          # CRUD for daily_entries
│   ├── useAcquisitions.tsx          # CRUD for acquisitions + MRR breakdown
│   ├── useMonthlyRevenue.tsx        # CRUD for monthly_revenue
│   ├── useTasks.tsx                 # CRUD for tasks + auto-seeding
│   └── useSettings.tsx              # CRUD for user_settings
├── lib/
│   └── utils.ts                     # Tailwind merge utility
└── integrations/supabase/
    ├── client.ts                    # Supabase client (auto-generated)
    └── types.ts                     # Database types (auto-generated)

supabase/
├── config.toml                      # Supabase project config
└── functions/
    └── ai-strategist/index.ts       # Edge function for AI insights
```

---

## MRR & Member Calculation

The app uses a **baseline + acquisitions** model:

1. **Baseline**: The first daily entry's MRR and member count serve as the starting point (entered manually when first setting up).
2. **Acquisitions**: Each logged acquisition adds to the running total:
   - Monthly members: `price × count` added to MRR
   - Annual members: `(price / 12) × count` added to MRR
   - Free members: counted in member totals but $0 MRR
3. **Current MRR** = baseline MRR + sum of all acquisition MRR
4. **Current Members** = baseline members + sum of all acquisition counts

---

## Default Task Configuration

Tasks are auto-seeded for each new day:

**Daily Ops** (⚙️)
| Task | Weight |
|------|--------|
| Enter Skool Metrics | x1 |
| Post in My Community | x2 |
| Engage with my members | x2 |

**Content & Visibility** (✏️)
| Task | Weight |
|------|--------|
| Post in Other Community | x2 |
| Share Social Media Content | x2 |
| Share YouTube Video | x3 |
| Email my list | x3 |

**Product & Value** (🔨)
| Task | Weight |
|------|--------|
| Work on current projects | x3 |
| Deliver something new to the community | x4 |
| DM members – extra touch points | x2 |

---

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key |
| `LOVABLE_API_KEY` | AI Gateway key (Edge Function secret, not in `.env`) |
