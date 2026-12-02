function SkeletonCalendar() {
  const days = Array.from({ length: 35 }, (_, i) => i + 1);
  
  return (
    <div className="calendar-view">
      <div className="calendar-header" style={{ marginBottom: '1rem' }}>
        <div className="skeleton-title" style={{ width: '150px', height: '28px' }}></div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div className="skeleton-button" style={{ width: '100px', height: '36px' }}></div>
          <div className="skeleton-button" style={{ width: '100px', height: '36px' }}></div>
        </div>
      </div>
      
      <div className="calendar-grid" style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(7, 1fr)', 
        gap: '0.5rem',
        marginTop: '1rem'
      }}>
        {/* Day headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>
            {day}
          </div>
        ))}
        
        {/* Calendar days */}
        {days.map((day) => (
          <div 
            key={day} 
            style={{ 
              padding: '1rem', 
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              minHeight: '80px',
              position: 'relative'
            }}
          >
            <div className="skeleton-text" style={{ width: '30px', height: '14px', marginBottom: '0.5rem' }}></div>
            {day % 3 === 0 && (
              <div className="skeleton-badge" style={{ width: '100%', height: '20px', marginBottom: '0.25rem' }}></div>
            )}
            {day % 5 === 0 && (
              <div className="skeleton-badge" style={{ width: '100%', height: '20px' }}></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default SkeletonCalendar;
