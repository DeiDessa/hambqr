import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useToast();
  const { login } = useAuth();

  const from = location.state?.from?.pathname || '/admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
 
      const result = await login(username, password);

if (result?.user) {
  addToast('Login realizado com sucesso!', 'success');
  navigate(from, { replace: true });
} else {
  addToast('Erro ao fazer login', 'danger');
}
    } catch (error) {
      addToast('Erro de conexão com o servidor', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid">
      <div className="row justify-content-center mt-5">
        <div className="col-12 col-md-4">
          <div className="card shadow border-0" style={{ borderRadius: '15px' }}>
            <div className="card-body p-4">
              {/* <Link to="/" className="btn btn-primary">Voltar ao Início</Link> */}
              <h2 className="text-center mb-4 fw-bold">Acesso Restrito</h2>
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Usuário</label>
                  <input
                    type="text"
                    className="form-control"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label">Senha</label>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary w-100 py-2" disabled={loading}>
                  {loading ? 'Entrando...' : 'Entrar no Painel'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;