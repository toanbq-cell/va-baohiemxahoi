import { useEffect, useRef, useState } from "react";
import { Check, Maximize2, Minimize2, Moon, Sun, Type } from "lucide-react";
import { initialLang, setLang, type Lang } from "@/lib/bhxh/i18n";

// Công cụ giao diện dùng chung cho trang đăng nhập và ứng dụng (giống BHXH Viễn Đông):
// phông chữ, VI/EN, Sáng/Tối, toàn màn hình. Chỉ đổi cách hiển thị, không đụng tới dữ liệu.

export type Theme = "light" | "dark";

export const FONTS = [
  {
    id: "be-vietnam-pro",
    label: "Be Vietnam Pro",
    stack: '"Be Vietnam Pro", system-ui, sans-serif',
  },
  { id: "inter", label: "Inter", stack: '"Inter", system-ui, sans-serif' },
  { id: "roboto", label: "Roboto", stack: '"Roboto", system-ui, sans-serif' },
  { id: "open-sans", label: "Open Sans", stack: '"Open Sans", system-ui, sans-serif' },
  { id: "montserrat", label: "Montserrat", stack: '"Montserrat", system-ui, sans-serif' },
] as const;
export type FontId = (typeof FONTS)[number]["id"];

// Google Fonts cho bộ chọn phông chữ (nạp bằng <link> trong head của __root.tsx).
export const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Montserrat:wght@400;500;600;700&family=Open+Sans:wght@400;500;600;700&family=Roboto:wght@400;500;700&display=swap";

// Chạy trong <head> trước khi vẽ trang để không bị nháy sáng/tối.
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem('kh.theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var f=localStorage.getItem('kh.font');var m={'be-vietnam-pro':'"Be Vietnam Pro"',inter:'"Inter"',roboto:'"Roboto"','open-sans':'"Open Sans"',montserrat:'"Montserrat"'};if(m[f])document.documentElement.style.setProperty('--font',m[f]+', system-ui, sans-serif');}catch(e){}`;

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
};

