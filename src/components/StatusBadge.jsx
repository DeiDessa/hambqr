import React from 'react';

const StatusBadge = ({ status, className = '', ...props }) => {
  const getStatusClass = (status) => {
    switch (status) {
      case 'Pronto':
        return 'bg-success';
      case 'Em Preparo':
        return 'bg-warning text-dark';
      case 'Entregue':
        return 'bg-info';
      case 'Cancelado':
        return 'bg-danger';
      case 'Pendente':
      default:
        return 'bg-secondary';
    }
  };

  return (
    <span className={`badge ${getStatusClass(status)} ${className}`} {...props}>
      {status || 'Pendente'}
    </span>
  );
};

export default StatusBadge;