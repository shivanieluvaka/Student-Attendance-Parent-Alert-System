import { db } from './mockDatabase';
import { NotificationRecord, SmsMockScenario, Student } from './types';

// Standard international phone validator (E.164 compliant: + followed by 10-15 digits)
export function isValidInternationalPhone(phone: string): boolean {
  if (!phone) return false;
  // Strip whitespace and hyphens for check
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^\+[1-9]\d{9,14}$/.test(cleaned);
}

// English Template (TRAI DLT registered)
export function composeAbsentSmsEnglish(
  studentName: string,
  rollNumber: string,
  date: string,
  collegeName: string,
  officePhone: string
): string {
  return `Dear Parent/Guardian, your child ${studentName}, Roll No. ${rollNumber}, has been marked absent at ${collegeName} on ${date}. Please contact the college office at ${officePhone} if you have any questions.`;
}

// Telugu Template (తల్లిదండ్రులకు తెలుగు అధికారిక సందేశం)
export function composeAbsentSmsTelugu(
  studentName: string,
  rollNumber: string,
  date: string,
  collegeName: string,
  officePhone: string
): string {
  return `గౌరవనీయులైన తల్లిదండ్రులు/సంరక్షకులకు, మీ కుమారుడు/కుమార్తె ${studentName} (రోల్ నెం: ${rollNumber}), ${date} తేదీన ${collegeName} కళాశాలకు రాలేదు (హాజరు కాలేదు). ఏవైనా సందేహాలుంటే కళాశాల కార్యాలయం ${officePhone} నంబరులో సంప్రదించండి.`;
}

// Bilingual Template (Combined English & Telugu in single dispatch)
export function composeAbsentSmsBilingual(
  studentName: string,
  rollNumber: string,
  date: string,
  collegeName: string,
  officePhone: string
): string {
  const en = composeAbsentSmsEnglish(studentName, rollNumber, date, collegeName, officePhone);
  const te = composeAbsentSmsTelugu(studentName, rollNumber, date, collegeName, officePhone);
  return `[MTCET Attendance Alert / హాజరు హెచ్చరిక]\n${en}\n\n[తెలుగు వివరణ]:\n${te}`;
}

// Generate the required template SMS message (Defaults to Bilingual English & Telugu)
export function composeAbsentSmsMessage(
  studentName: string,
  rollNumber: string,
  date: string,
  collegeName: string,
  officePhone: string,
  languageMode: 'bilingual' | 'english' | 'telugu' = 'bilingual'
): string {
  if (languageMode === 'english') {
    return composeAbsentSmsEnglish(studentName, rollNumber, date, collegeName, officePhone);
  }
  if (languageMode === 'telugu') {
    return composeAbsentSmsTelugu(studentName, rollNumber, date, collegeName, officePhone);
  }
  return composeAbsentSmsBilingual(studentName, rollNumber, date, collegeName, officePhone);
}

interface SendSmsParams {
  toPhone: string;
  message: string;
  messageEnglish?: string;
  messageTelugu?: string;
  language?: 'bilingual' | 'english' | 'telugu';
  studentId: string;
  studentName: string;
  rollNumber: string;
  parentName: string;
  date: string;
  department: string;
  classYear: string;
  section: string;
  scenarioOverride?: SmsMockScenario;
}

interface SmsResult {
  success: boolean;
  provider: 'mock' | 'twilio' | 'msg91' | 'fast2sms';
  providerMessageId?: string;
  status: 'sent' | 'delivered' | 'failed' | 'pending';
  errorCode?: string;
  errorMessage?: string;
  isMock: boolean;
  scenario?: SmsMockScenario;
}

