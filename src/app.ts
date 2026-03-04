import express from 'express';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const app = express();

app.use(express.json({ limit: '10mb' }));

// API Routes

// 1. Send Email (called after Firestore submission)
app.post('/api/send-email', async (req, res) => {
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
      console.log('---------------------------------------------------');
      console.log('SMTP_HOST not set. Mocking email send.');
      console.log(`To: ${recipients}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log('---------------------------------------------------');
      return res.json({ success: true, message: 'Mock email sent (SMTP not configured)' });
    }

    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${recipients}`);
    res.json({ success: true, message: 'Email sent successfully' });

  } catch (error: any) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email', details: error.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

export default app;
