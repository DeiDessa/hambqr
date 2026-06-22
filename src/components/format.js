/**
 * Formata um valor numérico para o padrão de moeda de Angola (KZ)
 * @param {number|string} value - O valor a ser formatado
 * @returns {string} Valor formatado (ex: KZ 1.500,00)
 */
export const formatPrice = (value) => {
  const number = typeof value === 'string' ? parseFloat(value) : value;
  return `KZ ${new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number || 0)}`;
};