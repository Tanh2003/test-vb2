#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Firestore } from '@google-cloud/firestore';
import { GoogleAuth, JWT } from 'google-auth-library';

/**
 * Nạp các biến môi trường từ .env.local (nếu có) mà không ghi đè biến đã đặt sẵn trên shell.
 */
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    value = value.replace(/,+\s*$/, '').trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function cleanEnvValue(raw) {
  if (!raw) return '';
  return String(raw)
    .trim()
    .replace(/,+\s*$/, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function normalizePrivateKey(raw) {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return '';
  const unescaped = cleaned.replace(/\\n/g, '\n');
  const pemMatch = unescaped.match(/-----BEGIN [A-Z ]+-----[\s\S]+?-----END [A-Z ]+-----/);
  return pemMatch ? `${pemMatch[0].trim()}\n` : unescaped;
}

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      result.help = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const stripped = arg.slice(2);
      const eqIdx = stripped.indexOf('=');
      if (eqIdx !== -1) {
        const k = stripped.slice(0, eqIdx).trim();
        const v = stripped.slice(eqIdx + 1);
        result[k] = v;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        result[stripped] = argv[++i];
      } else {
        result[stripped] = 'true';
      }
    }
  }
  return result;
}

function printHelp() {
  console.log(`
====================================================================
  TẠO / CẬP NHẬT TÀI KHOẢN QUẢN TRỊ VIÊN (ADMIN) - THI ONLINE VB2
====================================================================

Cách dùng nhanh (dùng thông tin mặc định):
  npm run seed:admin

Cách dùng tuỳ chỉnh thông tin Admin:
  node scripts/create-admin.mjs --email=admin@gmail.com --password=MatKhauManh123 --name="Quản trị viên"

Các tuỳ chọn hỗ trợ:
  --email      Gmail đăng nhập Admin      (mặc định: admin@onthivb2.io.vn)
  --password   Mật khẩu >= 6 ký tự        (mặc định: Admin@2026)
  --username   Tên đăng nhập              (mặc định: admin)
  --name       Họ và tên hiển thị         (mặc định: Quản trị viên CAND)
  --phone      Số điện thoại (tuỳ chọn)   (mặc định: "")
  -h, --help   Hiển thị hướng dẫn này

Lưu ý:
  - Có thể truyền qua biến môi trường: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME, ADMIN_NAME, ADMIN_PHONE.
  - Nếu Gmail đã tồn tại trên hệ thống, script sẽ tự cập nhật mật khẩu và nâng quyền lên "admin".
`);
}

async function main() {
  loadEnvLocal();
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const email = String(args.email || process.env.ADMIN_EMAIL || 'admin@onthivb2.io.vn').trim();
  const password = String(args.password || process.env.ADMIN_PASSWORD || 'Admin@2026');
  const username = String(args.username || process.env.ADMIN_USERNAME || 'admin').trim();
  const fullName = String(args.name || process.env.ADMIN_NAME || 'Quản trị viên CAND').trim();
  const phone = String(args.phone || process.env.ADMIN_PHONE || '').trim();

  if (!email.includes('@')) {
    console.error('❌ Lỗi: Địa chỉ email không hợp lệ:', email);
    process.exit(1);
  }
  if (password.length < 6) {
    console.error('❌ Lỗi: Mật khẩu phải có tối thiểu 6 ký tự.');
    process.exit(1);
  }

  const projectId = cleanEnvValue(process.env.FIREBASE_PROJECT_ID) || 'exam-vb2';
  const clientEmail =
    cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL) ||
    'firebase-adminsdk-fbsvc@exam-vb2.iam.gserviceaccount.com';
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (!privateKey || !privateKey.includes('BEGIN PRIVATE KEY')) {
    console.error(
      '❌ Lỗi: Không tìm thấy FIREBASE_PRIVATE_KEY hợp lệ trong .env.local hoặc biến môi trường.'
    );
    process.exit(1);
  }

  const app =
    getApps().length === 0
      ? initializeApp({
          credential: cert({ projectId, clientEmail, privateKey }),
          projectId,
        })
      : getApps()[0];

  const adminAuth = getAuth(app);

  const jwtClient = new JWT({
    email: clientEmail,
    key: privateKey,
    scopes: [
      'https://www.googleapis.com/auth/cloud-platform',
      'https://www.googleapis.com/auth/datastore',
    ],
  });
  const googleAuth = new GoogleAuth({ authClient: jwtClient, projectId });
  const adminDb = new Firestore({ projectId, auth: googleAuth });

  console.log(`⏳ Đang tạo / đồng bộ tài khoản Admin (${email}) trên project "${projectId}"...`);

  // 1. Tạo hoặc cập nhật trên Firebase Authentication
  let uid = '';
  let isNewAuthUser = false;
  try {
    const existingUser = await adminAuth.getUserByEmail(email);
    uid = existingUser.uid;
    await adminAuth.updateUser(uid, {
      password,
      displayName: fullName,
      emailVerified: true,
    });
  } catch (err) {
    if (err?.code === 'auth/user-not-found') {
      const created = await adminAuth.createUser({
        email,
        password,
        displayName: fullName,
        emailVerified: true,
      });
      uid = created.uid;
      isNewAuthUser = true;
    } else {
      throw err;
    }
  }

  await adminAuth.setCustomUserClaims(uid, { role: 'admin' });
  console.log(
    `✅ [1/3] Firebase Auth: ${isNewAuthUser ? 'Đã tạo mới' : 'Đã cập nhật & nâng quyền Admin'} (UID: ${uid})`
  );

  // 2. Lưu hồ sơ Admin vào Firestore collection 'users'
  const userRef = adminDb.collection('users').doc(uid);
  const existingSnap = await userRef.get();
  const existingData = existingSnap.exists ? existingSnap.data() : null;
  const now = new Date().toISOString();

  const userData = {
    uid,
    username,
    fullName,
    email,
    password,
    phone,
    role: 'admin',
    sbd: 'ADMIN',
    examCode: existingData?.examCode || 'CA1',
    freeUploadsRemaining: 999,
    createdAt: existingData?.createdAt || now,
    lastLoginAt: now,
  };

  await userRef.set(userData, { merge: true });
  console.log(`✅ [2/3] Firestore: Đã lưu hồ sơ tại users/${uid}`);

  // 3. Đồng bộ sang Firebase Realtime Database (nếu có URL)
  const rtdbUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
  if (rtdbUrl) {
    const cleanUrl = rtdbUrl.replace(/\/+$/, '');
    const res = await fetch(`${cleanUrl}/users/${uid}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      console.warn(`⚠️ [3/3] Realtime Database trả về mã ${res.status}, bỏ qua bước đồng bộ phụ.`);
    } else {
      console.log(`✅ [3/3] Realtime Database: Đã đồng bộ users/${uid}`);
    }
  } else {
    console.log('ℹ️ [3/3] Không có NEXT_PUBLIC_FIREBASE_DATABASE_URL, bỏ qua Realtime Database.');
  }

  console.log('\n🎉 HOÀN TẤT! Bạn có thể đăng nhập Admin với thông tin sau:');
  console.log(`   • Tài khoản / Gmail : ${email} (hoặc "${username}", SBD "ADMIN")`);
  console.log(`   • Mật khẩu          : ${password}`);
  console.log(`   • Trang đăng nhập   : http://localhost:3000/login`);
  console.log(`   • Trang quản trị    : http://localhost:3000/admin\n`);
}

main().catch((err) => {
  console.error('❌ Có lỗi xảy ra khi tạo tài khoản Admin:', err?.message || err);
  process.exit(1);
});
