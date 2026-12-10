import { Request } from 'express';
import fs from 'fs';
import { StatusCodes } from 'http-status-codes';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import AppError from '../../errors/AppError';
import getUploadDirectory from '../../utils/getUploadDirectory';

const fileUploadHandler = () => {
     // Create upload folder
     const baseUploadDir = getUploadDirectory();
     if (!fs.existsSync(baseUploadDir)) {
          fs.mkdirSync(baseUploadDir);
     }

     // Folder create for different file types
     const createDir = (dirPath: string) => {
          if (!fs.existsSync(dirPath)) {
               fs.mkdirSync(dirPath);
          }
     };

     // Create filename
     const storage = multer.diskStorage({
          destination: (req, file: any, cb) => {
               let uploadDir;
               switch (file.fieldname) {
                    case 'image':
                         uploadDir = path.join(baseUploadDir, 'image');
                         break;
                    case 'thumbnail':
                         uploadDir = path.join(baseUploadDir, 'thumbnail');
                         break;
                    case 'banner':
                         uploadDir = path.join(baseUploadDir, 'banner');
                         break;
                    case 'permits':
                         uploadDir = path.join(baseUploadDir, 'permits');
                         break;
                    case 'insurance':
                         uploadDir = path.join(baseUploadDir, 'insurance');
                         break;
                    case 'driverLicense':
                         uploadDir = path.join(baseUploadDir, 'driverLicense');
                         break;
                    case 'logo':
                         uploadDir = path.join(baseUploadDir, 'logo');
                         break;
                    case 'audio':
                         uploadDir = path.join(baseUploadDir, 'audio');
                         break;
                    case 'video':
                         uploadDir = path.join(baseUploadDir, 'video');
                         break;
                    case 'document':
                         uploadDir = path.join(baseUploadDir, 'document');
                         break;
                    default:
                         uploadDir = path.join(baseUploadDir, 'others');
               }
               createDir(uploadDir);
               cb(null, uploadDir);
          },

          filename: (req, file: any, cb) => {
               const fileExt = path.extname(file.originalname).toLowerCase();
               const rawBaseName = path.basename(file.originalname, fileExt);
               const cleanBaseName = rawBaseName.replace(/[^a-zA-Z0-9-_]/g, '-').replace(/-+/g, '-').substring(0, 50).toLowerCase() || 'file';
               cb(null, `${cleanBaseName}-${Date.now()}${fileExt}`);
          },
     });

     // Dangerous executable and script file extensions (strict block)
     const dangerousExtensions = [
          '.exe', '.bat', '.cmd', '.sh', '.bash', '.bin', '.dll', '.com', '.vbs', '.vbe',
          '.js', '.jse', '.wsf', '.wsh', '.msc', '.ps1', '.ps2', '.ps1xml', '.psc1',
          '.php', '.php3', '.php4', '.php5', '.phtml', '.pht',
          '.py', '.pyc', '.pyo', '.pl', '.cgi', '.jar', '.war',
          '.html', '.htm', '.xhtml', '.shtml', '.asp', '.aspx', '.jsp',
          '.scr', '.pif', '.reg', '.inf', '.iso', '.dmg', '.svg'
     ];

     // File filter
     const filterFilter = (req: Request, file: any, cb: FileFilterCallback) => {
          const fileExt = path.extname(file.originalname).toLowerCase();

          // Block all dangerous executable and script files
          if (dangerousExtensions.includes(fileExt)) {
               return cb(new AppError(StatusCodes.BAD_REQUEST, `File type "${fileExt}" is not allowed for security reasons.`));
          }

          if (
               file.fieldname === 'image' ||
               file.fieldname === 'thumbnail' ||
               file.fieldname === 'logo' ||
               file.fieldname === 'banner' ||
               file.fieldname === 'permits' ||
               file.fieldname === 'insurance' ||
               file.fieldname === 'driverLicense'
          ) {
               const allowedImageMimes = [
                    'image/png',
                    'image/jpg',
                    'image/jpeg',
                    'image/webp',
                    'image/gif',
                    'image/heic',
                    'image/heif',
               ];
               const allowedImageExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.heic', '.heif'];

               if (allowedImageMimes.includes(file.mimetype) && allowedImageExts.includes(fileExt)) {
                    cb(null, true);
               } else {
                    cb(new AppError(StatusCodes.BAD_REQUEST, 'Only .jpeg, .jpg, .png, .webp, .gif, .heic image files are supported.'));
               }
          } else if (file.fieldname === 'audio') {
               const allowedAudioMimes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/flac', 'audio/aac'];
               const allowedAudioExts = ['.mp3', '.wav', '.ogg', '.webm', '.flac', '.aac', '.m4a'];

               if (allowedAudioMimes.includes(file.mimetype) && allowedAudioExts.includes(fileExt)) {
                    cb(null, true);
               } else {
                    cb(new AppError(StatusCodes.BAD_REQUEST, 'Only .mp3, .wav, .ogg, .webm, .flac, .aac audio files are supported.'));
               }
          } else if (file.fieldname === 'video') {
               const allowedVideoMimes = [
                    'video/mp4',
                    'video/webm',
                    'video/quicktime',
                    'video/x-msvideo',
                    'video/x-matroska',
                    'video/mpeg',
                    'video/avi',
               ];
               const allowedVideoExts = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.mpeg', '.mpg'];

               if (allowedVideoMimes.includes(file.mimetype) && allowedVideoExts.includes(fileExt)) {
                    cb(null, true);
               } else {
                    cb(new AppError(StatusCodes.BAD_REQUEST, 'Only .mp4, .webm, .mov, .avi, .mkv, .mpeg video files are supported.'));
               }
          } else if (file.fieldname === 'document') {
               const allowedDocMimes = [
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'application/vnd.ms-excel',
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'application/vnd.ms-powerpoint',
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                    'text/plain',
                    'application/rtf',
                    'application/zip',
                    'application/x-7z-compressed',
                    'application/x-rar-compressed',
                    'application/vnd.rar',
               ];
               const allowedDocExts = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf', '.zip', '.7z', '.rar'];

               if (allowedDocMimes.includes(file.mimetype) && allowedDocExts.includes(fileExt)) {
                    cb(null, true);
               } else {
                    cb(new AppError(StatusCodes.BAD_REQUEST, 'Only PDF, Word, Excel, PowerPoint, text, RTF, zip, 7z, and rar files are supported.'));
               }
          } else {
               // Allow PDF files for all other field types
               if (file.mimetype === 'application/pdf' && fileExt === '.pdf') {
                    cb(null, true);
               } else {
                    cb(new AppError(StatusCodes.BAD_REQUEST, 'This file type is not supported.'));
               }
          }
     };

     const upload = multer({
          storage: storage,
          limits: {
               fileSize: 100 * 1024 * 1024, // 100MB file size limit
          },
          fileFilter: filterFilter,
     }).fields([
          { name: 'image', maxCount: 10 },
          { name: 'thumbnail', maxCount: 5 }, // Added this line for thumbnail
          { name: 'logo', maxCount: 5 },
          { name: 'banner', maxCount: 5 },
          { name: 'audio', maxCount: 5 },
          { name: 'video', maxCount: 5 },
          { name: 'document', maxCount: 10 },
          { name: 'driverLicense', maxCount: 1 },
          { name: 'insurance', maxCount: 1 },
          { name: 'permits', maxCount: 1 },
     ]);
     return upload;
};

export default fileUploadHandler;
