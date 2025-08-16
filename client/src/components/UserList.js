import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { token } = useAuth();

  useEffect(() => {
    const fetchUsers = async () => {
      if (!token) {
        setLoading(false);
        setError("You must be logged in as an admin to view users.");
        return;
      }

      try {
        setLoading(true);
        const response = await fetch('http://localhost:3001/api/users', {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.message || 'Failed to fetch users.');
        }

        const data = await response.json();
        setUsers(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [token]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const response = await fetch(`http://localhost:3001/api/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to update role.');
      }

      // Refetch users to show the change
      const fetchUsersResponse = await fetch('http://localhost:3001/api/users', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const updatedUsers = await fetchUsersResponse.json();
      setUsers(updatedUsers);

    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  if (loading) return <div>Loading users...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white shadow-md rounded-lg p-4">
      <h2 className="text-xl font-semibold mb-3">Manage Users</h2>
      <ul className="divide-y divide-gray-200">
        {users.map((user) => (
          <li key={user.userId} className="py-3 flex justify-between items-center">
            <div>
              <p className="font-medium">{user.name}</p>
              <p className="text-sm text-gray-500">{user.email} - <span className="font-mono text-xs bg-gray-100 p-1 rounded">{user.role}</span></p>
            </div>
            <div>
              <select
                value={user.role}
                onChange={(e) => handleRoleChange(user.userId, e.target.value)}
                className="p-2 border rounded-md"
                disabled={user.userId === useAuth().user.userId} // Prevent admin from changing their own role
              >
                <option value="player">player</option>
                <option value="admin">admin</option>
              </select>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default UserList;
