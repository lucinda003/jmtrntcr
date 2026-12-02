import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SkeletonTable from '../../components/common/SkeletonTable';

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/customers');
      // Handle both paginated and non-paginated responses
      setCustomers(response.data.data || response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load customers');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;

    try {
      await api.delete(`/customers/${id}`);
      fetchCustomers();
    } catch (err) {
      alert('Failed to delete customer: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) return (
    <div className="customer-list">
      <div className="page-header">
        <h1>Customers</h1>
        <Link to="/customers/create" className="btn btn-primary">
          + Add Customer
        </Link>
      </div>
      <SkeletonTable rows={10} />
    </div>
  );
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="customer-list">
      <div className="page-header">
        <h1>Customers</h1>
        <Link to="/customers/create" className="btn btn-primary">
          + Add Customer
        </Link>
      </div>

      {customers.length === 0 ? (
        <div className="empty-state">
          <p>No customers found.</p>
          <Link to="/customers/create" className="btn btn-primary">
            Add First Customer
          </Link>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Contact Number</th>
              <th>Email</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td><strong>{customer.name}</strong></td>
                <td>{customer.contact_number}</td>
                <td>{customer.email || 'N/A'}</td>
                <td>{customer.notes || '-'}</td>
                <td className="actions">
                  <Link to={`/customers/${customer.id}/edit`} className="btn btn-sm btn-secondary">
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDelete(customer.id)}
                    className="btn btn-sm btn-danger"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default CustomerList;
