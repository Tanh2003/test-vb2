export interface MathTemplate {
  label?: string;
  latex: string;
  title: string;
}

export interface MathTemplateGroup {
  id: string;
  name: string;
  items: MathTemplate[];
}

export const MATH_TEMPLATE_GROUPS: MathTemplateGroup[] = [
  {
    id: 'basic',
    name: 'Cơ bản',
    items: [
      { latex: '\\frac{#?}{#?}', title: 'Phân số' },
      { latex: '#?^{#?}', title: 'Lũy thừa / số mũ' },
      { latex: '#?_{#?}', title: 'Chỉ số dưới' },
      { latex: '\\sqrt{#?}', title: 'Căn bậc hai' },
      { latex: '\\sqrt[#?]{#?}', title: 'Căn bậc n' },
      { latex: '\\left|#?\\right|', title: 'Giá trị tuyệt đối' },
      { latex: '\\left(#?\\right)', title: 'Ngoặc tròn co giãn' },
      { latex: '\\pm', title: 'Cộng trừ (±)' },
      { latex: '\\times', title: 'Nhân (×)' },
      { latex: '\\div', title: 'Chia (÷)' },
      { latex: '\\neq', title: 'Khác (≠)' },
      { latex: '\\le', title: 'Nhỏ hơn hoặc bằng (≤)' },
      { latex: '\\ge', title: 'Lớn hơn hoặc bằng (≥)' },
      { latex: '\\approx', title: 'Xấp xỉ (≈)' },
      { latex: '\\infty', title: 'Vô cùng (∞)' },
      { latex: '\\pi', title: 'Số Pi (π)' },
      { latex: '#?^{\\circ}', title: 'Độ (°)' },
    ],
  },
  {
    id: 'calculus',
    name: 'Giải tích',
    items: [
      { latex: '\\lim_{x\\to #?}#?', title: 'Giới hạn khi x tiến tới giá trị' },
      { latex: '\\lim_{x\\to +\\infty}#?', title: 'Giới hạn khi x tiến ra dương vô cùng' },
      { latex: "f'(x)", title: 'Đạo hàm f\'(x)' },
      { latex: '\\frac{d#?}{d#?}', title: 'Vi phân / đạo hàm dạng phân thức' },
      { latex: '\\int #?\\,dx', title: 'Nguyên hàm' },
      { latex: '\\int_{#?}^{#?}#?\\,dx', title: 'Tích phân xác định' },
      { latex: '\\sum_{i=1}^{n}#?', title: 'Tổng Sigma' },
      { latex: '\\log_{#?}#?', title: 'Logarit cơ số bất kỳ' },
      { latex: '\\ln #?', title: 'Logarit tự nhiên ln' },
      { latex: 'e^{#?}', title: 'Hàm mũ e^x' },
      { latex: '\\sin #?', title: 'Hàm lượng giác sin' },
      { latex: '\\cos #?', title: 'Hàm lượng giác cos' },
      { latex: '\\tan #?', title: 'Hàm lượng giác tan' },
      { latex: '\\cot #?', title: 'Hàm lượng giác cot' },
    ],
  },
  {
    id: 'algebra',
    name: 'Đại số – Ma trận',
    items: [
      { latex: '\\begin{cases}#?\\\\#?\\end{cases}', title: 'Hệ 2 phương trình' },
      { latex: '\\begin{cases}#?\\\\#?\\\\#?\\end{cases}', title: 'Hệ 3 phương trình' },
      {
        latex: '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}',
        title: 'Ma trận 2×2',
      },
      {
        latex: '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}',
        title: 'Ma trận 3×3',
      },
      {
        latex: '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}',
        title: 'Định thức 2×2',
      },
      { latex: '\\overrightarrow{#?}', title: 'Véc-tơ' },
      { latex: 'C_{#?}^{#?}', title: 'Tổ hợp chập k của n' },
      { latex: 'A_{#?}^{#?}', title: 'Chỉnh hợp chập k của n' },
      { latex: '#?!', title: 'Giai thừa' },
      { latex: '\\overline{#?}', title: 'Gạch ngang trên đầu / số phức liên hợp' },
    ],
  },
  {
    id: 'sets',
    name: 'Tập hợp – Logic',
    items: [
      { latex: '\\in', title: 'Thuộc (∈)' },
      { latex: '\\notin', title: 'Không thuộc (∉)' },
      { latex: '\\subset', title: 'Tập con (⊂)' },
      { latex: '\\cup', title: 'Hợp hai tập hợp (∪)' },
      { latex: '\\cap', title: 'Giao hai tập hợp (∩)' },
      { latex: '\\emptyset', title: 'Tập rỗng (∅)' },
      { latex: '\\mathbb{R}', title: 'Tập số thực ℝ' },
      { latex: '\\mathbb{N}', title: 'Tập số tự nhiên ℕ' },
      { latex: '\\mathbb{Z}', title: 'Tập số nguyên ℤ' },
      { latex: '\\mathbb{Q}', title: 'Tập số hữu tỉ ℚ' },
      { latex: '\\Rightarrow', title: 'Suy ra (⇒)' },
      { latex: '\\Leftrightarrow', title: 'Tương đương (⇔)' },
      { latex: '\\forall', title: 'Với mọi (∀)' },
      { latex: '\\exists', title: 'Tồn tại (∃)' },
      { latex: '\\to', title: 'Mũi tên tiến tới (→)' },
    ],
  },
  {
    id: 'greek',
    name: 'Hy Lạp – Kinh tế',
    items: [
      { latex: '\\Delta', title: 'Delta (Δ)' },
      { latex: '\\alpha', title: 'Alpha (α)' },
      { latex: '\\beta', title: 'Beta (β)' },
      { latex: '\\gamma', title: 'Gamma (γ)' },
      { latex: '\\lambda', title: 'Lambda (λ)' },
      { latex: '\\mu', title: 'Muy (μ)' },
      { latex: '\\sigma', title: 'Sigma nhỏ (σ)' },
      { latex: '\\varepsilon', title: 'Epsilon (ε)' },
      { latex: '\\bar{x}', title: 'Trung bình mẫu (x ngang)' },
      { latex: '\\%', title: 'Phần trăm (%)' },
    ],
  },
];
