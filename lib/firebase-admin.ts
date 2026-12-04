import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Firestore } from '@google-cloud/firestore';
import { GoogleAuth, JWT } from 'google-auth-library';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// 0. Chặn cảnh báo deprecation từ các dependency nội bộ của Google Cloud (fromJSON / credentials)
if (typeof process !== 'undefined' && process.emitWarning) {
  const originalEmitWarning = process.emitWarning.bind(process);
  process.emitWarning = ((warning: string | Error, ...args: any[]) => {
    const msg = typeof warning === 'string' ? warning : warning?.message || '';
    if (
      msg.includes('fromJSON') ||
      msg.includes('credentials option is deprecated') ||
      msg.includes('externally-sourced-credentials')
    ) {
      return;
    }
    return originalEmitWarning(warning, ...args);
  }) as any;
}

if (typeof console !== 'undefined' && console.warn) {
  const originalWarn = console.warn.bind(console);
  console.warn = (...args: any[]) => {
    const msg = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a) || '')).join(' ');
    if (
      msg.includes('fromJSON') ||
      msg.includes('credentials option is deprecated') ||
      msg.includes('externally-sourced-credentials')
    ) {
      return;
    }
    originalWarn(...args);
  };
}

function cleanEnvValue(raw?: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/,+\s*$/, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function normalizePrivateKey(raw?: string): string | undefined {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return undefined;
  const unescaped = cleaned.replace(/\\n/g, '\n');
  const pemMatch = unescaped.match(
    /-----BEGIN [A-Z ]+-----[\s\S]+?-----END [A-Z ]+-----/
  );
  if (pemMatch) {
    return `${pemMatch[0].trim()}\n`;
  }
  return unescaped;
}

// 1. Trích xuất thông tin cấu hình Service Account an toàn
function getServiceAccountInfo() {
  const projectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID) || 'exam-vb2';
  const clientEmail =
    cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL) ||
    'firebase-adminsdk-fbsvc@exam-vb2.iam.gserviceaccount.com';
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  // Dự phòng: Đọc trực tiếp từ file google-firebase.json ở thư mục gốc nếu biến môi trường chưa load
  try {
    const serviceAccountPath = path.resolve(process.cwd(), 'google-firebase.json');
    if (fs.existsSync(serviceAccountPath)) {
      const sa = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
      return {
        projectId: sa.project_id || projectId,
        clientEmail: sa.client_email || clientEmail,
        privateKey: normalizePrivateKey(sa.private_key),
      };
    }
  } catch (err) {
    console.warn('[Firebase-Admin] Không thể đọc google-firebase.json:', err);
  }

  return { projectId, clientEmail, privateKey: undefined };
}

const saInfo = getServiceAccountInfo();

const configFingerprint = crypto
  .createHash('sha256')
  .update(`${saInfo.projectId}|${saInfo.clientEmail}|${saInfo.privateKey || 'missing'}`)
  .digest('hex')
  .slice(0, 10);

const namedAppName = `vb2_admin_${configFingerprint}`;

// 2. Khởi tạo Firebase Admin App theo fingerprint (tránh dính cache [DEFAULT] cũ khi HMR / reload .env)
const existingNamedApp = getApps().find((a) => a.name === namedAppName);
const adminApp =
  existingNamedApp ||
  initializeApp(
    {
      credential:
        saInfo.privateKey && saInfo.clientEmail
          ? cert({
              projectId: saInfo.projectId,
              clientEmail: saInfo.clientEmail,
              privateKey: saInfo.privateKey,
            })
          : undefined,
      projectId: saInfo.projectId,
    },
    namedAppName
  );

export const adminAuth = getAuth(adminApp);

// 3. Khởi tạo Firestore theo chuẩn mới của Google Cloud:
// Sử dụng `JWT` constructor và `auth` object constructor thay cho `credentials` và `fromJSON` đã bị deprecate
function initFirestoreClient(): Firestore {
  if (saInfo.privateKey) {
    const authClient = new JWT({
      email: saInfo.clientEmail,
      key: saInfo.privateKey,
      scopes: [
        'https://www.googleapis.com/auth/cloud-platform',
        'https://www.googleapis.com/auth/datastore',
      ],
    });

    const auth = new GoogleAuth({
      authClient,
      projectId: saInfo.projectId,
    });

    return new Firestore({
      projectId: saInfo.projectId,
      auth,
    });
  }

  const auth = new GoogleAuth({
    projectId: saInfo.projectId,
  });

  return new Firestore({
    projectId: saInfo.projectId,
    auth,
  });
}

// Khởi tạo Singleton Firestore Instance an toàn (tự làm mới nếu fingerprint .env thay đổi)
const globalForFirestore = global as unknown as {
  adminDb?: Firestore;
  adminDbFingerprint?: string;
};

export const adminDb =
  globalForFirestore.adminDb && globalForFirestore.adminDbFingerprint === configFingerprint
    ? globalForFirestore.adminDb
    : initFirestoreClient();

if (process.env.NODE_ENV !== 'production') {
  globalForFirestore.adminDb = adminDb;
  globalForFirestore.adminDbFingerprint = configFingerprint;
}

export default adminApp;
