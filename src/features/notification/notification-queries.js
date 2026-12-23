import 'server-only';
import mongooseConnect from '@/lib/mongooseConnect';
import Notification from '@/models/Notification';

export async function getRecentNotifications() {
  await mongooseConnect();
  return Notification.find().sort({ createdAt: -1 }).limit(50).lean();
}
