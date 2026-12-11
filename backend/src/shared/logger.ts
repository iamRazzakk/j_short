import path from 'path';
import DailyRotateFile from 'winston-daily-rotate-file';
import { createLogger, format, transports } from 'winston';
import colors from 'colors';

// Plain logs: no text/background colors anywhere in the app
colors.disable();

// Strips any ANSI color codes that still slip through (other libraries, etc.)
const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

const { combine, timestamp, label, printf } = format;

// Define the interface for the log object we expect
interface LogInfo {
     level: string;
     message: string;
     label: string;
     timestamp: string | Date;
}

const myFormat = printf((info) => {
     // Cast 'info' to our expected LogInfo type to fix the TypeScript mismatch
     const { level, message, label, timestamp } = info as unknown as LogInfo;

     const date = new Date(timestamp);
     const hour = date.getHours();
     const minutes = date.getMinutes();
     const seconds = date.getSeconds();

     const cleanMessage = String(message).replace(ANSI_REGEX, '').trimStart();

     return `${date.toDateString()} ${hour}:${minutes}:${seconds} [${label}] ${level}: ${cleanMessage}`;
});

const logger = createLogger({
     level: 'info',
     format: combine(label({ label: 'J Shorts' }), timestamp(), myFormat),
     transports: [
          new transports.Console(),
          new DailyRotateFile({
               filename: path.join(process.cwd(), 'winston', 'success', '%DATE%-success.log'),
               datePattern: 'DD-MM-YYYY-HH',
               maxSize: '20m',
               maxFiles: '1d',
          }),
     ],
});

const errorLogger = createLogger({
     level: 'error',
     format: combine(label({ label: 'J Shorts' }), timestamp(), myFormat),
     transports: [
          new transports.Console(),
          new DailyRotateFile({
               filename: path.join(process.cwd(), 'winston', 'error', '%DATE%-error.log'),
               datePattern: 'DD-MM-YYYY-HH',
               maxSize: '20m',
               maxFiles: '1d',
          }),
     ],
});

export { errorLogger, logger };
