import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '@/components/Header'; // Importe o novo Header

function Layout() {
  return (
    <>
      <Header />
      <main className="container-fluid mt-5 pt-4"> {/* Adicionado mt-5 pt-4 para compensar o header fixo */}
        <Outlet /> {/* Renderiza o componente da rota atual */}
      </main>
      {/* Opcional: Adicionar um Footer aqui */}
    </>
  );
}

export default Layout;