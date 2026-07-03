import React, { useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { useToast } from '../components/ToastProvider';

function QRGenerator() {
  const { addToast } = useToast();
  const mesas = Array.from({ length: 10 }, (_, i) => i + 1);

  const gerarQRCodes = useCallback(() => {
    const origin = window.location.origin;
    mesas.forEach((numero) => {
      const canvas = document.getElementById(`qrcode-${numero}`);
      if (!canvas) {
        console.warn(`Canvas para mesa ${numero} não encontrado`);
        return;
      }
      
      try {
        // Gera URL correta para o menu com parâmetro mesa
        const menuUrl = `${origin}/menu?mesa=${numero}`;
        
        QRCode.toCanvas(
          canvas,
          menuUrl,
          { 
            width: 200,
            margin: 2,
            errorCorrectionLevel: 'M', // Médio é ideal para ambientes de restaurante
            color: {
              dark: '#000000',
              light: '#ffffff'
            }
          },
          (error) => {
            if (error) {
              console.error(`Erro ao gerar QR da mesa ${numero}:`, error);
              addToast(`Falha ao gerar QR da mesa ${numero}.`, 'danger');
            }
          }
        );
      } catch (err) {
        console.error(`Erro inesperado mesa ${numero}:`, err);
        addToast(`Erro ao processar QR da mesa ${numero}.`, 'danger');
      }
    });
  }, [mesas, addToast]);

  useEffect(() => {
    gerarQRCodes();
  }, [gerarQRCodes]);

  const handleCopyLink = async (numero) => {
    const url = `${window.location.origin}/menu?mesa=${numero}`;
    try {
      await navigator.clipboard.writeText(url);
      addToast(`Link da mesa ${numero} copiado!`, 'success');
    } catch (error) {
      console.error(error);
      addToast('Não foi possível copiar o link.', 'danger');
    }
  };

  const handleDownloadQRCode = (numero) => {
    const canvas = document.getElementById(`qrcode-${numero}`);
    if (!canvas) {
      addToast('QR code não encontrado.', 'warning');
      return;
    }
    
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `qr-mesa-${numero}.png`;
      link.click();
      addToast(`QR da mesa ${numero} descarregado!`, 'success');
    } catch (err) {
      console.error('Erro ao descarregar QR:', err);
      addToast('Erro ao descarregar QR.', 'danger');
    }
  };

  const handlePrintQRCodes = () => {
    const printWindow = window.open('', '', 'width=800,height=600');
    let html = `
      <html>
        <head>
          <title>QR Codes - Hamburgaria</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .qr-container { display: grid; grid-template-columns: repeat(2, 1fr); gap: 30px; margin-bottom: 30px; }
            .qr-item { text-align: center; page-break-inside: avoid; }
            .qr-item h3 { margin: 10px 0; font-size: 24px; }
            .qr-item canvas { border: 1px solid #ddd; padding: 10px; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <h1 style="text-align: center;">QR Codes - Mesas</h1>
          <div class="qr-container">
    `;

    mesas.forEach((numero) => {
      const canvas = document.getElementById(`qrcode-${numero}`);
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/png');
        html += `
          <div class="qr-item">
            <h3>Mesa ${numero}</h3>
            <img src="${dataUrl}" style="width: 200px; height: 200px; border: 1px solid #ccc; padding: 10px;" />
            <p style="font-size: 12px; color: #666;">${window.location.origin}/menu?mesa=${numero}</p>
          </div>
        `;
      }
    });

    html += `
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 250);
  };

  return (
    <div className="container-fluid mt-5 pt-4">
      {/* Navbar */}
      <ul className="navbar-nav ms-auto navbar navbar-expand-lg navbar-dark bg-primary shadow-sm fixed-top">
        <li className="nav-item"><a className="nav-link" href="/">Home</a></li>
        <li className="nav-item">
          <a className="nav-link active" href="/qrcodes">QR Codes</a>
        </li>
        <li className="nav-item"><a className="nav-link" href="/admin">Dashboard</a></li>
        <li className="nav-item"><a className="nav-link" href="/admin/produtos">Produtos</a></li>
      </ul>
      <br /><br />

      <div className="container-fluid">
        <div className="row justify-content-center">
          <div className="col-12">
            <header className="text-center my-4">
              <h1>🔲 QR Codes por Mesa</h1>
              <p className="lead">Use os botões para copiar o link ou baixar o QR de cada mesa.</p>
            </header>

            {/* Botões de Ação */}
            <div className="text-center mb-4">
              <button
                type="button"
                className="btn btn-success me-2"
                onClick={handlePrintQRCodes}
              >
                <i className="fa fa-print"></i> Imprimir Tudo
              </button>
              <button
                type="button"
                className="btn btn-info"
                onClick={() => gerarQRCodes()}
              >
                <i className="fa fa-refresh"></i> Regenerar
              </button>
            </div>

            <section className="card">
              <div className="card-header bg-primary text-white">
                <h2 className="card-title mb-0">Gerar QR Codes</h2>
              </div>
              <div className="card-body">
                <div className="row">
                  {mesas.map((numero) => (
                    <div key={numero} className="col-12 col-sm-6 col-md-4 col-lg-3 mb-4">
                      <div className="card h-100 shadow-sm">
                        <div className="card-body text-center">
                          <h5 className="card-title">Mesa {numero}</h5>
                          <canvas id={`qrcode-${numero}`} className="img-fluid mb-3" style={{ maxWidth: '200px' }} />
                          <p className="small text-muted text-break">
                            {`${window.location.origin}/menu?mesa=${numero}`}
                          </p>
                          <div className="d-flex justify-content-center gap-2 flex-wrap">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => handleCopyLink(numero)}
                            >
                              <i className="fa fa-copy"></i> Copiar
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() => handleDownloadQRCode(numero)}
                            >
                              <i className="fa fa-download"></i> Baixar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QRGenerator;
