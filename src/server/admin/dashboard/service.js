import { prisma } from '../../../lib/prisma';

const MONTH_BUCKETS = 8;
const YEAR_BUCKETS = 6;
const DASHBOARD_CACHE_TTL_MS = 30 * 1000;
const DASHBOARD_RETRY_DELAY_MS = 150;

let dashboardCache = {
  expiresAt: 0,
  data: null,
  pendingPromise: null
};

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC'
});

const startOfUtcMonth = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));

const addUtcMonths = (date, count) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1, 0, 0, 0, 0));

const startOfUtcYear = (date) => new Date(Date.UTC(date.getUTCFullYear(), 0, 1, 0, 0, 0, 0));

const addUtcYears = (date, count) =>
  new Date(Date.UTC(date.getUTCFullYear() + count, 0, 1, 0, 0, 0, 0));

const startOfUtcWeek = (date) => {
  const day = date.getUTCDay();
  const diff = (day + 6) % 7;
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - diff, 0, 0, 0, 0)
  );
};

const toMonthKey = (value) => {
  const date = new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
};

const toYearKey = (value) => String(new Date(value).getUTCFullYear());

const buildMonthStarts = (now, count) => {
  const currentMonthStart = startOfUtcMonth(now);
  return Array.from({ length: count }, (_, index) => addUtcMonths(currentMonthStart, index - (count - 1)));
};

const buildYearStarts = (now, count) => {
  const currentYearStart = startOfUtcYear(now);
  return Array.from({ length: count }, (_, index) => addUtcYears(currentYearStart, index - (count - 1)));
};

const queryGroupedEntityCounts = async ({ db, entity, period, start, end }) => {
  const dateTruncValue = period === 'year' ? 'year' : 'month';

  if (entity === 'users') {
    return db.$queryRaw`
      SELECT DATE_TRUNC(${dateTruncValue}, "createdAt") AS bucket, COUNT(*)::int AS count
      FROM "StudentUser"
      WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
      GROUP BY 1
      ORDER BY 1 ASC
    `;
  }

  return db.$queryRaw`
    SELECT DATE_TRUNC(${dateTruncValue}, "createdAt") AS bucket, COUNT(*)::int AS count
    FROM "Topic"
    WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY 1
    ORDER BY 1 ASC
  `;
};

