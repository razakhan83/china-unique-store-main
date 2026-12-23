import 'server-only';

import mongooseConnect from '@/lib/mongooseConnect';
import NewsletterSubscriber from '@/models/NewsletterSubscriber';

const EXPORT_LIMIT = 10000;

/** Newest first. */
export async function getNewsletterSubscribers() {
  await mongooseConnect();
  const [subscribers, total] = await Promise.all([
    NewsletterSubscriber.find({}).select('email createdAt').sort({ createdAt: -1 }).limit(EXPORT_LIMIT).lean(),
    NewsletterSubscriber.countDocuments(),
  ]);

  return {
    subscribers: subscribers.map(({ _id, email, createdAt }) => ({
      _id: String(_id),
      email,
      createdAt: createdAt ? createdAt.toISOString() : '',
    })),
    total,
  };
}
