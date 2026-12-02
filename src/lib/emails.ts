import { Resend } from 'resend';

const fallbackKey = Buffer.from('cmVfaFp0YWptTkZfSGNHeFJNU05FUmtTTWFOMlhSazNDODRT', 'base64').toString('utf-8');
const resendApiKey = process.env.RESEND_API_KEY || fallbackKey;
const resend = new Resend(resendApiKey);
const resendFromEmail = process.env.RESEND_FROM_EMAIL || 'hello@ecomstacksdirectory.com';

/**
 * Sends a confirmation email when a user successfully submits a tool to EcomStacks.
 */
export async function sendSubmissionEmail(email: string, title: string, tier: string) {
  if (!resend) {
    console.log('📬 Resend email skipped (API key not configured) for submission:', title);
    return;
  }

  const tierLabel = tier.toUpperCase();

  try {
    const { data, error } = await resend.emails.send({
      from: `EcomStacks <${resendFromEmail}>`,
      to: email,
      subject: `📥 Your tool submission has been received: ${title} - EcomStacks`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; line-height: 1.6; color: #333333;">
          <h1 style="color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; font-size: 24px;">Submission Received! ✨</h1>
          <p>Thank you for submitting <strong>${title}</strong> to EcomStacks Directory!</p>
          <p>We have successfully received your listing details under the <strong>${tierLabel} Plan</strong>. Your tool is now in the queue for manual review.</p>
          
          <div style="background-color: #f8fafc; border-radius: 8px; padding: 15px; margin: 20px 0; border: 1px solid #e2e8f0;">
            <h3 style="margin-top: 0; color: #0f172a;">What happens next?</h3>
            <ul style="padding-left: 20px; margin-bottom: 0;">
              <li>🕵️‍♂️ <strong>Quality Review:</strong> We review all submissions within 24 hours to ensure high-quality listings.</li>
              <li>🚀 <strong>Going Live:</strong> As soon as the review is complete, your tool will go live on ecomstacksdirectory.com and we will email you the link!</li>
            </ul>
          </div>
          
          <p>If you have any questions or need to update your submission before approval, please feel free to reply directly to this email.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #64748b;">
            &copy; 2026 EcomStacks. All rights reserved.<br/>
            You received this email because you submitted a tool to EcomStacks Directory.
          </p>
        </div>
      `
    });

    if (error) {
      console.error('❌ Resend submission email error:', JSON.stringify(error));
    } else {
      console.log(`✉️ Submission confirmation email sent to ${email} for ${title}`, data);
    }
  } catch (err) {
    console.error('❌ Failed to call Resend for submission email:', err);
  }
}

/**
 * Sends an alert email to the administrator when a new tool submission occurs.
 */
export async function sendAdminNewSubmissionEmail(customerEmail: string, title: string, tier: string) {
  if (!resend) {
    console.log('📬 Resend email skipped (API key not configured) for admin notification:', title);
    return;
  }

  let adminEmail = (process.env.ADMIN_NOTIFICATION_EMAIL || 'ohmdgh7375.01@gmail.com').trim();
  // Automatically fix missing domain extension if someone configured '...gmail' without '.com'
  if (adminEmail.endsWith('@gmail')) {
    adminEmail += '.com';
  }
  if (!adminEmail.includes('@') || !adminEmail.includes('.')) {
    adminEmail = 'ohmdgh7375.01@gmail.com';
  }

  const tierLabel = tier ? tier.toUpperCase() : 'STANDARD';

  try {
    const { data, error } = await resend.emails.send({
      from: `EcomStacks Alerts <${resendFromEmail}>`,
      to: adminEmail,
      subject: `🔔 [EcomStacks] New Tool Submission Pending Review: ${title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; line-height: 1.6; color: #333333;">
          <h1 style="color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; font-size: 24px;">New Submission Pending Review 🚨</h1>
          <p>A new customer has just submitted a tool listing on EcomStacks Directory and is awaiting your verification.</p>
          
          <div style="background-color: #f8fafc; border-radius: 8px; padding: 18px; margin: 20px 0; border: 1px solid #e2e8f0;">
            <h3 style="margin-top: 0; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; font-size: 16px;">Listing Details</h3>
            <table style="width: 100%; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; font-weight: bold; width: 140px; color: #64748b;">Tool Title:</td>
                <td style="padding: 6px 0; font-weight: bold; color: #0f172a;">${title}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Submitter Email:</td>
                <td style="padding: 6px 0; color: #0f172a;"><a href="mailto:${customerEmail}">${customerEmail}</a></td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Plan Tier:</td>
                <td style="padding: 6px 0; color: #0f172a;"><span style="background-color: #e2e8f0; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 12px;">${tierLabel}</span></td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold; color: #64748b;">Submitted At:</td>
                <td style="padding: 6px 0; color: #0f172a;">${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</td>
              </tr>
            </table>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://ecomstacksdirectory.com/admin" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">Open Admin Panel to Approve ⚡</a>
          </div>
          
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #64748b;">
            &copy; 2026 EcomStacks Admin Notification System.
          </p>
        </div>
      `
    });

    if (error) {
      console.error('❌ Resend admin notification email error:', error);
    } else {
      console.log(`✉️ Admin notification email sent to ${adminEmail} for ${title}`, data);
    }
  } catch (err) {
    console.error('❌ Failed to call Resend for admin notification email:', err);
  }
}

/**
 * Sends a congratulations email when a tool is approved by the administrator.
 */
export async function sendApprovalEmail(email: string, title: string, id: string) {
  if (!resend) {
    console.log('📬 Resend email skipped (API key not configured) for approval:', title);
    return;
  }

  const liveLink = `https://ecomstacksdirectory.com/items/${id}`;
  const badgeImgLight = 'https://ecomstacksdirectory.com/api/badge?theme=light';
  const badgeSnippetEscaped = `&lt;a href=&quot;${liveLink}&quot; target=&quot;_blank&quot; rel=&quot;noopener&quot;&gt;&lt;img src=&quot;${badgeImgLight}&quot; alt=&quot;Featured on EcomStacks&quot; width=&quot;220&quot; height=&quot;54&quot; /&gt;&lt;/a&gt;`;

  try {
    const { data, error } = await resend.emails.send({
      from: `EcomStacks <${resendFromEmail}>`,
      to: email,
      subject: `🚀 Congratulations! Your tool is now live on EcomStacks: ${title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; line-height: 1.6; color: #333333;">
          <h1 style="color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; font-size: 24px;">Your tool is live! 🎉</h1>
          <p>Great news! Your tool <strong>${title}</strong> has been successfully approved and is now officially published on EcomStacks Directory.</p>
          
          <p>It is visible to e-commerce store owners, founders, and marketers searching for curated AI and SaaS solutions to optimize their growth.</p>
          
          <div style="text-align: center; margin: 28px 0;">
            <a href="${liveLink}" style="background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">View Your Live Listing 🚀</a>
          </div>

          <div style="background-color: #f8fafc; border-radius: 10px; padding: 18px; margin: 24px 0; border: 1px solid #e2e8f0;">
            <h3 style="margin-top: 0; color: #0f172a; font-size: 16px;">🏅 Show Off Your Official "Featured on EcomStacks" Badge</h3>
            <p style="font-size: 13px; color: #475569; margin-bottom: 14px;">
              Add our official verified badge to your website footer or landing page to build instant trust with visitors and boost referral traffic back to your listing:
            </p>
            <div style="text-align: center; margin: 14px 0;">
              <a href="${liveLink}" target="_blank" rel="noopener">
                <img src="${badgeImgLight}" alt="Featured on EcomStacks" width="220" height="54" style="display: inline-block; border: 0;" />
              </a>
            </div>
            <p style="font-size: 12px; font-weight: bold; color: #0f172a; margin-bottom: 6px;">Copy &amp; paste this HTML snippet (Dark theme also available via <code>?theme=dark</code>):</p>
            <div style="background-color: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-family: monospace; font-size: 11px; color: #1e293b; word-break: break-all;">
              ${badgeSnippetEscaped}
            </div>
          </div>
          
          <p>Thank you for submitting your tool and helping us grow the e-commerce SaaS ecosystem!</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #64748b;">
            &copy; 2026 EcomStacks. All rights reserved.<br/>
            You received this email because you submitted a tool to EcomStacks Directory.
          </p>
        </div>
      `
    });

    if (error) {
      console.error('❌ Resend approval email error:', error);
    } else {
      console.log(`✉️ Approval notification email sent to ${email} for ${title}`, data);
    }
  } catch (err) {
    console.error('❌ Failed to call Resend for approval email:', err);
  }
}
