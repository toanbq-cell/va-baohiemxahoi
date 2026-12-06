import { useId } from "react";

// Khánh Hội chưa có logo: dùng dấu chữ "KH" theo màu thương hiệu. Khi có logo, thay nội dung
// component này bằng <img src={logo} … /> (và public/favicon.svg) — mọi nơi dùng sẽ đổi theo.
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-label="Khánh Hội">
      <defs>
        <linearGradient id={`kh-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2F80C8" />
          <stop offset="1" stopColor="#1F4E79" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#kh-${id})`} />
      <text
        x="32"
        y="41.5"
        textAnchor="middle"
        fontFamily="var(--font), Segoe UI, Roboto, Arial, sans-serif"
        fontSize="27"
        fontWeight="700"
        fill="#fff"
        letterSpacing="-1"
      >
        KH
      </text>
      <rect x="18" y="48" width="28" height="3.5" rx="1.75" fill="#E0A64A" />
    </svg>
  );
}
