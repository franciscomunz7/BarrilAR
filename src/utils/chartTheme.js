export function getChartColors(isDark) {
  return {
    grid: isDark ? '#232833' : '#E3E6EC',
    tick: isDark ? '#9AA2B1' : '#5B6474',
  };
}

export function getTooltipProps(isDark, isBarChart = false) {
  return {
    contentStyle: {
      backgroundColor: isDark ? '#161A22' : '#FFFFFF',
      borderColor: isDark ? '#2D3545' : '#D8DEE8',
      borderRadius: '0.75rem',
      fontSize: '12px',
      boxShadow: isDark
        ? '0 10px 25px rgba(0, 0, 0, 0.45)'
        : '0 8px 20px rgba(17, 19, 24, 0.08)',
    },
    labelStyle: {
      color: isDark ? '#F4F5F7' : '#111318',
      fontWeight: 600,
      marginBottom: '4px',
    },
    itemStyle: {
      color: isDark ? '#E5E7EB' : '#374151',
    },
    cursor: isBarChart
      ? { fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }
      : { stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)', strokeDasharray: '3 3' },
  };
}
