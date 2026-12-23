'use server';

import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/features/user/user-auth';
import { requireApiAdmin } from '@/features/user/user-guards';
import mongooseConnect from '@/lib/mongooseConnect';
import { checkRateLimit } from '@/lib/rateLimit';
import Feedback from '@/models/Feedback';
import Notification from '@/models/Notification';

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5).default(5),
  type: z.enum(['experience', 'suggestion', 'feature-request', 'bug', 'general']).default('experience'),
  message: z.string().trim().min(1).max(5000),
  suggestions: z.string().trim().max(5000).optional(),
  name: z.string().trim().max(100).optional(),
  contact: z.string().trim().max(254).optional(),
});

/** Loaded on demand: the public action above it never needs it. */
async function refreshFeedbackPage() {
  const { revalidatePath } = await import('next/cache');
  revalidatePath('/admin/feedback');
}

/** Public: anyone can send feedback, so it limits itself per visitor. */
export async function submitFeedbackAction(payload) {
  try {
    const requestHeaders = await headers();
    const ip =
      requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      requestHeaders.get('x-real-ip') ||
      'anonymous';
    if (!checkRateLimit(`feedback_${ip}`, { limit: 20, windowMs: 60000 }).allowed) {
      return { success: false, error: 'Too many requests. Please slow down and try again shortly.' };
    }

    const parsed = feedbackSchema.safeParse(payload);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    const { rating, type, message, suggestions, name, contact } = parsed.data;
    const session = await getServerSession(authOptions);
    const senderName = name?.trim() || session?.user?.name || 'Visitor';
    const senderContact = contact?.trim() || session?.user?.email || '';

    await mongooseConnect();

    const newFeedback = await Feedback.create({
      rating,
      type,
      message: message.trim(),
      suggestions: suggestions?.trim() || '',
      name: senderName,
      contact: senderContact,
      status: 'new',
    });

    // Notify Admin of website feedback
    try {
      await Notification.create({
        type: 'general',
        message: `New Website Feedback (${rating}★): ${senderName} submitted feedback / suggestions.`,
        link: '/admin/feedback',
        metadata: {
          feedbackId: newFeedback._id.toString(),
          senderName,
          rating,
          type,
        },
      });
    } catch (notifErr) {
      console.warn('Failed to create feedback notification:', notifErr);
    }

    return { success: true, message: 'Thank you! Your feedback helps us improve our store.' };
  } catch (error) {
    console.error('Feedback submit error:', error);
    return { success: false, error: 'Failed to submit feedback' };
  }
}

export async function updateFeedbackStatusAction(id, status) {
  try {
    const { error } = await requireApiAdmin({ permission: 'viewCustomers' });
    if (error) return await error.json();

    if (!id || typeof id !== 'string') {
      return { success: false, error: 'Feedback ID is required' };
    }
    if (!['new', 'read', 'archived'].includes(status)) {
      return { success: false, error: 'Invalid status' };
    }

    await mongooseConnect();
    const updated = await Feedback.findByIdAndUpdate(id, { status }, { new: true }).lean();
    if (!updated) {
      return { success: false, error: 'Feedback not found' };
    }

    await refreshFeedbackPage();
    return { success: true, message: `Feedback marked as ${status}` };
  } catch (err) {
    console.error('Error updating feedback status:', err);
    return { success: false, error: err.message || 'Failed to update feedback' };
  }
}

export async function deleteFeedbackAction(id) {
  try {
    const { error } = await requireApiAdmin({ permission: 'viewCustomers' });
    if (error) return await error.json();

    if (!id || typeof id !== 'string') {
      return { success: false, error: 'Feedback ID is required' };
    }

    await mongooseConnect();
    const deleted = await Feedback.findByIdAndDelete(id);
    if (!deleted) {
      return { success: false, error: 'Feedback not found' };
    }

    await refreshFeedbackPage();
    return { success: true, message: 'Feedback deleted successfully' };
  } catch (err) {
    console.error('Error deleting feedback:', err);
    return { success: false, error: err.message || 'Failed to delete feedback' };
  }
}
