// Old reviews had only a boolean. An explicit moderation decision takes precedence.
export const approvedReviewFilter = {
  $or: [{ status: 'Approved' }, { status: null, isApproved: true }],
};

export function isReviewApproved(review) {
  return review.status == null ? review.isApproved === true : review.status === 'Approved';
}
