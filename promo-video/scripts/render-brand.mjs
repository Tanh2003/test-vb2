// Dựng toàn bộ ảnh thương hiệu bằng Remotion (một lần bundle, nhiều ảnh)
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const outDir = path.resolve('out/brand');
mkdirSync(outDir, { recursive: true });

const FOOT = 'Chuẩn hoá 4 mã ca thi CA1 - CA2 - CA3 - CA4 Bộ Công An';
void FOOT;

const jobs = [
  { id: 'LogoFull', file: 'logo-full.png' },
  { id: 'LogoIcon', file: 'logo-icon.png' },
  {
    id: 'Cover',
    file: 'og-image.png',
    props: {
      tag: 'BỘ CÔNG AN • TUYỂN SINH VB2',
      title: 'HỆ THỐNG LUYỆN THI VB2',
      subtitle: 'Nền tảng thi trực tuyến tuyển sinh Văn bằng 2 chính quy',
    },
  },
  {
    id: 'Cover',
    file: 'banner-about.png',
    props: {
      tag: 'GIỚI THIỆU ONTHIVB2.IO.VN',
      title: 'LỘ TRÌNH ÔN THI TOÀN DIỆN',
      subtitle: 'Mô phỏng 100% phòng thi thật & Trợ lý AI bóc tách đề PDF',
    },
  },
  {
    id: 'Cover',
    file: 'blog-default.png',
    props: {
      tag: 'CẨM NANG ÔN THI & TIN TỨC',
      title: 'TIN TỨC TUYỂN SINH VB2',
      subtitle: 'Cập nhật tài liệu ôn tập và thông báo tuyển sinh mới nhất',
    },
  },
  {
    id: 'Cover',
    file: 'blog-tuyen-sinh.png',
    props: {
      tag: 'THÔNG BÁO CHÍNH THỨC 2026',
      title: 'TUYỂN SINH VĂN BẰNG 2 CAND',
      subtitle: 'Chỉ tiêu, phương thức tuyển sinh & cấu trúc bài thi 150 phút',
    },
  },
  {
    id: 'Cover',
    file: 'blog-tu-luan.png',
    props: {
      tag: 'BÍ QUYẾT ĐẠT ĐIỂM TỐI ĐA',
      title: 'TỰ LUẬN NGHỊ LUẬN XÃ HỘI (30Đ)',
      subtitle: 'Cấu trúc bài viết chuẩn, phương pháp lập luận & dẫn chứng',
    },
  },
  {
    id: 'Cover',
    file: 'blog-ca1.png',
    props: {
      tag: 'MÃ CA1 • 70 ĐIỂM CHUYÊN NGÀNH',
      title: 'TOÁN CAO CẤP & TỰ LUẬN',
      subtitle: 'Đại số tuyến tính, giải tích & cấu trúc đề thi chính thức',
    },
  },
  {
    id: 'Cover',
    file: 'blog-ca2.png',
    props: {
      tag: 'MÃ CA2 • 70 ĐIỂM CHUYÊN NGÀNH',
      title: 'KINH TẾ VĨ MÔ & TỰ LUẬN',
      subtitle: 'Tổng cung, tổng cầu, chính sách tài khóa & tiền tệ',
    },
  },
  {
    id: 'Cover',
    file: 'blog-ca3.png',
    props: {
      tag: 'MÃ CA3 • 70 ĐIỂM CHUYÊN NGÀNH',
      title: 'TRIẾT HỌC MÁC - LÊNIN',
      subtitle: 'Chủ nghĩa duy vật biện chứng & duy vật lịch sử',
    },
  },
  {
    id: 'Cover',
    file: 'blog-ca4.png',
    props: {
      tag: 'MÃ CA4 • 70 ĐIỂM CHUYÊN NGÀNH',
      title: 'NHÀ NƯỚC & PHÁP LUẬT',
      subtitle: 'Bản chất, chức năng nhà nước & hệ thống pháp luật VN',
    },
  },
];

const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });

for (const job of jobs) {
  const inputProps = job.props ?? {};
  const composition = await selectComposition({ serveUrl, id: job.id, inputProps });
  const output = path.join(outDir, job.file);
  await renderStill({ composition, serveUrl, output, inputProps, imageFormat: 'png' });
  console.log('OK', job.file);
}
