function SkeletonTable({ rows = 5 }) {
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th><div className="skeleton-text" style={{ width: '80px' }}></div></th>
            <th><div className="skeleton-text" style={{ width: '100px' }}></div></th>
            <th><div className="skeleton-text" style={{ width: '90px' }}></div></th>
            <th><div className="skeleton-text" style={{ width: '90px' }}></div></th>
            <th><div className="skeleton-text" style={{ width: '60px' }}></div></th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, index) => (
            <tr key={index}>
              <td><div className="skeleton-text" style={{ width: '90%' }}></div></td>
              <td><div className="skeleton-text" style={{ width: '85%' }}></div></td>
              <td><div className="skeleton-text" style={{ width: '80%' }}></div></td>
              <td><div className="skeleton-text" style={{ width: '75%' }}></div></td>
              <td><div className="skeleton-badge"></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SkeletonTable;