export class SmsGatewayService {
  /**
   * Dispatches an SMS either via real provider or the Mock Simulation Engine.
   */
  public async dispatchSingleSms(params: SendSmsParams): Promise<NotificationRecord> {
    const config = db.getSmsSettings();
    const notificationId = `notif_${params.date}_${params.studentId}`;
    const now = new Date().toISOString();

    const enText = params.messageEnglish || composeAbsentSmsEnglish(params.studentName, params.rollNumber, params.date, config.collegeName, config.collegePhone);
    const teText = params.messageTelugu || composeAbsentSmsTelugu(params.studentName, params.rollNumber, params.date, config.collegeName, config.collegePhone);
    const lang = params.language || config.languageMode || 'bilingual';

    // Check if notification already exists
    const existing = db.getNotificationById(notificationId);
    if (existing && (existing.status === 'delivered' || existing.status === 'sent')) {
      // Idempotency: prevent duplicates
      return existing;
    }

    // Phone format validation
    if (!isValidInternationalPhone(params.toPhone)) {
      const record: NotificationRecord = {
        id: notificationId,
        studentId: params.studentId,
        studentName: params.studentName,
        rollNumber: params.rollNumber,
        parentName: params.parentName,
        parentPhone: params.toPhone,
        date: params.date,
        department: params.department,
        classYear: params.classYear,
        section: params.section,
        messageText: params.message,
        messageEnglish: enText,
        messageTelugu: teText,
        language: lang,
        status: 'failed',
        provider: config.mockEnabled ? 'mock' : config.activeProvider,
        isMock: config.mockEnabled,
        mockScenario: params.scenarioOverride || config.mockScenario,
        errorCode: 'ERR_INVALID_PHONE_FORMAT',
        errorMessage: `Phone number ${params.toPhone} does not conform to international E.164 format (e.g. +919876543210).`,
        retryCount: existing ? existing.retryCount + 1 : 1,
        maxRetries: 3,
        lastAttemptAt: now,
        createdAt: existing?.createdAt || now,
      };
      db.saveNotification(record);
      return record;
    }

    // Initial record set to 'pending'
    const pendingRecord: NotificationRecord = {
      id: notificationId,
      studentId: params.studentId,
      studentName: params.studentName,
      rollNumber: params.rollNumber,
      parentName: params.parentName,
      parentPhone: params.toPhone,
      date: params.date,
      department: params.department,
      classYear: params.classYear,
      section: params.section,
      messageText: params.message,
      messageEnglish: enText,
      messageTelugu: teText,
      language: lang,
      status: 'pending',
      provider: config.mockEnabled ? 'mock' : config.activeProvider,
      isMock: config.mockEnabled,
      mockScenario: params.scenarioOverride || config.mockScenario,
      retryCount: existing ? existing.retryCount + 1 : 1,
      maxRetries: 3,
      lastAttemptAt: now,
      createdAt: existing?.createdAt || now,
    };
    db.saveNotification(pendingRecord);

    let result: SmsResult;

    if (config.mockEnabled) {
      result = await this.executeMockSimulation(params, params.scenarioOverride || config.mockScenario, config.simulatedDelayMs);
    } else {
      const realProvider = config.activeProvider === 'mock' ? 'twilio' : config.activeProvider;
      result = await this.executeRealGateway(params, realProvider);
    }

    const updatedRecord: NotificationRecord = {
      ...pendingRecord,
      status: result.status,
      provider: result.provider,
      isMock: result.isMock,
      mockScenario: result.scenario,
      providerMessageId: result.providerMessageId,
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
      lastAttemptAt: new Date().toISOString(),
      deliveredAt: result.status === 'delivered' ? new Date().toISOString() : undefined,
    };

    db.saveNotification(updatedRecord);
    return updatedRecord;
  }

