import 'server-only';
import mongooseConnect from '@/lib/mongooseConnect';
import Feedback from '@/models/Feedback';

export async function deleteFeedbackEntries(ids) {
  await mongooseConnect();
  await Feedback.deleteMany({ _id: { $in: ids } });
}
