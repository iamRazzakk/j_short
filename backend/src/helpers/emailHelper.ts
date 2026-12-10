import { Resend } from 'resend';
import config from '../config';
import { errorLogger, logger } from '../shared/logger';
import { ISendEmail } from '../types/email';

const resend = new Resend(config.email.resend_api_key);

const sendEmail = async (values: ISendEmail) => {
     try {
          const info = await resend.emails.send({
               from: `${config.email.email_header} <${config.email.from}>`,
               to: values.to,
               subject: values.subject,
               html: values.html,
          });

          logger.info('Mail send successfully', info.data?.id);
     } catch (error) {
          errorLogger.error('Email', error);
     }
};
export const emailHelper = {
     sendEmail,
};