  /**
   * Executes Mock SMS Simulation based on predefined scenarios
   */
  private async executeMockSimulation(params: SendSmsParams, scenario: SmsMockScenario, delayMs: number): Promise<SmsResult> {
    // Artificial latency for carrier network simulation
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(delayMs, 2000)));
    }

    const mockMsgId = `MCK_MSG_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    switch (scenario) {
      case 'perfect':
        // 100% immediate delivery
        return {
          success: true,
          provider: 'mock',
          providerMessageId: mockMsgId,
          status: 'delivered',
          isMock: true,
          scenario,
        };

      case 'network_flake':
        // Simulates 50% carrier route timeout / congestion (useful to test retry UI)
        if (Math.random() > 0.5) {
          return {
            success: false,
            provider: 'mock',
            providerMessageId: mockMsgId,
            status: 'failed',
            errorCode: 'CARRIER_TIMEOUT_504',
            errorMessage: 'Gateway route timeout: Carrier SMSC queue saturated. Temporary retryable failure.',
            isMock: true,
            scenario,
          };
        }
        return {
          success: true,
          provider: 'mock',
          providerMessageId: mockMsgId,
          status: 'delivered',
          isMock: true,
          scenario,
        };

      case 'dnd_blocked':
        // Simulates Indian NCPR/TRAI National Do-Not-Disturb restriction
        return {
          success: false,
          provider: 'mock',
          providerMessageId: mockMsgId,
          status: 'failed',
          errorCode: 'TRAI_DND_BLOCKED_403',
          errorMessage: 'Delivery rejected: Recipient phone number is registered on National DND Registry (TRAI Category 2).',
          isMock: true,
          scenario,
        };

      case 'invalid_numbers':
        // Simulates unallocated/dead number rejection by telecom operator
        return {
          success: false,
          provider: 'mock',
          providerMessageId: mockMsgId,
          status: 'failed',
          errorCode: 'TELCO_UNALLOCATED_NUMBER_400',
          errorMessage: 'Delivery rejected by mobile network operator: MSISDN not allocated or out of service.',
          isMock: true,
          scenario,
        };

      case 'mixed':
      default: {
        // Realistic distribution: 85% delivered, 10% sent (transit), 5% network fluke
        const roll = Math.random();
        if (roll < 0.85) {
          return {
            success: true,
            provider: 'mock',
            providerMessageId: mockMsgId,
            status: 'delivered',
            isMock: true,
            scenario,
          };
        } else if (roll < 0.95) {
          return {
            success: true,
            provider: 'mock',
            providerMessageId: mockMsgId,
            status: 'sent', // Transmitted to telecom tower, awaiting delivery receipt
            isMock: true,
            scenario,
          };
        } else {
          return {
            success: false,
            provider: 'mock',
            providerMessageId: mockMsgId,
            status: 'failed',
            errorCode: 'TELCO_CONGESTION_429',
            errorMessage: 'Carrier gateway temporary throttling. Can be retried by administrator.',
            isMock: true,
            scenario,
          };
        }
      }
    }
  }

  /**
   * Executes Real Gateway dispatch (Twilio or Indian Gateway)
   */
  private async executeRealGateway(params: SendSmsParams, provider: 'twilio' | 'msg91' | 'fast2sms'): Promise<SmsResult> {
    try {
      if (provider === 'twilio') {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        const from = process.env.TWILIO_FROM_NUMBER;

        if (!sid || !token || !from) {
          return {
            success: false,
            provider: 'twilio',
            status: 'failed',
            errorCode: 'MISSING_TWILIO_SECRETS',
            errorMessage: 'Twilio credentials not configured in server environment (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER). Enable Mock Mode or set environment variables.',
            isMock: false,
          };
        }

        const auth = Buffer.from(`${sid}:${token}`).toString('base64');
        const formBody = new URLSearchParams();
        formBody.append('To', params.toPhone);
        formBody.append('From', from);
        formBody.append('Body', params.message);

        const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formBody.toString(),
        });

        const data = await response.json();
        if (!response.ok) {
          return {
            success: false,
            provider: 'twilio',
            status: 'failed',
            errorCode: `TWILIO_${data.code || response.status}`,
            errorMessage: data.message || `Twilio error: HTTP ${response.status}`,
            isMock: false,
          };
        }

        const twilioStatus = data.status; // 'queued', 'sent', 'delivered', 'failed', 'undelivered'
        const mappedStatus =
          twilioStatus === 'delivered' ? 'delivered' : twilioStatus === 'failed' || twilioStatus === 'undelivered' ? 'failed' : 'sent';

        return {
          success: mappedStatus !== 'failed',
          provider: 'twilio',
          providerMessageId: data.sid,
          status: mappedStatus,
          isMock: false,
        };
      }

      if (provider === 'msg91') {
        const authKey = process.env.SMS_API_KEY;
        const senderId = process.env.SMS_SENDER_ID || 'APEXCL';
        const dltTemplateId = process.env.SMS_DLT_TEMPLATE_ID;

        if (!authKey) {
          return {
            success: false,
            provider: 'msg91',
            status: 'failed',
            errorCode: 'MISSING_MSG91_KEY',
            errorMessage: 'MSG91 API Key not configured in server environment (SMS_API_KEY).',
            isMock: false,
          };
        }

        // Clean phone for Indian format if needed
        const cleanedMobile = params.toPhone.replace(/\D/g, '');

        const payload = {
          template_id: dltTemplateId || 'default',
          sender: senderId,
          short_url: '0',
          recipients: [
            {
              mobiles: cleanedMobile,
              name: params.studentName,
              roll: params.rollNumber,
              date: params.date,
            },
          ],
        };

        const response = await fetch('https://control.msg91.com/api/v5/flow/', {
          method: 'POST',
          headers: {
            authkey: authKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();
        if (!response.ok || data.type === 'error') {
          return {
            success: false,
            provider: 'msg91',
            status: 'failed',
            errorCode: 'MSG91_ERROR',
            errorMessage: data.message || `MSG91 gateway error HTTP ${response.status}`,
            isMock: false,
          };
        }

        return {
          success: true,
          provider: 'msg91',
          providerMessageId: data.request_id || `MSG91_${Date.now()}`,
          status: 'sent',
          isMock: false,
        };
      }

      // Fast2SMS integration
      if (provider === 'fast2sms') {
        const apiKey = process.env.SMS_API_KEY;
        if (!apiKey) {
          return {
            success: false,
            provider: 'fast2sms',
            status: 'failed',
            errorCode: 'MISSING_FAST2SMS_KEY',
            errorMessage: 'Fast2SMS API Key not configured in server environment (SMS_API_KEY).',
            isMock: false,
          };
        }

        const cleanedMobile = params.toPhone.replace(/\D/g, '').slice(-10); // 10 digit Indian number
        const payload = {
          route: 'v3',
          sender_id: process.env.SMS_SENDER_ID || 'FTWSMS',
          message: params.message,
          language: 'english',
          flash: 0,
          numbers: cleanedMobile,
        };

        const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: {
            authorization: apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();
        if (!response.ok || !data.return) {
          return {
            success: false,
            provider: 'fast2sms',
            status: 'failed',
            errorCode: 'FAST2SMS_ERROR',
            errorMessage: data.message?.[0] || 'Fast2SMS rejected payload',
            isMock: false,
          };
        }

        return {
          success: true,
          provider: 'fast2sms',
          providerMessageId: data.request_id || `F2S_${Date.now()}`,
          status: 'sent',
          isMock: false,
        };
      }

      return {
        success: false,
        provider: 'mock',
        status: 'failed',
        errorCode: 'UNSUPPORTED_PROVIDER',
        errorMessage: `Provider ${provider} is not supported.`,
        isMock: false,
      };
    } catch (err: any) {
      return {
        success: false,
        provider,
        status: 'failed',
        errorCode: 'NETWORK_EXCEPTION',
        errorMessage: err.message || 'Fatal error contacting SMS gateway.',
        isMock: false,
      };
    }
  }

  /**
   * Batch processes SMS notifications for all absent students after attendance finalization.
   * Runs sequentially or in bounded chunks to prevent rate limit spikes.
   */
  public async processAbsentBatch(
    absentStudents: Student[],
    date: string,
    department: string,
    classYear: string,
    section: string,
    actor: string
  ): Promise<{ total: number; dispatched: number; skippedNoConsent: number; alreadySent: number }> {
    const config = db.getSmsSettings();
    let dispatched = 0;
    let skippedNoConsent = 0;
    let alreadySent = 0;

    for (const student of absentStudents) {
      // Respect consent
      if (!student.parentConsent) {
        skippedNoConsent++;
        db.addAuditLog({
          performedBy: 'System / SMS Engine',
          role: 'Automated Service',
          action: 'SMS_SKIPPED_NO_CONSENT',
          entityType: 'notification',
          entityId: student.id,
          details: `Skipped automated SMS to parent of ${student.fullName} (${student.rollNumber}) due to missing parent consent (DLT regulation).`,
        });
        continue;
      }

      // Check if already dispatched for this date
      const existing = db.getNotificationByStudentAndDate(student.id, date);
      if (existing && (existing.status === 'delivered' || existing.status === 'sent')) {
        alreadySent++;
        continue;
      }

      const langMode = config.languageMode || 'bilingual';
      const messageText = composeAbsentSmsMessage(
        student.fullName,
        student.rollNumber,
        date,
        config.collegeName,
        config.collegePhone,
        langMode
      );
      const enText = composeAbsentSmsEnglish(student.fullName, student.rollNumber, date, config.collegeName, config.collegePhone);
      const teText = composeAbsentSmsTelugu(student.fullName, student.rollNumber, date, config.collegeName, config.collegePhone);

      await this.dispatchSingleSms({
        toPhone: student.parentPhone,
        message: messageText,
        messageEnglish: enText,
        messageTelugu: teText,
        language: langMode,
        studentId: student.id,
        studentName: student.fullName,
        rollNumber: student.rollNumber,
        parentName: student.parentName,
        date,
        department,
        classYear,
        section,
      });

      dispatched++;
    }

    db.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'SMS_BATCH_DISPATCHED',
      entityType: 'notification',
      details: `Batch SMS processing complete for ${department} ${classYear} Sec ${section} on ${date}. Total absent: ${absentStudents.length}, Dispatched: ${dispatched}, Skipped (No Consent): ${skippedNoConsent}, Already Sent: ${alreadySent}. Mode: ${config.mockEnabled ? `MOCK (${config.mockScenario})` : config.activeProvider.toUpperCase()}`,
    });

    return { total: absentStudents.length, dispatched, skippedNoConsent, alreadySent };
  }

  /**
   * Retry single failed notification
   */
  public async retryNotification(notificationId: string, actor: string): Promise<NotificationRecord> {
    const record = db.getNotificationById(notificationId);
    if (!record) {
      throw new Error(`Notification ${notificationId} not found.`);
    }

    const config = db.getSmsSettings();

    // Reset status to pending and re-dispatch
    const updated = await this.dispatchSingleSms({
      toPhone: record.parentPhone,
      message: record.messageText,
      studentId: record.studentId,
      studentName: record.studentName,
      rollNumber: record.rollNumber,
      parentName: record.parentName,
      date: record.date,
      department: record.department,
      classYear: record.classYear,
      section: record.section,
    });

    db.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'SMS_RETRIED',
      entityType: 'notification',
      entityId: notificationId,
      details: `Retried SMS for ${record.studentName} (${record.rollNumber}). New status: ${updated.status}. Mode: ${config.mockEnabled ? `MOCK (${config.mockScenario})` : config.activeProvider}`,
    });

    return updated;
  }

  /**
   * Retry all failed notifications for a date
   */
  public async retryAllFailed(date: string, actor: string): Promise<{ retriedCount: number; successCount: number }> {
    const failedList = db.getNotifications({ status: 'failed', date });
    let retriedCount = 0;
    let successCount = 0;

    for (const item of failedList) {
      retriedCount++;
      const result = await this.retryNotification(item.id, actor);
      if (result.status === 'delivered' || result.status === 'sent') {
        successCount++;
      }
    }

    db.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'SMS_BATCH_RETRY_EXECUTED',
      entityType: 'notification',
      details: `Batch retry performed for ${retriedCount} failed notifications on date ${date}. Recovered successfully: ${successCount}.`,
    });

    return { retriedCount, successCount };
  }
}

export const smsGateway = new SmsGatewayService();
