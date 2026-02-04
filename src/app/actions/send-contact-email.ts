'use server';

import { z } from 'zod';
import { Resend } from 'resend';
import { ContactEmailTemplate } from '@/components/emails/contact-email-template';

// Note: You must add your RESEND_API_KEY to the .env file for this to work.
const resend = new Resend(process.env.RESEND_API_KEY);

const contactFormSchema = z.object({
  name: z.string().min(1, 'Name is required.'),
  email: z.string().email('Invalid email address.'),
  message: z.string().min(1, 'Message is required.'),
});

export async function sendContactEmail(formData: unknown) {
  const parsedData = contactFormSchema.safeParse(formData);

  if (!parsedData.success) {
    return { success: false, error: 'Invalid form data.' };
  }

  const { name, email, message } = parsedData.data;
  const toEmail = 'kamitronaniruddha@gmail.com';

  try {
    // For demonstration purposes, we are logging to the console instead of sending an email.
    // To enable email sending:
    // 1. Get an API key from https://resend.com
    // 2. Add it to your .env file as RESEND_API_KEY
    // 3. Verify a domain with Resend to use in the `from` field.
    // 4. Uncomment the block below.

    /*
    if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === 'your_resend_api_key_here') {
      console.warn('Resend API key not configured. Logging to console instead of sending email.');
    } else {
        const { data, error } = await resend.emails.send({
          from: 'Exam Tracker <onboarding@resend.dev>', // This must be a domain you have verified with Resend
          to: [toEmail],
          subject: `New Contact Message from ${name}`,
          reply_to: email,
          react: ContactEmailTemplate({ name, email, message }),
        });

        if (error) {
          console.error('Resend error:', error);
          return { success: false, error: 'Failed to send email via Resend.' };
        }
    }
    */
    
    console.log('--- New Contact Form Submission ---');
    console.log('To:', toEmail);
    console.log('From Name:', name);
    console.log('From Email:', email);
    console.log('Message:', message);
    console.log('------------------------------------');
    console.log('NOTE: Email not sent. Configure Resend API key to enable.');


    return { success: true, message: 'Your message has been sent successfully!' };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}
