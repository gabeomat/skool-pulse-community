
interface ParsedMember {
  joinedDate: Date;
  monthlyPrice: number;
  originalPrice: number;
  interval: 'month' | 'year' | 'free';
  ltv: number;
}

interface MonthlySnapshot {
  month: string; // YYYY-MM-01
  members: number;
  mrr: number;
  newMrr: number;
  churnRevenue: number;
}

function parseCurrency(val: string): number {
  if (!val) return 0;
  const cleaned = val.replace(/[$,\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function parseDate(val: string): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

function toMonthKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

function addMonths(d: Date, n: number): Date {
  const result = new Date(d);
  result.setMonth(result.getMonth() + Math.round(n));
  return result;
}

export function parseSkoolCSV(csvText: string): ParsedMember[] {
  const lines = csvText.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  // Handle potential quoted headers with commas inside
  const headers = parseCSVLine(headerLine).map(h => h.trim().toLowerCase());

  const colIdx = {
    joined: headers.findIndex(h => h === 'joineddate' || h === 'joined date'),
    price: headers.findIndex(h => h === 'price'),
    interval: headers.findIndex(h => h === 'recurringinterval' || h === 'recurring interval'),
    ltv: headers.findIndex(h => h === 'ltv'),
  };

  if (colIdx.joined === -1 || colIdx.price === -1) return [];

  const members: ParsedMember[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const joinedDate = parseDate(cols[colIdx.joined]);
    if (!joinedDate) continue;

    const originalPrice = parseCurrency(cols[colIdx.price]);

    const intervalRaw = colIdx.interval !== -1 ? (cols[colIdx.interval] || '').trim().toLowerCase() : 'month';
    const isFree = originalPrice <= 0;
    const interval: 'month' | 'year' | 'free' = isFree ? 'free' : intervalRaw.startsWith('year') ? 'year' : 'month';
    const monthlyPrice = isFree ? 0 : interval === 'year' ? originalPrice / 12 : originalPrice;
    const ltv = colIdx.ltv !== -1 ? parseCurrency(cols[colIdx.ltv]) : 0;

    members.push({ joinedDate, monthlyPrice, originalPrice, interval, ltv });
  }

  return members;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

export interface ImportSummary {
  activeCount: number;
  churnedCount: number;
  dateRange: { from: string; to: string };
  months: MonthlySnapshot[];
}

export function reconstructHistory(
  activeMembers: ParsedMember[],
  churnedMembers: ParsedMember[]
): ImportSummary {
  // Estimate churn date for churned members
  const churnedWithDate = churnedMembers.map(m => {
    let monthsActive = 0;
    if (m.originalPrice > 0) {
      // For annual members, each billing period = 12 months
      // LTV / originalPrice = number of billing periods
      const periods = m.ltv / m.originalPrice;
      monthsActive = m.interval === 'year' ? periods * 12 : periods;
    }
    const churnDate = addMonths(m.joinedDate, monthsActive);
    return { ...m, churnDate };
  });

  // Find date range
  const allDates = [
    ...activeMembers.map(m => m.joinedDate),
    ...churnedMembers.map(m => m.joinedDate),
  ];
  if (allDates.length === 0) {
    return { activeCount: 0, churnedCount: 0, dateRange: { from: '', to: '' }, months: [] };
  }

  const earliest = new Date(Math.min(...allDates.map(d => d.getTime())));
  const now = new Date();
  const startMonth = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
  const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const months: MonthlySnapshot[] = [];
  const current = new Date(startMonth);

  while (current <= endMonth) {
    const monthKey = toMonthKey(current);
    const monthEnd = addMonths(current, 1);

    // Active members this month: joined before month-end
    const activeThisMonth = activeMembers.filter(m => m.joinedDate < monthEnd);

    // For the current month, churned members are definitively gone — don't count them.
    // For historical months, estimate when they were still active using churn date.
    const isCurrentMonth = current.getTime() === endMonth.getTime();
    const churnedStillActive = isCurrentMonth
      ? []
      : churnedWithDate.filter(
          m => m.joinedDate < monthEnd && m.churnDate > current
        );

    const totalActive = activeThisMonth.length + churnedStillActive.length;
    const mrr = [...activeThisMonth, ...churnedStillActive].reduce((sum, m) => sum + m.monthlyPrice, 0);

    // New MRR: members who joined this month
    const newThisMonth = [
      ...activeMembers.filter(m => m.joinedDate >= current && m.joinedDate < monthEnd),
      ...churnedMembers.filter(m => m.joinedDate >= current && m.joinedDate < monthEnd),
    ];
    const newMrr = newThisMonth.reduce((sum, m) => sum + m.monthlyPrice, 0);

    // Churn this month: churned members whose churn date falls in this month
    const churnedThisMonth = churnedWithDate.filter(
      m => m.churnDate >= current && m.churnDate < monthEnd
    );
    const churnRevenue = churnedThisMonth.reduce((sum, m) => sum + m.monthlyPrice, 0);

    months.push({
      month: monthKey,
      members: totalActive,
      mrr: Math.round(mrr * 100) / 100,
      newMrr: Math.round(newMrr * 100) / 100,
      churnRevenue: Math.round(churnRevenue * 100) / 100,
    });

    current.setMonth(current.getMonth() + 1);
  }

  return {
    activeCount: activeMembers.length,
    churnedCount: churnedMembers.length,
    dateRange: {
      from: toMonthKey(earliest),
      to: toMonthKey(now),
    },
    months,
  };
}
