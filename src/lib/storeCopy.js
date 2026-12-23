export function cleanStoreCopy(value = '') {
  if (typeof value !== 'string') return value;
  return value
    .replace(/Must-Haves Gadgets/gi, 'Must-Have Gadgets')
    .replace(/Rechagable/gi, 'Rechargeable');
}
