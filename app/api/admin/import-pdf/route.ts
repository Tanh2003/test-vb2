import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { GoogleGenAI } from '@google/genai';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import {
  PaperCode,
  PAPER_META,
  ExtractedExam,
  ExtractedAnswerKey,
  McqQuestion,
} from '@/types/exam';
import {
  EXAM_RESPONSE_SCHEMA,
  ANSWER_KEY_RESPONSE_SCHEMA,
  EXAM_PROMPT,
  ANSWER_KEY_PROMPT,
  validateExtraction,
  toDomainQuestions,
} from '@/mock/exam';

function getGeminiClients(): GoogleGenAI[] {
  const rawKeys = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
  const keys = rawKeys
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const uniqueKeys = Array.from(new Set(keys));
  return uniqueKeys.map((apiKey) => new GoogleGenAI({ apiKey }));
}

export const maxDuration = 300; // 120s+ timeout for multi-page PDF processing

const REQUEST_DEADLINE_MS = 110_000;

type ThinkingLevelOpt = 'MINIMAL' | 'LOW';

interface ModelSpec {
  model: string;
  thinkingLevel: ThinkingLevelOpt;
  timeoutMs: number;
}

// Danh sách model ưu tiên đã kiểm chứng thực tế trên API key (tránh 400 / 404 / treo vô hạn)
const CANDIDATE_MODELS: ModelSpec[] = [
  { model: 'gemini-3.5-flash-lite', thinkingLevel: 'MINIMAL', timeoutMs: 32_000 },
  { model: 'gemini-3.6-flash',      thinkingLevel: 'MINIMAL', timeoutMs: 35_000 },
  { model: 'gemini-3.5-flash',      thinkingLevel: 'MINIMAL', timeoutMs: 35_000 },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: 'LOW',     timeoutMs: 32_000 },
  { model: 'gemini-4-hydrogen',     thinkingLevel: 'LOW',     timeoutMs: 38_000 },
  { model: 'gemini-3.7-flash',      thinkingLevel: 'LOW',     timeoutMs: 30_000 },
  { model: 'gemini-3.8-flash',      thinkingLevel: 'LOW',     timeoutMs: 28_000 },
];

const WAVE2_MODEL_NAMES = new Set([
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
]);

type GeminiFailureReason = 'OK' | 'OVERLOADED' | 'QUOTA' | 'TIMEOUT' | 'INVALID_PDF' | 'UNKNOWN';

interface GeminiCallResult<T> {
  data: T | null;
  reason: GeminiFailureReason;
}

function parseJsonSafe<T>(rawText: string): T | null {
  const cleaned = rawText
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  if (!cleaned) return null;
  const parsed = JSON.parse(cleaned);
  if (!parsed || (typeof parsed === 'object' && Object.keys(parsed).length === 0)) {
    return null;
  }
  return parsed as T;
}

function classifyError(msg: string): {
  reason: GeminiFailureReason;
  isThinkingError: boolean;
  isTransient: boolean;
} {
  const lower = msg.toLowerCase();
  // Chỉ coi là lỗi tham số suy nghĩ khi thông báo thật sự nhắc tới thinking (tránh nhầm với lỗi schema 400)
  const isThinkingError = lower.includes('thinking level') || lower.includes('thinkingconfig');

  if (lower.includes('abort') || lower.includes('timeout')) {
    return { reason: 'TIMEOUT', isThinkingError: false, isTransient: true };
  }
  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource has been exhausted') ||
    lower.includes('rate limit')
  ) {
    return { reason: 'QUOTA', isThinkingError: false, isTransient: true };
  }
  if (
    lower.includes('503') ||
    lower.includes('502') ||
    lower.includes('504') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('high demand') ||
    lower.includes('deadline expired')
  ) {
    return { reason: 'OVERLOADED', isThinkingError: false, isTransient: true };
  }
  if (
    lower.includes('unable to process input image') ||
    lower.includes('document has no pages') ||
    lower.includes('password') ||
    lower.includes('corrupt') ||
    lower.includes('invalid pdf')
  ) {
    return { reason: 'INVALID_PDF', isThinkingError: false, isTransient: false };
  }
  const isBadRequest = lower.includes('400') || lower.includes('invalid_argument');
  return { reason: 'UNKNOWN', isThinkingError, isTransient: !isThinkingError && !isBadRequest };
}

