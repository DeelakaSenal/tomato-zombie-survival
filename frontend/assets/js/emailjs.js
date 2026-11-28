import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID
} from './emailjs-config.js';

export function isEmailJsConfigured() {
  return Boolean(EMAILJS_PUBLIC_KEY && EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID);
}

export async function sendVerificationEmail({ email, name, verificationLink }) {
  if (!isEmailJsConfigured()) {
    throw new Error('Email verification is not configured. Set the EmailJS values in emailjs-config.js.');
  }

  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: email,
        to_name: name,
        verification_link: verificationLink
      }
    })
  });

  if (!response.ok) {
    throw new Error('EmailJS could not send the verification email. Check the EmailJS service and template settings.');
  }
}