function readTheme(): Theme {
  const v = store.get("kh.theme");
  if (v === "light" || v === "dark") return v;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function readFont(): FontId {
  const v = store.get("kh.font");
  return (FONTS.some((f) => f.id === v) ? v : "be-vietnam-pro") as FontId;
}

export const UI_TEXT = {
  vi: {
    logout: "Đăng xuất",
    font: "Phông chữ",
    theme: "Giao diện",
    light: "Sáng",
    dark: "Tối",
    lang: "Ngôn ngữ",
    expand: "Mở rộng (toàn màn hình)",
    collapse: "Thu gọn (thoát toàn màn hình)",
  },
  en: {
    logout: "Sign out",
    font: "Font",
    theme: "Appearance",
    light: "Light",
    dark: "Dark",
    lang: "Language",
    expand: "Expand (full screen)",
    collapse: "Collapse (exit full screen)",
  },
};

type Prefs = { theme: Theme; font: FontId; lang: Lang };
const DEFAULTS: Prefs = { theme: "light", font: "be-vietnam-pro", lang: "vi" };

/** Trạng thái giao diện, lưu ở localStorage (đọc sau khi gắn vào trình duyệt để khớp SSR). */
export function useUiPrefs() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    setPrefs({ theme: readTheme(), font: readFont(), lang: initialLang() });
    setFull(!!document.fullscreenElement);
  }, []);

  const theme = prefs?.theme;
  const font = prefs?.font;
  const lang = prefs?.lang;

  // Sáng / Tối — luôn in ở chế độ sáng
  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    root.dataset["theme"] = theme;
    store.set("kh.theme", theme);
    const before = () => {
      root.dataset["theme"] = "light";
    };
    const after = () => {
      root.dataset["theme"] = theme;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [theme]);

  useEffect(() => {
    if (!font) return;
    const f = FONTS.find((x) => x.id === font)!;
    document.documentElement.style.setProperty("--font", f.stack);
    store.set("kh.font", font);
  }, [font]);

  useEffect(() => {
    if (!lang) return;
    setLang(lang);
  }, [lang]);

  useEffect(() => {
    const on = () => {
      const isFull = !!document.fullscreenElement;
      setFull(isFull);
      document.body.classList.toggle("compact", isFull);
    };
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const cur = prefs ?? DEFAULTS;
  return {
    ...cur,
    full,
    setTheme: (t: Theme) => setPrefs((p) => ({ ...(p ?? DEFAULTS), theme: t })),
    setFont: (f: FontId) => setPrefs((p) => ({ ...(p ?? DEFAULTS), font: f })),
    setLang: (l: Lang) => setPrefs((p) => ({ ...(p ?? DEFAULTS), lang: l })),
    toggleFull: () => {
      if (document.fullscreenElement) void document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    },
  };
}

export type UiPrefs = ReturnType<typeof useUiPrefs>;

/** Bộ nút: phông chữ · VI/EN · Sáng/Tối · toàn màn hình. */
export function UiTools({ ui }: { ui: UiPrefs }) {
  const t = UI_TEXT[ui.lang];
  const [fontOpen, setFontOpen] = useState(false);
  const fontRef = useRef<HTMLDivElement>(null);

  // Đóng menu phông chữ khi bấm ra ngoài / Esc
  useEffect(() => {
    if (!fontOpen) return;
    const click = (e: MouseEvent) => {
      if (fontRef.current && !fontRef.current.contains(e.target as Node)) setFontOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setFontOpen(false);
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", key);
    };
  }, [fontOpen]);

  return (
    <>
      <div className="dd" ref={fontRef}>
        <button
          type="button"
          className="tool-btn"
          title={t.font}
          aria-label={t.font}
          aria-expanded={fontOpen}
          onClick={() => setFontOpen((v) => !v)}
        >
          <Type />
        </button>
        {fontOpen && (
          <div className="dd-menu" role="menu">
            <div className="dd-title">{t.font}</div>
            {FONTS.map((f) => (
              <button
                type="button"
                key={f.id}
                role="menuitemradio"
                aria-checked={ui.font === f.id}
                className={"dd-item" + (ui.font === f.id ? " on" : "")}
                style={{ fontFamily: f.stack }}
                onClick={() => {
                  ui.setFont(f.id);
                  setFontOpen(false);
                }}
              >
                <span>{f.label}</span>
                {ui.font === f.id && <Check />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="seg" role="group" aria-label={t.lang} title={t.lang}>
        <button
          type="button"
          className={ui.lang === "vi" ? "on" : ""}
          onClick={() => ui.setLang("vi")}
          aria-pressed={ui.lang === "vi"}
        >
          VI
        </button>
        <button
          type="button"
          className={ui.lang === "en" ? "on" : ""}
          onClick={() => ui.setLang("en")}
          aria-pressed={ui.lang === "en"}
        >
          EN
        </button>
      </div>
      <div className="seg" role="group" aria-label={t.theme} title={t.theme}>
        <button
          type="button"
          className={ui.theme === "light" ? "on" : ""}
          onClick={() => ui.setTheme("light")}
          title={t.light}
          aria-label={t.light}
          aria-pressed={ui.theme === "light"}
        >
          <Sun />
        </button>
        <button
          type="button"
          className={ui.theme === "dark" ? "on" : ""}
          onClick={() => ui.setTheme("dark")}
          title={t.dark}
          aria-label={t.dark}
          aria-pressed={ui.theme === "dark"}
        >
          <Moon />
        </button>
      </div>
      <button
        type="button"
        className="tool-btn"
        onClick={ui.toggleFull}
        title={ui.full ? t.collapse : t.expand}
        aria-label={ui.full ? t.collapse : t.expand}
      >
        {ui.full ? <Minimize2 /> : <Maximize2 />}
      </button>
    </>
  );
}
