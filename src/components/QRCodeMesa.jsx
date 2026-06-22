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
  const menuUrl = `${window.location.origin}/?mesa=${mesaId}`;

  useEffect(() => {
    const generateQR = async () => {
      try {
        const svg = await QRCode.toString(menuUrl, {
          type: 'svg',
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
      }
    };
    generateQR();
  }, [menuUrl]);

  return (
    <div className="d-flex flex-column align-items-center">
      <div dangerouslySetInnerHTML={{ __html: qrCodeSvg }} style={{ width: '200px' }} />
      <span className="badge bg-dark mt-2">Mesa {mesaId}</span>
    </div>
  );
}

export default QRCodeMesa;