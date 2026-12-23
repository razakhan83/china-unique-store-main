/**
 * Official FAQs for China Unique Store.
 * Delivery, dispatch and return numbers come from lib/storePolicy.js so they always
 * match the product page, cart, footer and policy pages.
 */
import { DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, DISPATCH_HOURS, RETURN_WINDOW_DAYS } from '@/features/settings/settings-policy';

const DELIVERY_ANSWER = `Confirmed orders are dispatched within ${DISPATCH_HOURS} hours. Major cities (Karachi, Lahore, Islamabad) usually receive parcels in ${DELIVERY_DAYS_MAJOR_CITIES} working days, other cities in ${DELIVERY_DAYS_OTHER_CITIES} working days.`;
const DAMAGED_ANSWER = `Record a short unboxing video or take clear photos and send them to us on WhatsApp within ${RETURN_WINDOW_DAYS} days of delivery. Once we verify the issue, we send a replacement at no extra charge.`;
const ACCURACY_ANSWER = 'We show each product with its real photos and specifications. If what you receive is damaged, incorrect or not as described, contact us within the replacement window and we will make it right.';
const TRACKING_ANSWER = 'Once your parcel is handed to the courier, the tracking number appears under My Orders after you sign in, or through your private order link, and our team can share it with you on WhatsApp.';

export const HOME_FAQS = [
  {
    id: 'h1',
    question: 'How long does delivery take across Pakistan?',
    answer:
      DELIVERY_ANSWER,
  },
  {
    id: 'h2',
    question: 'What if the item arrives broken or defective?',
    answer:
      DAMAGED_ANSWER,
  },
  {
    id: 'h3',
    question: 'Do I need an account to place an order?',
    answer:
      'No. We offer a 1-click guest checkout. Simply add your product to the cart, provide your contact number and shipping address, and confirm your order instantly.',
  },
  {
    id: 'h4',
    question: 'Will I receive the exact same product shown on the website?',
    answer:
      ACCURACY_ANSWER,
  },
  {
    id: 'h5',
    question: 'How can I track my parcel once ordered?',
    answer:
      TRACKING_ANSWER,
  },
];

export const CATEGORIES = [
  { id: 'delivery', label: 'Shipping & Delivery', icon: 'Truck' },
  { id: 'orders', label: 'Orders & Payments', icon: 'Wallet' },
  { id: 'returns', label: 'Returns & Support', icon: 'ShieldCheck' },
];

export const FULL_FAQS = [
  // ── 1. Shipping & Delivery ──
  {
    id: 'f1',
    categoryId: 'delivery',
    question: 'How long does delivery take across Pakistan?',
    answer:
      DELIVERY_ANSWER,
  },
  {
    id: 'f2',
    categoryId: 'delivery',
    question: 'What are your delivery charges across Pakistan?',
    answer:
      'We offer standard flat-rate delivery nationwide. Any ongoing free shipping promotions or promotional discount codes will be applied automatically at checkout.',
  },
  {
    id: 'f3',
    categoryId: 'delivery',
    question: 'Which courier services do you use?',
    answer:
      'We ship through NOC Express, a courier network that delivers across Pakistan. The courier name and tracking number are shown on your order page.',
  },
  {
    id: 'f4',
    categoryId: 'delivery',
    question: 'How do I track my order once it is shipped?',
    answer:
      TRACKING_ANSWER,
  },
  {
    id: 'f5',
    categoryId: 'delivery',
    question: 'What happens if I miss my delivery call?',
    answer:
      'Courier riders attempt delivery up to two times. If you miss the first attempt, the rider will contact you again on the next working day. You can also message our support team to reschedule the delivery time.',
  },

  // ── 2. Orders & Payments ──
  {
    id: 'f6',
    categoryId: 'orders',
    question: 'Do I need an account to place an order?',
    answer:
      'No. We offer a 1-click guest checkout. Simply add your product to the cart, provide your contact number and shipping address, and confirm your order instantly.',
  },
  {
    id: 'f7',
    categoryId: 'orders',
    question: 'Do you confirm orders before dispatch?',
    answer:
      'Yes. To prevent fake bookings and wrong addresses, our support team contacts every customer via WhatsApp or phone call for quick verbal/text confirmation before releasing the shipment.',
  },
  {
    id: 'f8',
    categoryId: 'orders',
    question: 'Can I cancel or edit my order details?',
    answer:
      'You can modify your delivery address, phone number, or cancel your order anytime before dispatch by reaching out to our WhatsApp customer team with your Order ID.',
  },
  {
    id: 'f9',
    categoryId: 'orders',
    question: 'Are there any hidden taxes or advance charges?',
    answer:
      'None. The total amount displayed on your checkout invoice is the exact final price you hand over to the delivery rider.',
  },
  {
    id: 'f10',
    categoryId: 'orders',
    question: 'Will I receive the exact same product shown on the website?',
    answer:
      ACCURACY_ANSWER,
  },

  // ── 3. Returns, Replacements & Support ──
  {
    id: 'f11',
    categoryId: 'returns',
    question: 'What if the item arrives broken or defective?',
    answer:
      DAMAGED_ANSWER,
  },
  {
    id: 'f12',
    categoryId: 'returns',
    question: 'What is your claim window for damaged products?',
    answer:
      `Report any transit defect, crack or missing part within ${RETURN_WINDOW_DAYS} days of delivery, with photo or video proof.`,
  },
  {
    id: 'f13',
    categoryId: 'returns',
    question: 'What qualifies as valid proof for a replacement?',
    answer:
      'A short video showing the parcel unboxing or clear photographs highlighting the flaw alongside the packaging box.',
  },
  {
    id: 'f14',
    categoryId: 'returns',
    question: 'Can I get a cash refund instead of a replacement?',
    answer:
      'Our standard procedure is a direct replacement. If the exact product is out of stock or permanently unavailable, we arrange a refund directly to your bank account or mobile wallet once the request is approved.',
  },
  {
    id: 'f15',
    categoryId: 'returns',
    question: 'How do I contact customer support?',
    answer:
      'Our team is active Monday through Saturday via WhatsApp. You can message our official WhatsApp line directly for instant order tracking and claim inquiries.',
  },
];
