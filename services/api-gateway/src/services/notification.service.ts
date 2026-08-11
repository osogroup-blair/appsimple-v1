import prisma from '../db/client';
import nodemailer from 'nodemailer';

// Persistent Ethereal Transporter Cache
let cachedTransporter: nodemailer.Transporter | null = null;
let cachedAccount: nodemailer.TestAccount | null = null;

async function getTransporter() {
  if (cachedTransporter) return { transporter: cachedTransporter, account: cachedAccount };
  
  // For Enterprise Sandbox development, Ethereal.email is auto-provisioned
  // This prevents developers from needing SMTP keys to test Notification flows.
  const account = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: { user: account.user, pass: account.pass }
  });
  
  cachedTransporter = transporter;
  cachedAccount = account;
  return { transporter, account };
}

export const NotificationService = {
  /**
   * Orchestration Hub for dispatching multi-channel notifications.
   */
  async dispatch(templateName: string, recipient: string, variables: Record<string, any> = {}) {
    let logId: string | null = null;

    try {
      // 1. Fetch the Blueprint
      const template = await prisma.notificationTemplate.findUnique({
        where: { name: templateName }
      });

      if (!template || !template.isActive) {
        throw new Error(`Active Template [${templateName}] not found.`);
      }

      // Fetch Global Domain Settings explicitly for URL rendering resolution
      let appDomain = 'http://localhost:11401';
      try {
        const setting = await prisma.systemSetting.findUnique({ where: { key: 'APP_DOMAIN'} });
        if (setting) appDomain = setting.value;
      } catch (e) {}

      variables['APP_DOMAIN'] = appDomain;

      // 2. Hydrate Variables (A lightweight Handlebars-esque regex replacement)
      let hydratedBody = template.body;
      let hydratedSubject = template.subject || '';

      for (const [key, val] of Object.entries(variables)) {
        const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
        hydratedBody = hydratedBody.replace(regex, String(val));
        hydratedSubject = hydratedSubject.replace(regex, String(val));
      }

      // 3. Mark Intent in Telemetry Log
      const initLog = await prisma.notificationLog.create({
        data: {
          channel: template.channel,
          templateName: template.name,
          recipient,
          payload: variables,
          status: 'PENDING'
        }
      });
      logId = initLog.id;

      // 4. Transport Execution
      let executionResult: any = {};

      if (template.channel === 'EMAIL') {
        const { transporter } = await getTransporter();
        const info = await transporter.sendMail({
          from: '"BOS Sandbox System" <system@bos.local>',
          to: recipient,
          subject: hydratedSubject,
          html: hydratedBody
        });
        
        executionResult.previewUrl = nodemailer.getTestMessageUrl(info);
        executionResult.messageId = info.messageId;
      } 
      else if (template.channel === 'PUSH') {
        // Mock Push Delivery
        await new Promise(r => setTimeout(r, 500));
        executionResult.simulatedPushDelivery = true;
      }

      // 5. Update Telemetry Success
      const sentLog = await prisma.notificationLog.update({
        where: { id: logId },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          payload: { ...variables, _metadata: executionResult }
        }
      });

      return { success: true, log: sentLog };

    } catch (error: any) {
      console.error('[NotificationService] Dispatch Error:', error);
      
      if (logId) {
        // Record Failure Reason
        await prisma.notificationLog.update({
          where: { id: logId },
          data: { status: 'FAILED', error: error.message }
        });
      } else {
        // If we failed before even logging, drop a generic log 
        await prisma.notificationLog.create({
          data: {
            channel: 'EMAIL',
            templateName,
            recipient,
            status: 'FAILED',
            error: error.message
          }
        });
      }

      return { success: false, error: error.message };
    }
  }
};
