import 'server-only';

import mongooseConnect from '@/lib/mongooseConnect';
import Counter from '@/models/Counter';

const FIRST_INVOICE_NUMBER = 485; // Continues the numbering used before this system.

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
  return `INV-${String(counter.seq).padStart(5, '0')}`;
}
