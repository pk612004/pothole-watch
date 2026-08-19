/**
 * severityConfig.js
 *
 * Single source of truth for turning a measured pothole depth (cm)
 * into a severity classification. Change the numbers below to
 * recalibrate the whole app — every component reads from here.
 *
 * These starter thresholds are a reasonable illustrative default,
 * not an engineering standard. Municipal road-maintenance teams
 * should replace them with values that match local pavement
 * guidelines before using this for real reporting.
 */

export const SEVERITY_THRESHOLDS_CM = {
  low: { max: 2.5, label: 'Low', emoji: '🟢', color: '#2f9e44' },
  medium: { max: 5, label: 'Medium', emoji: '🟠', color: '#e8590c' },
  high: { max: Infinity, label: 'High', emoji: '🔴', color: '#e03131' },
};

/**
 * Returns 'low' | 'medium' | 'high' for a given depth in centimeters.
 */
export function getSeverityFromDepth(depthCm) {
  const d = Number(depthCm);
  if (!Number.isFinite(d) || d < 0) return 'low';
  if (d <= SEVERITY_THRESHOLDS_CM.low.max) return 'low';
  if (d <= SEVERITY_THRESHOLDS_CM.medium.max) return 'medium';
  return 'high';
}

export function getSeverityMeta(severity) {
  return SEVERITY_THRESHOLDS_CM[severity] || SEVERITY_THRESHOLDS_CM.low;
}

export const SEVERITY_ORDER = ['low', 'medium', 'high'];
