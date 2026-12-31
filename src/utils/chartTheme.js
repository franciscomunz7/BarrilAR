export function getChartColors(isDark) {
  return {
    grid: isDark ? '#232833' : '#CBD5E1',
    tick: isDark ? '#9AA2B1' : '#334155',
  };
}

export function getTooltipProps(isDark, isBarChart = false) {
  return {
    contentStyle: {
      backgroundColor: isDark ? '#161A22' : '#FFFFFF',
      borderColor: isDark ? '#2D3545' : '#CBD5E1',
      borderRadius: '0.75rem',
      fontSize: '12px',
      boxShadow: isDark
        ? '0 10px 25px rgba(0, 0, 0, 0.45)'
        : '0 8px 20px rgba(15, 23, 42, 0.12)',
    },
    labelStyle: {
      color: isDark ? '#F4F5F7' : '#0F172A',
      fontWeight: 600,
      marginBottom: '4px',
    },
    itemStyle: {
      color: isDark ? '#E5E7EB' : '#1E293B',
    },
    cursor: isBarChart
      ? { fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }
      : { stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)', strokeDasharray: '3 3' },
  };
}
