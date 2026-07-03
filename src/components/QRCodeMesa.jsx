import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';

/**
 * Componente otimizado para gerar QR Code no lado do cliente.
 * Vantagens:
 * 1. Carga zero no servidor.
 * 2. Formato SVG: Escalável para impressão e muito mais leve que PNG.
 * 3. ErrorCorrectionLevel 'M': Ideal para ambientes de restaurante (sujeira/riscos).
 */
function QRCodeMesa({ mesaId }) {
  const [qrCodeSvg, setQrCodeSvg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const generateQR = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // URL corrigida para apontar para /menu?mesa=X
        const menuUrl = `${window.location.origin}/menu?mesa=${mesaId}`;
        
        const svg = await QRCode.toString(menuUrl, {
          type: 'svg',
          width: 200,
          margin: 2,
          errorCorrectionLevel: 'M', // Nível médio é o melhor balanço
          color: {
            dark: '#000000',
            light: '#ffffff'
          }
        });
        setQrCodeSvg(svg);
      } catch (err) {
        console.error('Erro ao gerar QR Code:', err);
        setError('Erro ao gerar QR Code');
      } finally {
        setLoading(false);
      }
    };
    
    if (mesaId) {
      generateQR();
    }
  }, [mesaId]);

  if (loading) {
    return (
      <div className="d-flex flex-column align-items-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Gerando QR Code...</span>
        </div>
        <small className="text-muted mt-2">Gerando QR...</small>
      </div>
    );
  }

  if (error) {
    return (
      <div className="d-flex flex-column align-items-center">
        <div className="alert alert-danger">
          <small>{error}</small>
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column align-items-center">
      {qrCodeSvg && (
        <div 
          dangerouslySetInnerHTML={{ __html: qrCodeSvg }} 
          style={{ width: '220px' }}
          className="mb-3"
        />
      )}
      <span className="badge bg-primary">Mesa {mesaId}</span>
    </div>
  );
}

export default QRCodeMesa;