const buildCumulativeTrend = async ({ db, entity, period, bucketStarts, windowStart, windowEnd }) => {
  const baselineCount =
    entity === 'users'
      ? await db.studentUser.count({ where: { createdAt: { lt: windowStart } } })
      : await db.topic.count({ where: { createdAt: { lt: windowStart } } });

  const rows = await queryGroupedEntityCounts({
    db,
    entity,
    period,
    start: windowStart,
    end: windowEnd
  });

  const keyedCounts = rows.reduce((accumulator, row) => {
    const key = period === 'year' ? toYearKey(row.bucket) : toMonthKey(row.bucket);
    accumulator[key] = Number(row.count || 0);
    return accumulator;
  }, {});

  let runningTotal = baselineCount;
  const labels = bucketStarts.map((bucketStart) =>
    period === 'year' ? String(bucketStart.getUTCFullYear()) : monthFormatter.format(bucketStart)
  );
  const values = bucketStarts.map((bucketStart) => {
    const key = period === 'year' ? toYearKey(bucketStart) : toMonthKey(bucketStart);
    runningTotal += Number(keyedCounts[key] || 0);
    return runningTotal;
  });

  return { labels, values };
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const computeDashboardMetricsWithRetry = async () => {
  try {
    return await computeDashboardMetricsForAdmin();
  } catch (firstError) {
    if (firstError?.code === 'P2037') {
      throw firstError;
    }
    await wait(DASHBOARD_RETRY_DELAY_MS);
    return computeDashboardMetricsForAdmin().catch(() => {
      throw firstError;
    });
  }
};

const computeDashboardMetricsForAdmin = async () => {
  const now = new Date();
  const currentMonthStart = startOfUtcMonth(now);
  const previousMonthStart = addUtcMonths(currentMonthStart, -1);
  const nextMonthStart = addUtcMonths(currentMonthStart, 1);
  const currentWeekStart = startOfUtcWeek(now);

  const monthStarts = buildMonthStarts(now, MONTH_BUCKETS);
  const yearStarts = buildYearStarts(now, YEAR_BUCKETS);
  const monthWindowStart = monthStarts[0];
  const monthWindowEnd = addUtcMonths(monthStarts[monthStarts.length - 1], 1);
  const yearWindowStart = yearStarts[0];
  const yearWindowEnd = addUtcYears(yearStarts[yearStarts.length - 1], 1);

  const {
    totalUsers,
    totalTopics,
    usersCreatedThisMonth,
    usersCreatedPreviousMonth,
    topicsCreatedThisWeek,
    usersMonthlyTrend,
    usersYearlyTrend,
    topicsMonthlyTrend,
    topicsYearlyTrend
  } = await prisma.$transaction(async (db) => {
    const totalUsers = await db.studentUser.count();
    const totalTopics = await db.topic.count();
    const usersCreatedThisMonth = await db.studentUser.count({
      where: {
        createdAt: {
          gte: currentMonthStart,
          lt: nextMonthStart
        }
      }
    });
    const usersCreatedPreviousMonth = await db.studentUser.count({
      where: {
        createdAt: {
          gte: previousMonthStart,
          lt: currentMonthStart
        }
      }
    });
    const topicsCreatedThisWeek = await db.topic.count({
      where: {
        createdAt: {
          gte: currentWeekStart,
          lte: now
        }
      }
    });
    const usersMonthlyTrend = await buildCumulativeTrend({
      db,
      entity: 'users',
      period: 'month',
      bucketStarts: monthStarts,
      windowStart: monthWindowStart,
      windowEnd: monthWindowEnd
    });
    const usersYearlyTrend = await buildCumulativeTrend({
      db,
      entity: 'users',
      period: 'year',
      bucketStarts: yearStarts,
      windowStart: yearWindowStart,
      windowEnd: yearWindowEnd
    });
    const topicsMonthlyTrend = await buildCumulativeTrend({
      db,
      entity: 'topics',
      period: 'month',
      bucketStarts: monthStarts,
      windowStart: monthWindowStart,
      windowEnd: monthWindowEnd
    });
    const topicsYearlyTrend = await buildCumulativeTrend({
      db,
      entity: 'topics',
      period: 'year',
      bucketStarts: yearStarts,
      windowStart: yearWindowStart,
      windowEnd: yearWindowEnd
    });

    return {
      totalUsers,
      totalTopics,
      usersCreatedThisMonth,
      usersCreatedPreviousMonth,
      topicsCreatedThisWeek,
      usersMonthlyTrend,
      usersYearlyTrend,
      topicsMonthlyTrend,
      topicsYearlyTrend
    };
  });

  const usersGrowthPercentThisMonth =
    usersCreatedPreviousMonth > 0
      ? ((usersCreatedThisMonth - usersCreatedPreviousMonth) / usersCreatedPreviousMonth) * 100
      : usersCreatedThisMonth > 0
        ? 100
        : 0;

  return {
    ok: true,
    stats: {
      totalUsers,
      totalTopics,
      usersGrowthPercentThisMonth: Number(usersGrowthPercentThisMonth.toFixed(1)),
      topicsAddedThisWeek: topicsCreatedThisWeek
    },
    trends: {
      users: {
        monthly: usersMonthlyTrend,
        yearly: usersYearlyTrend
      },
      topics: {
        monthly: topicsMonthlyTrend,
        yearly: topicsYearlyTrend
      }
    }
  };
};

export const getDashboardMetricsForAdmin = async () => {
  const now = Date.now();
  if (dashboardCache.data && dashboardCache.expiresAt > now) {
    return { data: dashboardCache.data, cacheHit: true };
  }

  if (dashboardCache.pendingPromise) {
    const sharedResult = await dashboardCache.pendingPromise;
    return { data: sharedResult, cacheHit: true };
  }

  dashboardCache.pendingPromise = computeDashboardMetricsWithRetry();

  try {
    const freshData = await dashboardCache.pendingPromise;
    dashboardCache = {
      data: freshData,
      expiresAt: Date.now() + DASHBOARD_CACHE_TTL_MS,
      pendingPromise: null
    };
    return { data: freshData, cacheHit: false };
  } catch (error) {
    dashboardCache.pendingPromise = null;
    if (dashboardCache.data) {
      // Prefer stale dashboard data over a hard failure on transient backend issues.
      return { data: dashboardCache.data, cacheHit: true };
    }
    throw error;
  }
};
