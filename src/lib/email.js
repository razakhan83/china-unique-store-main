import 'server-only';
import { Resend } from 'resend';

let client;

// Created on first use, so importing a module never fails just because the key is missing.
export function getResendClient() {
  client ||= new Resend(process.env.RESEND_API_KEY);
  return client;
}
