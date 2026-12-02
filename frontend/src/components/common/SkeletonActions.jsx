function SkeletonActions() {
  return (
    <div className="dashboard-section quick-actions">
      <div className="skeleton-title" style={{ width: '150px', height: '24px', marginBottom: '1rem' }}></div>
      <div className="actions-grid">
        <div className="action-card" style={{ background: '#f9fafb', border: '1px solid #e5e7eb' }}>
          <div className="skeleton-title" style={{ width: '120px', height: '20px', marginBottom: '0.5rem' }}></div>
          <div className="skeleton-text" style={{ width: '150px', height: '14px' }}></div>
        </div>
        <div className="action-card" style={{ background: '#f9fafb', border: '1px solid #e5e7eb' }}>
          <div className="skeleton-title" style={{ width: '120px', height: '20px', marginBottom: '0.5rem' }}></div>
          <div className="skeleton-text" style={{ width: '150px', height: '14px' }}></div>
        </div>
      </div>
    </div>
  );
}

export default SkeletonActions;
