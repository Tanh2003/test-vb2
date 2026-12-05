import { PaperCode } from '@/types/exam';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://onthivb2.io.vn';

export const DEFAULT_ISO_DATE = '2026-11-20T08:00:00.000Z';

export function safeIsoDate(
  raw?: string,
  fallback: string = DEFAULT_ISO_DATE
): string {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString();
}

export interface BlogPost {
  id: string;
  title: string;
  slug?: string;
  summary: string;
  content: string;
  coverImage?: string;
  category:
    | 'TIN_TUYEN_SINH'
    | 'KINH_NGHIEM_THI'
    | 'QUY_CHE_ON_THI'
    | 'THONG_BAO';
  author: string;
  authorRole?: string;
  isPublished: boolean;
  featured?: boolean;
  views?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicExamSummary {
  id: string;
  title: string;
  paperCode: string;
  examCode: string;
  subject?: string;
  totalQuestions: number;
  duration: number;
  durationMinutes?: number;
  ownerId?: string;
  userId?: string;
  ownerName?: string;
  isPublic?: boolean;
  pdfFileUrl?: string;
  pdfFileName?: string;
  answerPdfFileUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  b2UploadedAt?: string;
}

export const INITIAL_BLOGS: BlogPost[] = [
  {
    id: 'thong-bao-tuyen-sinh-vb2-cand-2026',
    title:
      'Thông báo chỉ tiêu & Hướng dẫn tuyển sinh Văn bằng 2 Công an nhân dân năm 2026',
    slug: 'thong-bao-tuyen-sinh-vb2-cand-2026',
    summary:
      'Bộ Công An công bố đề án tuyển sinh đào tạo trình độ đại học đối với người đã có bằng tốt nghiệp đại học trở lên vào các trường CAND năm 2026.',
    content: `## 1. Đối tượng và điều kiện dự tuyển

Công dân Việt Nam đã tốt nghiệp đại học hình thức chính quy, văn bằng do các cơ sở giáo dục đại học trong nước hoặc nước ngoài cấp (được Cục Quản lý chất lượng - Bộ GD&ĐT công nhận).
- **Độ tuổi:** Không quá 30 tuổi tính đến năm dự tuyển.
- **Tiêu chuẩn chính trị:** Đảm bảo tiêu chuẩn chính trị theo quy định hiện hành của Bộ Công an.
- **Tiêu chuẩn sức khỏe:** Chiều cao từ 1m64 đến 1m95 đối với nam, từ 1m58 đến 1m80 đối với nữ. Thị lực không kính mỗi mắt đạt 9-10/10, tổng thị lực 2 mắt đạt từ 18-20/10.

## 2. Phương thức và cấu trúc bài thi tuyển sinh

Thí sinh thực hiện 01 bài thi tổng hợp kéo dài **150 phút**, thang điểm **100 điểm**:
- **Phần I: Tự luận Nghị luận xã hội (30 điểm)**: Thời lượng viết yêu cầu tối thiểu 500 từ, đánh giá năng lực lập luận, tư duy chính trị - xã hội và kiến thức thực tiễn.
- **Phần II: Phần Chuyên ngành (70 điểm)**: Thí sinh lựa chọn 01 trong 04 mã ca thi phù hợp với văn bằng tốt nghiệp:
  - **Mã CA1:** Toán cao cấp (Dành cho khối Tự nhiên, Công nghệ thông tin, Kỹ thuật).
  - **Mã CA2:** Kinh tế vĩ mô (Dành cho khối Kinh tế, Quản trị, Tài chính).
  - **Mã CA3:** Triết học Mác - Lênin (Dành cho khối Xã hội và Nhân văn).
  - **Mã CA4:** Lý luận Nhà nước và Pháp luật (Dành cho khối Luật học và Quản lý nhà nước).

## 3. Lời khuyên ôn tập từ Ban Quản Trị

Thí sinh nên luyện tập bấm giờ 150 phút thực tế trên hệ thống **onthivb2.io.vn** để rèn luyện thói quen phân bổ thời gian: dành 45-50 phút cho bài viết tự luận và 90-100 phút cho các câu hỏi chuyên ngành.`,
    coverImage: '/blog-tuyen-sinh.png',
    category: 'TIN_TUYEN_SINH',
    author: 'Ban Quản Trị Tuyển Sinh CAND',
    authorRole: 'Admin',
    isPublished: true,
    featured: true,
    views: 1240,
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'bi-quyet-dat-diem-cao-tu-luan-xa-hoi',
    title:
      'Bí quyết viết bài Tự luận Nghị luận Xã hội (30 điểm) đạt điểm tối đa',
    slug: 'bi-quyet-dat-diem-cao-tu-luan-xa-hoi',
    summary:
      'Phân tích cấu trúc 3 phần mở bài - thân bài - kết bài, phương pháp lấy dẫn chứng gắn liền với thực tiễn lý luận và nhiệm vụ bảo vệ an ninh trật tự.',
    content: `## Cấu trúc bài viết chuẩn Nghị luận Xã hội (Thang 30 điểm)

Bài thi tự luận chiếm đến **30% tổng số điểm** của toàn bài thi. Để đạt điểm từ 24 - 28/30 điểm, bài viết cần đáp ứng các tiêu chí sau:

### 1. Đảm bảo dung lượng tối thiểu 500 từ
Hệ thống phòng thi trực tuyến của onthivb2.io.vn có bộ đếm từ tự động. Bài viết dưới 500 từ sẽ bị trừ điểm theo thang barem chuẩn. Thí sinh nên viết từ 550 - 750 từ để đảm bảo phân tích đủ sâu.

### 2. Bố cục 3 phần rõ ràng:
- **Mở bài (khoảng 60 - 80 từ):** Dẫn dắt vấn đề nghị luận, trích dẫn tư tưởng hoặc nhận định của đề bài và khẳng định tính cấp thiết đối với đời sống xã hội.
- **Thân bài (khoảng 400 - 550 từ):**
  - *Giải thích:* Làm rõ các khái niệm, từ khóa trọng tâm của đề bài.
  - *Bình luận & Phân tích:* Nêu nguyên nhân, thực trạng và ý nghĩa của vấn đề. Đưa ra ít nhất 2 dẫn chứng thực tế thuyết phục (ví dụ: tinh thần phụng sự của lực lượng vũ trang nhân dân, công cuộc chuyển đổi số quốc gia, giữ gìn an ninh mạng...).
  - *Phản đề & Mở rộng:* Phê phán các hiện tượng tiêu cực, lệch lạc, thiếu trách nhiệm đối với cộng đồng.
- **Kết bài (khoảng 60 - 80 từ):** Khái quát lại bài học nhận thức và liên hệ hành động cụ thể của bản thân khi đứng trước nguyện vọng cống hiến cho Tổ quốc và lực lượng Công an nhân dân.`,
    coverImage: '/blog-tu-luan.png',
    category: 'KINH_NGHIEM_THI',
    author: 'Tổ Chuyên Môn Lý Luận Chính Trị',
    authorRole: 'Admin',
    isPublished: true,
    featured: true,
    views: 980,
    createdAt: '2026-11-22T09:30:00.000Z',
    updatedAt: '2026-11-22T09:30:00.000Z',
  },
  {
    id: 'huong-dan-on-thi-toan-cao-cap-ca1',
    title:
      'Chiến thuật ôn tập môn Toán cao cấp (Mã CA1) cho dân Kỹ thuật & CNTT',
    slug: 'huong-dan-on-thi-toan-cao-cap-ca1',
    summary:
      'Tổng hợp các dạng bài Đại số tuyến tính, Giải tích 1 & Giải tích 2 thường xuất hiện trong đề thi tuyển sinh Văn bằng 2.',
    content: `## Trọng tâm kiến thức đề thi CA1 (70 điểm)

Mã đề CA1 gồm **45 câu trắc nghiệm khách quan** và **5 câu trả lời ngắn số học**. Các chuyên đề trọng tâm bao gồm:

1. **Đại số tuyến tính:**
   - Ma trận và định thức (tính định thức cấp n, tìm ma trận nghịch đảo).
   - Hệ phương trình tuyến tính (định lý Kronecker-Capelli, phương pháp Gauss).
   - Không gian vectơ, cơ sở và số chiều, tìm trị riêng và vectơ riêng.

2. **Giải tích:**
   - Đạo hàm và vi phân hàm một biến và nhiều biến.
   - Ứng dụng cực trị tự do và cực trị có điều kiện của hàm nhiều biến.
   - Tích phân suy rộng loại 1 và loại 2.
   - Phương trình vi phân cấp 1 và cấp 2 hệ số hằng.

Hệ thống đã hỗ trợ hiển thị công thức toán học định dạng LaTeX sắc nét trên cả máy tính và điện thoại để thí sinh ôn tập thuận tiện nhất.`,
    coverImage: '/blog-ca1.png',
    category: 'QUY_CHE_ON_THI',
    author: 'Ban Giảng Viên Khối Tự Nhiên',
    authorRole: 'Admin',
    isPublished: true,
    featured: false,
    views: 750,
    createdAt: '2026-11-23T14:15:00.000Z',
    updatedAt: '2026-11-23T14:15:00.000Z',
  },
];

export interface CaSeoInfo {
  slug: 'ca1' | 'ca2' | 'ca3' | 'ca4';
  code: PaperCode;
  subject: string;
  groupLabel: string;
  coverImage: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  targetMajors: string;
  structureSummary: string;
  topics: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const CA_SEO_DATA: Record<PaperCode, CaSeoInfo> = {
  CA1: {
    slug: 'ca1',
    code: 'CA1',
    subject: 'Toán cao cấp',
    groupLabel: 'Khối Tự nhiên – Kỹ thuật',
    coverImage: '/blog-ca1.png',
    seoTitle: 'Đề thi thử CA1 Toán cao cấp Văn bằng 2 CAND (Có đáp án)',
    seoDescription:
      'Luyện thi trực tuyến mã đề CA1 môn Toán cao cấp tuyển sinh Văn bằng 2 Công an nhân dân: 150 phút, tự luận 30đ + 45 trắc nghiệm & 5 câu số học.',
    keywords: [
      'đề thi ca1 văn bằng 2 công an',
      'toán cao cấp văn bằng 2 cand',
      'thi thử ca1 trực tuyến',
      'ôn thi vb2 công an mã ca1',
    ],
    targetMajors:
      'Thí sinh tốt nghiệp đại học ngành Công nghệ thông tin, Toán học, An toàn thông tin, Kỹ thuật điện tử, Viễn thông, Cơ điện tử và khối ngành Khoa học Tự nhiên.',
    structureSummary:
      'Tổng thời gian 150 phút (100 điểm): Phần I Tự luận Nghị luận xã hội (30 điểm, tối thiểu 500 từ) + Phần II Toán cao cấp (70 điểm gồm 45 câu trắc nghiệm nhiều lựa chọn và 5 câu trả lời ngắn số học).',
    topics: [
      'Ma trận, định thức cấp n, hạng ma trận và ma trận nghịch đảo',
      'Hệ phương trình tuyến tính tổng quát (Gauss, định lý Kronecker-Capelli)',
      'Không gian véc-tơ, ánh xạ tuyến tính, trị riêng và véc-tơ riêng',
      'Giới hạn, đạo hàm, vi phân và cực trị hàm một biến – nhiều biến',
      'Tích phân xác định, tích phân suy rộng và phương trình vi phân cấp 1, cấp 2',
    ],
    faqs: [
      {
        question: 'Mã đề CA1 Văn bằng 2 CAND gồm những phần nào?',
        answer:
          'Bài thi mã CA1 gồm Tự luận Nghị luận Xã hội (30 điểm) và Toán cao cấp (70 điểm với 45 câu trắc nghiệm + 5 câu trả lời ngắn số học), làm trong 150 phút.',
      },
      {
        question: 'Hệ thống chấm câu trả lời ngắn Toán CA1 như thế nào?',
        answer:
          'Hệ thống hỗ trợ nhận diện cả số thập phân (dấu chấm hoặc dấu phẩy tiếng Việt), phân số dạng a/b và biểu thức tương đương để chấm điểm tự động chính xác.',
      },
      {
        question: 'Tôi có thể tự tải file đề Toán PDF/Word lên làm thử không?',
        answer:
          'Có. Bạn có thể upload đề PDF hoặc Word dưới 2MB để AI bóc tách công thức Toán, hoặc dùng công cụ Soạn đề thủ công tích hợp bộ gõ công thức trực quan.',
      },
    ],
  },
  CA2: {
    slug: 'ca2',
    code: 'CA2',
    subject: 'Kinh tế vĩ mô',
    groupLabel: 'Khối Kinh tế – Quản lý',
    coverImage: '/blog-ca2.png',
    seoTitle: 'Đề thi thử CA2 Kinh tế vĩ mô Văn bằng 2 CAND (Chuẩn 2026)',
    seoDescription:
      'Ngân hàng đề thi thử mã CA2 môn Kinh tế vĩ mô Văn bằng 2 Công an nhân dân: 150 phút, tự luận 30đ + 45 trắc nghiệm & 5 câu tính toán chỉ số kinh tế.',
    keywords: [
      'đề thi ca2 văn bằng 2 công an',
      'kinh tế vĩ mô văn bằng 2 cand',
      'thi thử ca2 trực tuyến',
      'ôn thi vb2 công an mã ca2',
    ],
    targetMajors:
      'Thí sinh tốt nghiệp đại học ngành Kinh tế, Quản trị kinh doanh, Tài chính – Ngân hàng, Kế toán, Kiểm toán, Thương mại quốc tế và Logistics.',
    structureSummary:
      'Tổng thời gian 150 phút (100 điểm): Phần I Tự luận Nghị luận xã hội (30 điểm) + Phần II Kinh tế vĩ mô (70 điểm gồm 45 câu trắc nghiệm khách quan và 5 câu tính toán/trả lời ngắn).',
    topics: [
      'Đo lường sản lượng quốc gia (GDP danh nghĩa, GDP thực, GNP, chỉ số giá CPI)',
      'Tổng cầu, số nhân chi tiêu, cán cân ngân sách và chính sách tài khóa',
      'Tiền tệ, ngân hàng trung ương, số nhân tiền và chính sách tiền tệ',
      'Mô hình IS–LM, mô hình AD–AS và cân bằng kinh tế vĩ mô ngắn – dài hạn',
      'Lạm phát, thất nghiệp, đường cong Phillips và tỷ giá hối đoái',
    ],
    faqs: [
      {
        question: 'Cấu trúc đề thi CA2 Kinh tế vĩ mô gồm bao nhiêu câu?',
        answer:
          'Phần II mã đề CA2 có 50 câu hỏi (45 câu trắc nghiệm và 5 câu tính toán chỉ số ngắn), kết hợp cùng 1 bài Tự luận Nghị luận Xã hội ở Phần I trong 150 phút.',
      },
      {
        question: 'Những ai đăng ký dự thi mã ca CA2?',
        answer:
          'Thí sinh có bằng tốt nghiệp đại học thuộc nhóm ngành Kinh tế, Tài chính, Kế toán, Quản trị kinh doanh và các ngành kinh tế ứng dụng.',
      },
      {
        question: 'Đề thi thử CA2 trên web có lời giải chi tiết không?',
        answer:
          'Sau khi nộp bài, hệ thống chấm điểm thang 100 ngay lập tức và hiển thị đáp án đúng kèm hướng dẫn tính toán chi tiết cho từng câu.',
      },
    ],
  },
  CA3: {
    slug: 'ca3',
    code: 'CA3',
    subject: 'Triết học Mác - Lênin',
    groupLabel: 'Khối Xã hội – Nhân văn',
    coverImage: '/blog-ca3.png',
    seoTitle: 'Đề thi thử CA3 Triết học Mác - Lênin Văn bằng 2 CAND',
    seoDescription:
      'Luyện đề thi thử mã CA3 môn Triết học Mác - Lênin tuyển sinh Văn bằng 2 Công an nhân dân: 150 phút, tự luận 30đ + 54 trắc nghiệm & 6 câu điền khuyết.',
    keywords: [
      'đề thi ca3 văn bằng 2 công an',
      'triết học mác lênin văn bằng 2 cand',
      'thi thử ca3 trực tuyến',
      'ôn thi vb2 công an mã ca3',
    ],
    targetMajors:
      'Thí sinh tốt nghiệp đại học ngành Triết học, Xã hội học, Báo chí, Văn học, Lịch sử, Ngoại ngữ, Sư phạm và các ngành Khoa học Xã hội – Nhân văn.',
    structureSummary:
      'Tổng thời gian 150 phút (100 điểm): Phần I Tự luận Nghị luận xã hội (30 điểm) + Phần II Triết học Mác - Lênin (70 điểm gồm 54 câu trắc nghiệm và 6 câu điền khuyết thuật ngữ triết học).',
    topics: [
      'Vấn đề cơ bản của triết học, sự ra đời và phát triển của triết học Mác - Lênin',
      'Chủ nghĩa duy vật biện chứng: vật chất, ý thức, hai nguyên lý, các cặp phạm trù và 3 quy luật cơ bản',
      'Lý luận nhận thức duy vật biện chứng và vai trò của thực tiễn',
      'Chủ nghĩa duy vật lịch sử: hình thái kinh tế – xã hội, giai cấp, dân tộc, nhà nước và cách mạng xã hội',
      'Triết học về con người, ý thức xã hội và tồn tại xã hội',
    ],
    faqs: [
      {
        question: 'Mã đề CA3 có tổng cộng bao nhiêu câu hỏi phần chuyên ngành?',
        answer:
          'Phần II mã CA3 gồm 60 câu hỏi: 54 câu trắc nghiệm 4 lựa chọn và 6 câu điền khuyết khái niệm/thuật ngữ Triết học Mác - Lênin.',
      },
      {
        question: 'Làm sao ghi nhớ tốt 6 câu điền khuyết thuật ngữ ở mã CA3?',
        answer:
          'Bạn nên luyện trực tiếp các đề chuẩn CA3 trong Ngân hàng đề và ôn lại câu làm sai qua phần thống kê kết quả chi tiết.',
      },
      {
        question: 'Phần Tự luận Nghị luận Xã hội 30 điểm có tính chung giờ 150 phút không?',
        answer:
          'Có. Tổng thời gian cho cả Phần I (Tự luận) và Phần II (60 câu Triết học) là 150 phút liên tục, đồng hồ phòng thi ảo đếm ngược giống thi thật.',
      },
    ],
  },
  CA4: {
    slug: 'ca4',
    code: 'CA4',
    subject: 'Nhà nước và pháp luật',
    groupLabel: 'Khối Luật học – Hành chính',
    coverImage: '/blog-ca4.png',
    seoTitle: 'Đề thi thử CA4 Nhà nước và Pháp luật Văn bằng 2 CAND',
    seoDescription:
      'Luyện thi trực tuyến mã đề CA4 môn Lý luận Nhà nước và Pháp luật Văn bằng 2 Công an nhân dân: 150 phút, 54 trắc nghiệm & 6 câu tình huống pháp lý.',
    keywords: [
      'đề thi ca4 văn bằng 2 công an',
      'nhà nước và pháp luật văn bằng 2 cand',
      'thi thử ca4 trực tuyến',
      'ôn thi vb2 công an mã ca4',
    ],
    targetMajors:
      'Thí sinh tốt nghiệp đại học ngành Luật học, Luật Kinh tế, Luật Quốc tế, Quản lý nhà nước, Hành chính công và Chính trị học.',
    structureSummary:
      'Tổng thời gian 150 phút (100 điểm): Phần I Tự luận Nghị luận xã hội (30 điểm) + Phần II Lý luận Nhà nước và Pháp luật (70 điểm gồm 54 câu trắc nghiệm và 6 câu phân tích tình huống/điền khuyết pháp lý).',
    topics: [
      'Nguồn gốc, bản chất, đặc trưng, chức năng và kiểu – hình thức Nhà nước',
      'Bộ máy Nhà nước CHXHCN Việt Nam và nguyên tắc pháp quyền XHCN',
      'Bản chất, thuộc tính, nguồn của pháp luật và hệ thống văn bản quy phạm pháp luật',
      'Quy phạm pháp luật, quan hệ pháp luật và thực hiện – áp dụng pháp luật',
      'Vi phạm pháp luật, trách nhiệm pháp lý và ý thức – văn hóa pháp luật',
    ],
    faqs: [
      {
        question: 'Đề thi CA4 Nhà nước và Pháp luật gồm những dạng câu hỏi nào?',
        answer:
          'Phần II mã CA4 gồm 54 câu trắc nghiệm lý thuyết pháp lý và 6 câu hỏi ngắn xử lý tình huống / điền khuyết quy phạm pháp luật.',
      },
      {
        question: 'Thí sinh tốt nghiệp ngành nào thì dự thi mã đề CA4?',
        answer:
          'Nhóm thí sinh có bằng đại học ngành Luật học, Luật kinh tế, Hành chính, Quản lý nhà nước hoặc chuyên ngành phù hợp theo thông báo tuyển sinh hàng năm.',
      },
      {
        question: 'Làm bài xong có xem lại căn cứ trích dẫn và lời giải không?',
        answer:
          'Có. Hệ thống lưu lịch sử bài làm và hiển thị đáp án chuẩn kèm căn cứ lý luận/điều luật ngay sau khi bạn nộp bài.',
      },
    ],
  },
};

export const HOME_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Kỳ thi Văn bằng 2 Công an nhân dân gồm những phần nào và làm trong bao lâu?',
    answer:
      'Thí sinh làm 1 bài thi tổng hợp 150 phút với thang điểm 100: Phần I Tự luận Nghị luận Xã hội (30 điểm, tối thiểu 500 từ) và Phần II Chuyên ngành (70 điểm) theo 1 trong 4 mã đề CA1, CA2, CA3 hoặc CA4.',
  },
  {
    question: 'Làm sao biết mình thi mã đề CA1, CA2, CA3 hay CA4?',
    answer:
      'Mã đề được chọn theo khối ngành bằng đại học thứ nhất của bạn: CA1 Toán cao cấp (Tự nhiên/Kỹ thuật/CNTT), CA2 Kinh tế vĩ mô (Kinh tế/Tài chính/Quản trị), CA3 Triết học Mác - Lênin (Xã hội/Nhân văn) và CA4 Nhà nước và Pháp luật (Luật/Hành chính).',
  },
  {
    question: 'Hệ thống Thi Online VB2 có chấm điểm và lưu nháp tự động không?',
    answer:
      'Có. Phòng thi ảo có đồng hồ đếm ngược 150 phút, tự động đếm số từ bài tự luận, tự lưu nháp liên tục và chấm điểm tức thì phần chuyên ngành kèm lời giải chi tiết.',
  },
  {
    question: 'Tôi có thể tự tải đề thi PDF hoặc Word của mình lên để thi thử không?',
    answer:
      'Có. Bạn có thể upload file đề PDF hoặc Word (.docx, .doc) dưới 2MB để AI tự động tách câu hỏi, hoặc dùng trình Soạn đề thủ công có sẵn bộ gõ công thức Toán trực quan.',
  },
  {
    question: 'Đề thi tôi tải lên có bị người khác nhìn thấy không?',
    answer:
      'Không. Toàn bộ đề thi bạn tự upload hoặc tự soạn được lưu ở chế độ riêng tư gắn với tài khoản cá nhân của bạn; chỉ đề do Quản trị viên công khai mới hiển thị trong Ngân hàng đề chung.',
  },
];
