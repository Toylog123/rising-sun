/** @type {import('tailwindcss').Config} */
// 设计令牌（Design Tokens）
// ---------------------------------------------------------------------------
// 整套站点只用一套暖色编辑风格（warm editorial）：奶油纸底 + 赤陶强调色 + 宋体标题。
//
// 颜色一律走 CSS 变量（见 src/index.css 的 :root / [data-theme] / .dark），
// Tailwind 这边只负责把语义 token 映射成 `rgb(var(--c-xxx) / <alpha-value>)`，
// 这样换配色、开夜间模式都只是改 <html> 上的属性，不需要重新构建。
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        // —— 品牌强调色 ——
        // accent / accent-deep 是「文字与图标」用的强调色：亮色模式下够深，
        // 夜间模式下会自动换成够浅的一档，两边都能过 WCAG AA。
        accent: {
          DEFAULT: "rgb(var(--c-accent) / <alpha-value>)",
          deep: "rgb(var(--c-accent-deep) / <alpha-value>)",
          wash: "rgb(var(--c-accent-wash) / <alpha-value>)",
          line: "rgb(var(--c-accent-line) / <alpha-value>)",
          // accent-solid 是「实心按钮底色」：两种模式下白字都 ≥4.5:1。
          // 不要用 bg-accent 垫白字——夜间模式下 accent 是浅色，白字会糊掉。
          solid: "rgb(var(--c-accent-solid) / <alpha-value>)",
          "solid-deep": "rgb(var(--c-accent-solid-deep) / <alpha-value>)",
        },

        // —— 纸面层级（由浅到深，构成页面与卡片的底）——
        paper: "rgb(var(--c-paper) / <alpha-value>)", // 卡片 / 浮起表面
        canvas: "rgb(var(--c-canvas) / <alpha-value>)", // 页面底色
        wash: "rgb(var(--c-wash) / <alpha-value>)", // 浅色凹槽 / 分区底面 / 柔和分隔

        // —— 描边 ——
        line: "rgb(var(--c-line) / <alpha-value>)", // 常规边框
        "line-strong": "rgb(var(--c-line-strong) / <alpha-value>)", // 强边框 / 占位图形

        // —— 文字墨色（暖调中性灰）——
        ink: "rgb(var(--c-ink) / <alpha-value>)", // 标题
        "body-strong": "rgb(var(--c-body-strong) / <alpha-value>)", // 正文重点
        muted: "rgb(var(--c-muted) / <alpha-value>)", // 次要文字
        faint: "rgb(var(--c-faint) / <alpha-value>)", // 弱化文字 / 占位符（已压深到 AA）

        // —— 状态色（低饱和，贴合暖色纸感）——
        danger: {
          wash: "rgb(var(--c-danger-wash) / <alpha-value>)",
          line: "rgb(var(--c-danger-line) / <alpha-value>)",
          ink: "rgb(var(--c-danger-ink) / <alpha-value>)",
        },
        success: {
          wash: "rgb(var(--c-success-wash) / <alpha-value>)",
          line: "rgb(var(--c-success-line) / <alpha-value>)",
          ink: "rgb(var(--c-success-ink) / <alpha-value>)",
        },
        warning: {
          wash: "rgb(var(--c-warning-wash) / <alpha-value>)",
          line: "rgb(var(--c-warning-line) / <alpha-value>)",
          ink: "rgb(var(--c-warning-ink) / <alpha-value>)",
        },
        info: {
          wash: "rgb(var(--c-info-wash) / <alpha-value>)",
          line: "rgb(var(--c-info-line) / <alpha-value>)",
          ink: "rgb(var(--c-info-ink) / <alpha-value>)",
        },

        // —— 兼容旧别名（保留，避免任何遗漏引用失效）——
        primary: "rgb(var(--c-accent-solid) / <alpha-value>)",
        "primary-light": "rgb(var(--c-accent-wash) / <alpha-value>)",
        "primary-dark": "rgb(var(--c-accent-solid-deep) / <alpha-value>)",
        surface: "rgb(var(--c-paper) / <alpha-value>)",
        "surface-alt": "rgb(var(--c-wash) / <alpha-value>)",
        border: "rgb(var(--c-line) / <alpha-value>)",
        heading: "rgb(var(--c-ink) / <alpha-value>)",
        body: "rgb(var(--c-body-strong) / <alpha-value>)",
      },

      fontFamily: {
        serif: ["var(--font-heading)"],
        sans: ["var(--font-ui)"],
        mono: ["var(--font-mono)"],
      },

      // 统一的圆角系统：卡片 16 / 控件 12 / 徽标 8
      borderRadius: {
        card: "1rem",
        control: "0.75rem",
        tag: "0.5rem",
      },

      // 页面容器：全站统一 max-w-6xl（1152px），窄内容靠内部再收窄。
      // 以前 7 个页面用了 4xl/5xl/6xl/7xl 四种宽度，正文左边缘最多差 256px。
      maxWidth: {
        page: "72rem", // 1152px
        prose: "42em", // 纪要/长文舒适阅读宽度（35–45 汉字一行）
      },

      // 暖色柔光阴影：分层叠加，让纸面卡片有真实的浮起质感
      boxShadow: {
        soft: "0 1px 2px rgb(var(--c-shadow) / 0.05), 0 4px 14px rgb(var(--c-shadow) / 0.06)",
        lift: "0 4px 10px rgb(var(--c-shadow) / 0.07), 0 18px 40px rgb(var(--c-shadow) / 0.12)",
        brand: "0 8px 22px rgb(var(--c-accent-solid) / 0.30)",
        // 纸面上缘高光：模拟纸张受光的细白边
        hairline: "inset 0 1px 0 rgb(255 255 255 / 0.8)",
      },

      letterSpacing: {
        heading: "-0.01em",
        wider2: "0.14em",
      },

      animation: {
        fadeInUp: "fadeInUp 0.6s ease-out forwards",
        "pulse-dot": "pulseDot 3s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        rise: "rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
      keyframes: {
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        rise: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
