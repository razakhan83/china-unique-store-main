import 'server-only';

import mongooseConnect from '@/lib/mongooseConnect';
import Counter from '@/models/Counter';

const FIRST_INVOICE_NUMBER = 485; // Continues the numbering used before this system.

const formatInvoiceNumber = (seq) => `INV-${String(seq).padStart(5, '0')}`;

/**
 * Takes the next invoice number, such as INV-00703. Does not check who is asking, because
 * customer checkouts need one too. Never expose it to the browser directly.
 */
export async function takeNextInvoiceNumber() {
  await mongooseConnect();
  const counter = await Counter.findOneAndUpdate(
    { _id: 'invoice_number' },
    // One atomic step, so two orders at the same moment can never get the same number.
    [{ $set: { seq: { $max: [{ $add: [{ $ifNull: ['$seq', 0] }, 1] }, FIRST_INVOICE_NUMBER] } } }],
    { returnDocument: 'after', upsert: true, updatePipeline: true },
  );
  return formatInvoiceNumber(counter.seq);
}

/** The number the next invoice will probably get. Only for showing: it stays free until an invoice is saved. */
export async function previewNextInvoiceNumber() {
  await mongooseConnect();
  const counter = await Counter.findById('invoice_number').select('seq').lean();
  return formatInvoiceNumber(Math.max((counter?.seq || 0) + 1, FIRST_INVOICE_NUMBER));
}
