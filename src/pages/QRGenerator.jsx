import React, { useEffect } from 'react';
import QRCode from 'qrcode';
import { useToast } from '../components/ToastProvider';

function QRGenerator() {
  const { addToast } = useToast();
  const mesas = Array.from({ length: 10 }, (_, i) => i + 1);

  const gerarQRCodes = () => {
    const origin = window.location.origin;
    mesas.forEach((numero) => {
      const canvas = document.getElementById(`qrcode-${numero}`);
      if (canvas) {
        QRCode.toCanvas(
          canvas,
          `${origin}/menu?mesa=${numero}`,
          { width: 180, margin: 2 },
          (error) => {
            if (error) {
              console.error(error);
              addToast(`Falha ao gerar QR da mesa ${numero}.`, 'danger');
            }
          }
        );
      }
    });
  };

  useEffect(() => {
    gerarQRCodes();
  }, []);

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
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qr-mesa-${numero}.png`;
    link.click();
  };

  return (
    <div className="container-fluid mt-5 pt-4">
      

<ul className="navbar-nav ms-auto navbar navbar-expand-lg navbar-dark bg-primary shadow-sm fixed-top" >
  {/* <div className="navbar-nav ms-auto"> */}
    <li className="nav-item"><a className="nav-link" href="/">Home</a></li>
 <li className="nav-item">
  <a className="nav-link" href="/qrcodes">
    QR Codes
  </a>
</li>
  {/* Links específicos do Painel Administrativo */}
  <li className="nav-item"><a className="nav-link" href="/admin">Dashboard</a></li>
  <li className="nav-item"><a className="nav-link" href="/admin/produtos">Produtos</a></li>
   {/* </div> */}
</ul>
<br /><br />
    <div className="container-fluid">
      <div className="row justify-content-center">
        <div className="col-12">
          <header className="text-center my-4">
            <h1>QR Codes por Mesa</h1>
            <p className="lead">Use os botões para copiar o link ou baixar o QR de cada mesa.</p>
          </header>
          <section className="card">
            <div className="card-header">
              <h2 className="card-title mb-0">Gerar QR Codes</h2>
            </div>
            <div className="card-body">
              <div className="row">
                {mesas.map((numero) => (
                  <div key={numero} className="col-12 col-sm-6 col-md-4 col-lg-3 mb-3">
                    <div className="card h-100">
                      <div className="card-body text-center">
                        <h5 className="card-title">Mesa {numero}</h5>
                        <canvas id={`qrcode-${numero}`} className="img-fluid mb-3" />
                        <p className="small text-muted text-break">
                          {`${window.location.origin}/menu?mesa=${numero}`}
                        </p>
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => handleCopyLink(numero)}
                          >
                            Copiar link
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => handleDownloadQRCode(numero)}
                          >
                            Baixar QR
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