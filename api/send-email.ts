import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  // CORS handling
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      employeeName, 
      employeeEmail, 
      date, 
      fileData, 
      fileName
    } = req.body;

    if (!fileData || !employeeName || !employeeEmail) {
      return res.status(400).json({ error: 'Missing required data' });
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(fileData.split(',')[1], 'base64');

    // Configure transporter
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.ethereal.email',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || 'ethereal_user',
        pass: process.env.SMTP_PASS || 'ethereal_pass',
      },
    });

    const adminRecipient = process.env.REPORT_RECIPIENT_EMAIL || 'admin@example.com';
    const recipients = [adminRecipient, employeeEmail].join(',');

    const mailOptions = {
      from: `"TimeTrack App" <${process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@timetrack.com'}>`,
      to: recipients,
      subject: `Timesheet Submission: ${employeeName} - ${date}`,
      text: `Hello ${employeeName},\n\nPlease find attached your timesheet for ${date}.\n\nBest regards,\nTimeTrack App`,
      attachments: [
        {
          filename: fileName || `timesheet_${employeeName.replace(/\s+/g, '_')}_${date}.xlsx`,
          content: buffer,
        },
      ],
    };

    // Send email
    if (!process.env.SMTP_HOST) {
      console.log('Mock email sent (SMTP not configured)');
      return res.json({ success: true, message: 'Mock email sent (SMTP not configured)' });
    }

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Email sent successfully' });

  } catch (error: any) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email', details: error.message });
  }
}
