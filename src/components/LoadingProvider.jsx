import React, { useState, useEffect } from 'react';

export function LoadingProvider({ children }) {
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Escuta o evento customizado disparado pelo interceptor do Axios
    const handleLoading = (e) => setIsLoading(e.detail);
    
    window.addEventListener('app:loading', handleLoading);
    return () => window.removeEventListener('app:loading', handleLoading);
  }, []);

  return (
    <>
      {isLoading && (
        <div className="global-loader-overlay">
          <div className="loader-content text-center">
            <div className="spinner-border text-light mb-2" role="status" style={{ width: '3rem', height: '3rem' }}>
              <span className="visually-hidden">Carregando...</span>
            </div>
            <h5 className="text-light fw-bold">Processando...</h5>
          </div>
        </div>
      )}
      {children}
    </>
  );
}