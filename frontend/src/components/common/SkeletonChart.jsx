function SkeletonChart() {
  return (
    <div className="revenue-chart">
      <div className="chart-header">
        <div className="skeleton-title" style={{ width: '150px', height: '24px' }}></div>
        <div className="period-toggle">
          <div className="skeleton-button" style={{ width: '80px', height: '36px', margin: 0 }}></div>
          <div className="skeleton-button" style={{ width: '80px', height: '36px', margin: 0 }}></div>
          <div className="skeleton-button" style={{ width: '100px', height: '36px', margin: 0 }}></div>
        </div>
      </div>
      <div className="chart-container" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', padding: '2rem' }}>
        {/* Fake chart bars */}
        {[60, 80, 50, 90, 70, 85, 65, 75, 55, 95, 70, 80].map((height, i) => (
          <div 
            key={i} 
            className="skeleton-chart-bar"
            style={{ 
              flex: 1,
              height: `${height}%`,
              background: '#e5e7eb',
              borderRadius: '4px 4px 0 0',
              animation: `skeleton-shimmer 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.1}s`
            }}
          ></div>
        ))}
      </div>
    </div>
  );
}

export default SkeletonChart;
