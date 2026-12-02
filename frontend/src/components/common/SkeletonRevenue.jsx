function SkeletonRevenue() {
  return (
    <div className="revenue-breakdown">
      <div className="skeleton-title" style={{ width: '200px', height: '24px', marginBottom: '1.5rem' }}></div>
      
      {/* Summary Cards */}
      <div className="revenue-summary-cards">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="summary-card" style={{ background: '#f9fafb' }}>
            <div className="skeleton-text" style={{ width: '80px', height: '14px', margin: '0 auto 0.5rem' }}></div>
            <div className="skeleton-text" style={{ width: '100px', height: '28px', margin: '0 auto 0.5rem' }}></div>
          </div>
        ))}
      </div>

      {/* Breakdown Table */}
      <div className="revenue-details" style={{ marginTop: '2rem' }}>
        <div className="skeleton-title" style={{ width: '250px', height: '20px', marginBottom: '1rem' }}></div>
        <table className="breakdown-table">
          <tbody>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <tr key={i}>
                <td><div className="skeleton-text" style={{ width: '120px' }}></div></td>
                <td className="amount"><div className="skeleton-text" style={{ width: '80px', marginLeft: 'auto' }}></div></td>
                <td className="percentage"><div className="skeleton-text" style={{ width: '50px', marginLeft: 'auto' }}></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default SkeletonRevenue;