async function invokeModelOnce<T>(
  client: GoogleGenAI,
  spec: ModelSpec,
  contents: any[],
  schema: object,
  useThinking: boolean,
  timeoutMs: number
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Timeout quá ${Math.round(timeoutMs / 1000)}s khi gọi model ${spec.model}`));
  }, timeoutMs);

  const config: any = {
    responseMimeType: 'application/json',
    responseSchema: schema,
    temperature: 0,
    abortSignal: controller.signal,
  };

  if (useThinking) {
    config.thinkingConfig = {
      thinkingLevel: spec.thinkingLevel,
    };
  }

  try {
    const timeoutRace = new Promise<never>((_, reject) => {
      controller.signal.addEventListener(
        'abort',
        () => reject(new Error(`Timeout quá ${Math.round(timeoutMs / 1000)}s khi gọi model ${spec.model}`)),
        { once: true }
      );
    });

    const generatePromise = client.models.generateContent({
      model: spec.model,
      contents,
      config,
    });

    const response = await Promise.race([generatePromise, timeoutRace]);
    if (response?.text) {
      return parseJsonSafe<T>(response.text);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024;

const SUPPORTED_DOC_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);

function resolveDocumentMimeType(fileName: string, rawType?: string): string | null {
  const lower = (fileName || '').toLowerCase().trim();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.doc')) return 'application/msword';

  const normalizedType = (rawType || '').toLowerCase().split(';')[0].trim();
  if (SUPPORTED_DOC_MIME_TYPES.has(normalizedType)) {
    return normalizedType;
  }
  return null;
}

// Hàm gọi Gemini an toàn với cơ chế nạp inlineData siêu tốc (<15MB) hoặc Gemini File API (>15MB),
// hỗ trợ PDF & Microsoft Word (.docx, .doc), cấu hình thinkingLevel chuẩn xác theo từng model và 2 đợt dự phòng chống quá tải.
async function callGeminiPdf<T>(
  fileInput: Blob | File | Buffer,
  prompt: string,
  schema: object,
  displayName = 'exam_document.pdf',
  mimeType = 'application/pdf'
): Promise<GeminiCallResult<T>> {
  const geminiClients = getGeminiClients();
  if (geminiClients.length === 0) {
    return { data: null, reason: 'UNKNOWN' };
  }
  const pipelineStart = Date.now();
  const primaryClient = geminiClients[0];

  // 1. Chuẩn hóa fileInput thành Buffer
  let buffer: Buffer;
  if (Buffer.isBuffer(fileInput)) {
    buffer = fileInput;
  } else if (fileInput instanceof Blob) {
    const ab = await fileInput.arrayBuffer();
    buffer = Buffer.from(ab);
  } else {
    buffer = Buffer.from(fileInput as any);
  }

  if (buffer.length === 0) {
    return { data: null, reason: 'INVALID_PDF' };
  }

  // Tệp PDF <= 15MB sẽ dùng inlineData (base64) trực tiếp để tránh độ trễ upload & polling
  const isSmallFile = buffer.length <= 15 * 1024 * 1024;
  let fileDataPart: any = null;
  let uploadedFileName: string | null = null;

  const docKindLabel = mimeType === 'application/pdf' ? 'PDF' : 'Word';

  try {
    if (isSmallFile) {
      console.log(
        `[Gemini API] Tệp ${docKindLabel} ${(buffer.length / 1024).toFixed(1)}KB: Nạp inlineData trực tiếp (bỏ qua File API).`
      );
      fileDataPart = {
        inlineData: {
          data: buffer.toString('base64'),
          mimeType,
        },
      };
    } else {
      console.log(
        `[Gemini File API] Tệp ${docKindLabel} lớn (${(buffer.length / 1024 / 1024).toFixed(1)}MB): Tải lên Gemini File API: ${displayName}...`
      );
      const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
      const uploadedFile = await primaryClient.files.upload({
        file: blob,
        config: {
          mimeType,
          displayName,
        },
      });

      if (!uploadedFile.name) {
        throw new Error('Upload tệp lên Gemini File API không trả về tên file.');
      }

      uploadedFileName = uploadedFile.name;
      console.log(`[Gemini File API] Tải tệp thành công: ${uploadedFileName}`);

      // Đợi tệp chuyển sang trạng thái ACTIVE nếu đang PROCESSING
      let fileInfo = await primaryClient.files.get({ name: uploadedFileName });
      let waitAttempts = 0;
      while (fileInfo.state === 'PROCESSING' && waitAttempts < 10) {
        waitAttempts++;
        console.log(`[Gemini File API] File đang được xử lý, đợi 1s...`);
        await new Promise((r) => setTimeout(r, 1000));
        fileInfo = await primaryClient.files.get({ name: uploadedFileName });
      }

      if (fileInfo.state === 'FAILED') {
        return { data: null, reason: 'INVALID_PDF' };
      }

      const fileUri = fileInfo.uri || uploadedFile.uri;
      if (!fileUri) {
        throw new Error('Không nhận được fileUri từ Gemini File API.');
      }

      fileDataPart = {
        fileData: {
          fileUri,
          mimeType,
        },
      };
    }

    const contents = [fileDataPart, { text: prompt }];

    let clientIdx = 0;

    const tryWave = async (
      specs: ModelSpec[],
      waveName: string
    ): Promise<{ data: T | null; reason: GeminiFailureReason; hadTransientFailure: boolean }> => {
      let waveReason: GeminiFailureReason = 'UNKNOWN';
      let waveTransient = false;

      for (const spec of specs) {
        const elapsed = Date.now() - pipelineStart;
        const remaining = REQUEST_DEADLINE_MS - elapsed;
        if (remaining < 8_000) {
          console.warn(`[Gemini API] Sắp chạm ngưỡng 110s (${elapsed}ms), dừng thử thêm model.`);
          if (waveReason === 'UNKNOWN') waveReason = 'TIMEOUT';
          break;
        }

        const effectiveTimeout = Math.min(spec.timeoutMs, remaining - 2_000);
        const client = geminiClients[clientIdx % geminiClients.length];
        clientIdx++;

        try {
          console.log(
            `[Gemini API] [${waveName}] Đang gọi ${spec.model} (thinkingLevel: ${spec.thinkingLevel}, timeout: ${Math.round(effectiveTimeout / 1000)}s)...`
          );
          const t0 = Date.now();
          const parsed = await invokeModelOnce<T>(client, spec, contents, schema, true, effectiveTimeout);
          if (parsed) {
            console.log(
              `[Gemini API] ✅ [${waveName}] Model ${spec.model} thành công trong ${Date.now() - t0}ms!`
            );
            return { data: parsed, reason: 'OK', hadTransientFailure: waveTransient };
          }
          console.warn(`[Gemini API] ⚠️ Model ${spec.model} trả về JSON rỗng.`);
          waveReason = 'INVALID_PDF';
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          const info = classifyError(msg);

          // Nếu lỗi 400 do model không hỗ trợ tham số thinkingLevel, thử gọi lại ngay 1 lần không kèm thinkingConfig
          if (info.isThinkingError) {
            console.warn(
              `[Gemini API] ⚠️ Model ${spec.model} không hỗ trợ thinkingLevel=${spec.thinkingLevel}, thử gọi lại ở chế độ mặc định...`
            );
            const remAfter = REQUEST_DEADLINE_MS - (Date.now() - pipelineStart);
            if (remAfter >= 8_000) {
              try {
                const tFallback = Date.now();
                const retryTimeout = Math.min(spec.timeoutMs, remAfter - 2_000);
                const parsedNoThink = await invokeModelOnce<T>(
                  client,
                  spec,
                  contents,
                  schema,
                  false,
                  retryTimeout
                );
                if (parsedNoThink) {
                  console.log(
                    `[Gemini API] ✅ [${waveName}] Model ${spec.model} (mặc định) thành công trong ${Date.now() - tFallback}ms!`
                  );
                  return { data: parsedNoThink, reason: 'OK', hadTransientFailure: waveTransient };
                }
              } catch (retryErr: unknown) {
                const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
                const retryInfo = classifyError(retryMsg);
                waveReason = retryInfo.reason;
                if (retryInfo.isTransient) waveTransient = true;
                console.warn(
                  `[Gemini API] ⚠️ Model ${spec.model} (mặc định) vẫn lỗi (${retryMsg.substring(0, 110)}).`
                );
              }
            }
            continue;
          }

          waveReason = info.reason;
          if (info.isTransient) waveTransient = true;

          console.warn(
            `[Gemini API] ⚠️ Model ${spec.model} gặp lỗi (${info.reason}: ${msg.substring(0, 110)}). Chuyển model tiếp theo...`
          );

          if (info.reason === 'INVALID_PDF') {
            return { data: null, reason: 'INVALID_PDF', hadTransientFailure: waveTransient };
          }
        }
      }
      return { data: null, reason: waveReason, hadTransientFailure: waveTransient };
    };

    // Đợt 1: Quét qua toàn bộ danh sách model đa cụm
    const wave1Res = await tryWave(CANDIDATE_MODELS, 'Đợt 1');
    if (wave1Res.data) {
      return { data: wave1Res.data, reason: 'OK' };
    }

    if (wave1Res.reason === 'INVALID_PDF') {
      return { data: null, reason: 'INVALID_PDF' };
    }

    let finalReason: GeminiFailureReason = wave1Res.reason;

    // Đợt 2: Nếu gặp quá tải tạm thời và còn quỹ thời gian >= 22s, nghỉ nhẹ 2.5–3.5s rồi thử lại nhóm model nhanh nhất
    const elapsedAfterWave1 = Date.now() - pipelineStart;
    if (wave1Res.hadTransientFailure && REQUEST_DEADLINE_MS - elapsedAfterWave1 >= 22_000) {
      const backoffMs = 2500 + Math.floor(Math.random() * 1000);
      console.log(
        `[Gemini API] Đợt 1 quá tải tạm thời. Nghỉ ${backoffMs}ms rồi kích hoạt Đợt 2 với nhóm model ổn định nhất...`
      );
      await new Promise((r) => setTimeout(r, backoffMs));

      const wave2Specs = CANDIDATE_MODELS.filter((s) => WAVE2_MODEL_NAMES.has(s.model));
      const wave2Res = await tryWave(wave2Specs, 'Đợt 2');
      if (wave2Res.data) {
        return { data: wave2Res.data, reason: 'OK' };
      }
      finalReason = wave2Res.reason;
    }

    return { data: null, reason: finalReason };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Gemini API] Lỗi ngoài luồng trong quá trình xử lý file PDF:', msg);
    return { data: null, reason: classifyError(msg).reason };
  } finally {
    // Dọn dẹp file tạm trên server Google nếu có dùng File API
    if (uploadedFileName) {
      try {
        console.log(`[Gemini File API] Dọn dẹp xóa tệp tạm trên server Google: ${uploadedFileName}...`);
        await primaryClient.files.delete({ name: uploadedFileName });
        console.log(`[Gemini File API] Đã xóa tệp tạm ${uploadedFileName} thành công.`);
      } catch (delErr) {
        console.warn(`[Gemini File API] Cảnh báo dọn dẹp file tạm ${uploadedFileName}:`, delErr);
      }
    }
  }
}

function buildFriendlyErrorResponse(reason: GeminiFailureReason) {
  switch (reason) {
    case 'OVERLOADED':
      return {
        status: 503,
        errorCode: 'OVERLOADED',
        retryable: true,
        error:
          'Hệ thống đọc đề tự động hiện đang có nhiều người sử dụng cùng lúc nên tạm thời quá tải. Tệp PDF của bạn hoàn toàn hợp lệ — vui lòng đợi vài giây rồi bấm Thử lại nhé!',
      };
    case 'QUOTA':
      return {
        status: 429,
        errorCode: 'QUOTA',
        retryable: true,
        error:
          'Hệ thống đang xử lý tối đa công suất trong phút này. Vui lòng đợi khoảng 20–30 giây rồi bấm Thử lại.',
      };
    case 'TIMEOUT':
      return {
        status: 504,
        errorCode: 'TIMEOUT',
        retryable: true,
        error:
          'Tệp đề thi dài hoặc nhiều công thức nên thời gian đọc vượt quá giới hạn. Vui lòng bấm Thử lại để hệ thống xử lý tiếp.',
      };
    case 'INVALID_PDF':
      return {
        status: 400,
        errorCode: 'INVALID_PDF',
        retryable: false,
        error:
          'Không đọc được nội dung từ tệp tài liệu này. Vui lòng kiểm tra xem tệp PDF/Word có bị đặt mật khẩu, bị lỗi hoặc là trang trắng hay không.',
      };
    default:
      return {
        status: 502,
        errorCode: 'UNKNOWN',
        retryable: true,
        error:
          'Hệ thống đọc đề tạm thời gián đoạn kết nối. Vui lòng bấm Thử lại sau ít giây.',
      };
  }
}

export async function POST(req: NextRequest) {
  try {
    if (getGeminiClients().length === 0) {
      return NextResponse.json(
        {
          error: 'Hệ thống chưa được cấu hình khóa kết nối đọc đề. Vui lòng liên hệ quản trị viên.',
          errorCode: 'MISSING_KEY',
          retryable: false,
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const mode = ((formData.get('mode') as string) || 'full').trim();
    const examFile = formData.get('file') as File | null;
    const answerFile = formData.get('answerFile') as File | null;
    const chosenCode = ((formData.get('paperCode') as string)?.toUpperCase() as PaperCode) || 'CA1';
    const customTitle = (formData.get('examTitle') as string) || '';
    const durationMinutes = parseInt((formData.get('durationMinutes') as string) || '150', 10);

    // Chế độ chỉ đọc file PDF/Word Đáp án (dùng để ghép bổ sung ở Bước 3)
    if (mode === 'answer_only') {
      if (!answerFile || answerFile.size === 0) {
        return NextResponse.json(
          {
            error: 'Tệp đáp án bị rỗng hoặc chưa được tải lên. Vui lòng chọn tệp PDF hoặc Word hợp lệ.',
            errorCode: 'INVALID_PDF',
            retryable: false,
          },
          { status: 400 }
        );
      }

      if (answerFile.size > MAX_UPLOAD_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: 'Dung lượng tệp đáp án vượt quá giới hạn tối đa 2MB. Vui lòng nén tệp nhỏ hơn 2MB rồi thử lại.',
            errorCode: 'FILE_TOO_LARGE',
            retryable: false,
          },
          { status: 413 }
        );
      }

      const answerMimeType = resolveDocumentMimeType(answerFile.name, answerFile.type);
      if (!answerMimeType) {
        return NextResponse.json(
          {
            error: 'Định dạng tệp đáp án chưa được hỗ trợ. Vui lòng chọn tệp PDF (.pdf) hoặc Word (.docx, .doc).',
            errorCode: 'INVALID_PDF',
            retryable: false,
          },
          { status: 400 }
        );
      }

      const answerRes = await callGeminiPdf<ExtractedAnswerKey>(
        answerFile,
        `${ANSWER_KEY_PROMPT}\nMã đề tương ứng: ${chosenCode}.`,
        ANSWER_KEY_RESPONSE_SCHEMA,
        answerFile.name || `answer_${chosenCode}.pdf`,
        answerMimeType
      );

      if (!answerRes.data) {
        const errPayload = buildFriendlyErrorResponse(answerRes.reason);
        return NextResponse.json(
          {
            error: errPayload.error,
            errorCode: errPayload.errorCode,
            retryable: errPayload.retryable,
          },
          { status: errPayload.status }
        );
      }

      const normalizedAnswers = (answerRes.data.answers || []).map((a) => {
        const opt = String(a.correctOption || '').trim().toUpperCase().charAt(0);
        return {
          ...a,
          correctOption: (['A', 'B', 'C', 'D'].includes(opt) ? opt : '') as typeof a.correctOption,
        };
      });

      return NextResponse.json({
        success: true,
        paperCode: chosenCode,
        answers: normalizedAnswers,
        essayRubric: answerRes.data.essayRubric || '',
        warnings: answerRes.data.warnings || [],
      });
    }

    if (!examFile || examFile.size === 0) {
      return NextResponse.json(
        {
          error: 'Tệp đề thi bị rỗng hoặc chưa được tải lên. Vui lòng chọn lại tệp PDF hoặc Word hợp lệ.',
          errorCode: 'INVALID_PDF',
          retryable: false,
        },
        { status: 400 }
      );
    }

    if (examFile.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: 'Dung lượng tệp đề thi vượt quá giới hạn tối đa 2MB. Vui lòng nén tệp nhỏ hơn 2MB rồi tải lên lại.',
          errorCode: 'FILE_TOO_LARGE',
          retryable: false,
        },
        { status: 413 }
      );
    }

    const examMimeType = resolveDocumentMimeType(examFile.name, examFile.type);
    if (!examMimeType) {
      return NextResponse.json(
        {
          error: 'Định dạng tệp đề thi chưa được hỗ trợ. Vui lòng chọn tệp PDF (.pdf) hoặc Word (.docx, .doc).',
          errorCode: 'INVALID_PDF',
          retryable: false,
        },
        { status: 400 }
      );
    }

    let answerMimeType: string | null = null;
    if (answerFile && answerFile.size > 0) {
      if (answerFile.size > MAX_UPLOAD_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: 'Dung lượng tệp đáp án vượt quá giới hạn tối đa 2MB. Vui lòng nén tệp nhỏ hơn 2MB rồi tải lên lại.',
            errorCode: 'FILE_TOO_LARGE',
            retryable: false,
          },
          { status: 413 }
        );
      }
      answerMimeType = resolveDocumentMimeType(answerFile.name, answerFile.type);
      if (!answerMimeType) {
        return NextResponse.json(
          {
            error: 'Định dạng tệp đáp án chưa được hỗ trợ. Vui lòng chọn tệp PDF (.pdf) hoặc Word (.docx, .doc).',
            errorCode: 'INVALID_PDF',
            retryable: false,
          },
          { status: 400 }
        );
      }
    }

    // 0. Xác thực tài khoản người dùng từ Session Cookie hoặc FormData
    let sessionUid: string | null = null;
    let sessionEmail: string | null = null;
    try {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get('session')?.value;
      if (sessionCookie) {
        const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
        sessionUid = decoded.uid;
        sessionEmail = decoded.email || null;
      }
    } catch {
      // Bỏ qua nếu chưa đăng nhập qua session cookie
    }

    const formOwnerId = ((formData.get('ownerId') as string) || (formData.get('userId') as string) || '').trim();
    const ownerName = ((formData.get('ownerName') as string) || '').trim();
    const ownerEmail = ((formData.get('ownerEmail') as string) || sessionEmail || '').trim();
    const isPublicParam = formData.get('isPublic') === 'true';
    const finalOwnerId = sessionUid || formOwnerId || 'anonymous';

    // 1. Bóc tách song song Đề thi và Đáp án (PDF hoặc Word, lệch pha 350ms để giảm tổng thời gian chờ)
    const examTask = callGeminiPdf<ExtractedExam>(
      examFile,
      `${EXAM_PROMPT}\nLƯU Ý: Đây là đề thi tuyển sinh Văn bằng 2 CAND mã đề ${chosenCode} (${PAPER_META[chosenCode]?.subject || ''}). Hãy bóc tách chuẩn xác.`,
      EXAM_RESPONSE_SCHEMA,
      examFile.name || `exam_${chosenCode}.pdf`,
      examMimeType
    );

    const answerTask: Promise<GeminiCallResult<ExtractedAnswerKey> | null> =
      answerFile && answerFile.size > 0 && answerMimeType
        ? new Promise((resolve) => setTimeout(resolve, 350)).then(() =>
            callGeminiPdf<ExtractedAnswerKey>(
              answerFile,
              `${ANSWER_KEY_PROMPT}\nMã đề tương ứng: ${chosenCode}.`,
              ANSWER_KEY_RESPONSE_SCHEMA,
              answerFile.name || `answer_${chosenCode}.pdf`,
              answerMimeType
            )
          )
        : Promise.resolve(null);

    const [examRes, answerRes] = await Promise.all([examTask, answerTask]);

    const extractedExam = examRes.data;
    const extractedKey = answerRes?.data || null;

    // 2. Nếu không bóc tách được đề thi, trả về thông báo lỗi thân thiện kèm cờ retryable
    if (!extractedExam) {
      const errPayload = buildFriendlyErrorResponse(examRes.reason);
      return NextResponse.json(
        {
          error: errPayload.error,
          errorCode: errPayload.errorCode,
          retryable: errPayload.retryable,
        },
        { status: errPayload.status }
      );
    }

    // Nếu người dùng có tải file đáp án nhưng file đáp án tạm thời quá tải, vẫn giữ nguyên đề thi đã bóc tách
    if (answerFile && answerFile.size > 0 && !extractedKey) {
      const busy = ['OVERLOADED', 'QUOTA', 'TIMEOUT'].includes(answerRes?.reason || '');
      extractedExam.warnings = [
        ...(extractedExam.warnings || []),
        busy
          ? 'Hệ thống đã đọc xong Đề thi, tuy nhiên tệp Đáp án đang tạm thời quá tải nên chưa trích xuất được tự động. Bạn có thể bấm đọc lại hoặc tự chọn đáp án ở Bảng Đáp Án bên dưới.'
          : 'Hệ thống đã đọc xong Đề thi nhưng chưa đọc được nội dung tệp Đáp án. Bạn có thể tự chọn đáp án ở Bảng Đáp Án bên dưới.',
      ];
    }

    // Chuẩn hóa mã đề: model đôi khi trả "CA1-ĐỀ01" / "Mã CA1 Đề số 03" → chỉ lấy CA1..CA4, không có thì dùng mã người dùng đã chọn
    const codeMatch = String(extractedExam.paperCode || '').toUpperCase().match(/CA\s*([1-4])/);
    const paperCode = (codeMatch ? `CA${codeMatch[1]}` : chosenCode) as PaperCode;
    extractedExam.paperCode = paperCode;

    // Chuẩn hóa đáp án trắc nghiệm của file đáp án: chỉ nhận A/B/C/D, còn lại để rỗng
    if (extractedKey?.answers) {
      for (const a of extractedKey.answers) {
        const opt = String(a.correctOption || '').trim().toUpperCase().charAt(0);
        a.correctOption = (['A', 'B', 'C', 'D'].includes(opt) ? opt : '') as typeof a.correctOption;
      }
    }
    if (customTitle) {
      extractedExam.examTitle = customTitle;
    }
    extractedExam.durationMinutes = durationMinutes;

    // 4. Khớp đáp án từ file đáp án vào danh sách câu hỏi nếu có
    if (extractedKey && extractedKey.answers && extractedKey.answers.length > 0) {
      const ansMap = new Map<number, (typeof extractedKey.answers)[0]>();
      for (const a of extractedKey.answers) {
        ansMap.set(a.number, a);
      }

      for (const q of extractedExam.questions) {
        const keyItem = ansMap.get(q.number);
        if (keyItem) {
          if (q.type === 'mcq' && keyItem.correctOption) {
            q.correctAnswer = keyItem.correctOption;
          } else if (keyItem.rawAnswer) {
            q.correctAnswer = keyItem.rawAnswer;
          }
          if (keyItem.explanation) {
            q.explanation = keyItem.explanation;
          }
        }
      }

      // Lưu riêng hướng dẫn chấm tự luận vào rubric để KHÔNG lộ trong đề thi khi đang làm bài
      if (extractedKey.essayRubric) {
        extractedExam.essay.rubric = extractedKey.essayRubric;
      }
    }

    // Chuẩn hóa danh sách câu hỏi và nhóm ngữ liệu trước khi kiểm duyệt
    extractedExam.groups = Array.isArray(extractedExam.groups) ? extractedExam.groups : [];
    const validGroupIds = new Set(extractedExam.groups.map((g) => g.id));
    extractedExam.questions = (extractedExam.questions || [])
      .slice()
      .sort((a, b) => a.number - b.number)
      .map((q) => {
        let groupId = q.groupId && validGroupIds.has(q.groupId) ? q.groupId : '';
        if (!groupId) {
          const matchedGroup = extractedExam.groups.find(
            (g) => q.number >= g.fromNumber && q.number <= g.toNumber
          );
          if (matchedGroup) groupId = matchedGroup.id;
        }

        let blankCount = q.blankCount || 0;
        if (q.type === 'short_blanks' && blankCount < 1) {
          blankCount = Math.max(1, q.blankPool?.length || 2);
        }

        let options = q.options || [];
        if (q.type === 'mcq') {
          const byKey = new Map(options.map((o) => [String(o.key).toUpperCase(), o.text || '']));
          options = (['A', 'B', 'C', 'D'] as const).map((k) => ({
            key: k,
            text: byKey.get(k) || '',
          }));
        }

        return {
          ...q,
          groupId,
          blankCount,
          options,
        };
      });

    // 5. Kiểm tra tính hợp lệ
    const validationErrors = validateExtraction(extractedExam);

    // 6. Chuyển đổi sang Domain model
    type DomainQuestionWithAnswer = (ReturnType<typeof toDomainQuestions>[number]) & {
      correctAnswer?: string;
      explanation?: string;
    };
    const domainQuestions = toDomainQuestions(extractedExam) as DomainQuestionWithAnswer[];

    // Gắn thêm correctAnswer từ extracted sang domain nếu có
    for (const dq of domainQuestions) {
      const eq = extractedExam.questions.find((q) => q.number === dq.number);
      if (eq?.correctAnswer) {
        dq.correctAnswer = eq.correctAnswer;
      }
      if (eq?.explanation) {
        dq.explanation = eq.explanation;
      }
    }

    // 7. Tạo định dạng tương thích ngược cho các màn hình cũ
    const singleChoices = domainQuestions
      .filter((q): q is McqQuestion & DomainQuestionWithAnswer => q.type === 'mcq' && !q.groupId)
      .map((q) => {
        const optionsObj: Record<string, string> = { A: '', B: '', C: '', D: '' };
        if (Array.isArray(q.options)) {
          for (const opt of q.options) {
            optionsObj[opt.key] = opt.text;
          }
        }
        return {
          id: `C${String(q.number).padStart(2, '0')}`,
          type: 'SINGLE' as const,
          level: 'BIET' as const,
          content: q.stem,
          options: optionsObj,
          correctAnswer: (q.correctAnswer || '') as any,
        };
      });

    const groupQuestions = (extractedExam.groups || []).map((g) => ({
      groupId: g.id,
      context: g.content,
      subQuestions: domainQuestions
        .filter((q): q is McqQuestion & DomainQuestionWithAnswer => q.groupId === g.id && q.type === 'mcq')
        .map((q) => {
          const optionsObj: Record<string, string> = { A: '', B: '', C: '', D: '' };
          if (Array.isArray(q.options)) {
            for (const opt of q.options) {
              optionsObj[opt.key] = opt.text;
            }
          }
          return {
            id: `C${String(q.number).padStart(2, '0')}`,
            level: 'HIEU' as const,
            content: q.stem,
            options: optionsObj,
            correctAnswer: (q.correctAnswer || '') as any,
          };
        }),
    }));

    const shortAnswers = domainQuestions
      .filter((q) => q.type !== 'mcq')
      .map((q) => ({
        id: `C${String(q.number).padStart(2, '0')}`,
        type: 'SHORT' as const,
        level: 'VAN_DUNG' as const,
        content: q.stem,
        correctAnswer: q.correctAnswer || '',
      }));

    // Tạo mã đề thi tạm thời
    const examId = `${paperCode.toLowerCase()}_${Date.now()}`;
    const savedToFirebase = false;

    const examTitle = customTitle || extractedExam.examTitle || `Đề thi ${paperCode} - ${PAPER_META[paperCode]?.subject || ''}`;

    // Lưu ý: KHÔNG lưu vào Firebase ngay khi upload.
    // Người dùng phải duyệt, chỉnh sửa hoặc bổ sung đầy đủ đáp án rồi mới bấm Lưu đề thi!

    return NextResponse.json({
      success: true,
      id: examId,
      ownerId: finalOwnerId,
      userId: finalOwnerId,
      ownerName,
      ownerEmail,
      isPublic: isPublicParam,
      examCode: paperCode,
      paperCode,
      subject: PAPER_META[paperCode]?.subject || '',
      examTitle,
      title: examTitle,
      durationMinutes,
      totalQuestions: extractedExam.questions.length,
      essay: extractedExam.essay,
      groups: extractedExam.groups,
      questions: extractedExam.questions,
      domainQuestions,
      singleChoices,
      groupQuestions,
      shortAnswers,
      validationErrors,
      warnings: extractedExam.warnings || [],
      savedToFirebase,
      hasAnswerFile: Boolean(extractedKey && extractedKey.answers && extractedKey.answers.length > 0),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Có lỗi xảy ra khi xử lý file đề thi.';
    console.error('Lỗi API import-pdf:', msg);
    return NextResponse.json(
      { error: msg },
      { status: 500 }
    );
  }
}
