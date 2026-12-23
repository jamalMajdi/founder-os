// Content analytics — pure calculations.
// Rules:
//  - Missing metrics are NEVER treated as zero.
//  - Averages only divide by records that actually contain the metric.
//  - Every average is reported together with the number of records it used.
//  - No engagement rate is computed (no consistent denominator exists).

/**
 * A metric is "recorded" when the user explicitly entered it (flag set),
 * or when it holds a positive value (legacy records created before the flag existed).
 * `0` without the flag = not recorded (legacy default), never counted as real data.
 */
export const isMetricRecorded = (item, field) => {
  if (!item) return false;
  if (item[`${field}Recorded`] === true) return true;
  const v = item[field];
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
};

const metricValue = (item, field) => {
  const v = Number(item[field]);
  return Number.isFinite(v) && v > 0 ? v : 0;
};

const summarize = (items, field) => {
  const recorded = items.filter((it) => isMetricRecorded(it, field));
  const total = recorded.reduce((sum, it) => sum + metricValue(it, field), 0);
  return {
    total,
    average: recorded.length > 0 ? Math.round(total / recorded.length) : null,
    recordedCount: recorded.length,
    missingCount: items.length - recorded.length,
  };
};

const groupBy = (items, keyField, labelField) => {
  const map = new Map();
  items.forEach((it) => {
    const key = (it[keyField] || '').trim();
    if (!key) return;
    if (!map.has(key)) map.set(key, { key, label: it[labelField] || key, items: [] });
    map.get(key).items.push(it);
  });
  return [...map.values()].map((g) => ({
    key: g.key,
    label: g.label,
    count: g.items.length,
    views: summarize(g.items, 'views'),
    engagement: summarize(g.items, 'engagement'),
  }));
};

/**
 * Compute analytics for content ideas from source records.
 * Only `stage === 'published'` items are analyzed.
 */
export const computeContentAnalytics = (contentIdeas) => {
  const all = Array.isArray(contentIdeas) ? contentIdeas : [];
  const published = all.filter((c) => c && c.stage === 'published');
  const empty = {
    publishedCount: published.length,
    views: { total: 0, average: null, recordedCount: 0, missingCount: 0 },
    engagement: { total: 0, average: null, recordedCount: 0, missingCount: 0 },
    byPlatform: [],
    byPillar: [],
    bestPerforming: null,
    worstPerforming: null,
    hasAnyViewsData: false,
    hasAnyEngagementData: false,
  };
  if (published.length === 0) return empty;

  const views = summarize(published, 'views');
  const engagement = summarize(published, 'engagement');

  // Performance comparison — only among items with recorded views.
  const withViews = published
    .filter((c) => isMetricRecorded(c, 'views'))
    .map((c) => ({ item: c, views: metricValue(c, 'views') }))
    .sort((a, b) => b.views - a.views);

  return {
    publishedCount: published.length,
    views,
    engagement,
    byPlatform: groupBy(published, 'platform', 'platform'),
    byPillar: groupBy(published, 'category', 'category'),
    bestPerforming: withViews.length > 0 ? withViews[0] : null,
    worstPerforming: withViews.length > 0 ? withViews[withViews.length - 1] : null,
    hasAnyViewsData: views.recordedCount > 0,
    hasAnyEngagementData: engagement.recordedCount > 0,
  };
};
