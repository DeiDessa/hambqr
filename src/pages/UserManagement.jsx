import React, { useState, useEffect } from 'react';
import { getUsers } from '@/services/api';
import { useToast } from '@/components/ToastProvider';

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const data = await getUsers();
        setUsers(data);
      } catch (error) {
        addToast('Erro ao carregar utilizadores.', 'danger');
      } finally {
        setLoading(false);
      }
    };
    loadUsers();
  }, [addToast]);

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1><i className="fas fa-users-cog me-2 text-primary"></i>Gestão de Utilizadores</h1>
      </div>

      <div className="card shadow-sm border-0 rounded-4">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">ID</th>
                  <th>Utilizador</th>
                  <th>Cargo</th>
                  <th className="text-end pe-4">Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="4" className="text-center py-4">A carregar...</td></tr>
                ) : users.map(user => (
                  <tr key={user.id}>
                    <td className="ps-4 text-muted">#{user.id}</td>
                    <td className="fw-bold">{user.username}</td>
                    <td>
                      <span className={`badge ${user.role === 'admin' ? 'bg-danger' : 'bg-info'}`}>
                        {user.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="text-end pe-4">
                      <button className="btn btn-sm btn-outline-secondary me-2" title="Editar" disabled><i className="fas fa-edit"></i></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
export default UserManagement;