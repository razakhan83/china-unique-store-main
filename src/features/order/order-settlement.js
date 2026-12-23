import { ExpectedError } from './order-errors.js';

export function invoiceStatus(total, paid, requested) {
  if (!Number.isFinite(total) || !Number.isFinite(paid) || paid < 0 || paid > total) {
    throw new ExpectedError('Invoice total cannot be below recorded payments.');
  }
  if (paid > 0) {
    if (requested === 'CANCELLED') throw new ExpectedError('Cannot cancel an invoice with payments.');
    return paid === total ? 'PAID' : 'PARTIALLY_PAID';
  }
  if (!['DRAFT', 'SENT', 'CANCELLED', 'OVERDUE'].includes(requested)) {
    throw new ExpectedError('Use Record Payment to settle an invoice.');
  }
  return requested;
}

export function applyPayment(invoice, amount) {
  if (invoice.status === 'CANCELLED' || invoice.status === 'PAID') {
    throw new ExpectedError('Cannot record payment against a closed invoice.');
  }
  const cents = Math.round(Number(amount) * 100);
  const total = Math.round(invoice.totalAmount * 100);
  const paid = Math.round((invoice.paidAmount ?? 0) * 100) + cents;
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents / 100 !== Number(amount)) {
    throw new ExpectedError('Enter a positive payment with at most two decimal places.');
  }
  if (paid > total) throw new ExpectedError('Payment exceeds the outstanding balance.');
  return {
    paidAmount: paid / 100,
    balanceDue: (total - paid) / 100,
    status: invoiceStatus(total, paid),
  };
}
