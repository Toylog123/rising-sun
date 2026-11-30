import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const websiteDir = path.dirname(fileURLToPath(import.meta.url));
/** 仓库根 uploads/：dev 下经 /__local_uploads__/ 提供，预览能看到未推送的图片/附件 */
const repoUploads = path.resolve(websiteDir, '..', 'uploads');
const localUploadsPlugin = {
  name: 'local-uploads-dev',
  apply: 'serve' as const,
  configureServer(server: { middlewares: { use: (fn: (req: { url?: string }, res: {
    statusCode: number; end: (body?: string) => void; setHeader: (k: string, v: string) => void
  }, next: () => void) => void) => void } }) {
    server.middlewares.use((req, res, next) => {
      // vite base=/rising-sun/，中间件收到的 req.url 可能带也可能不带 base
      const marker = '__local_uploads__/';
      const at = req.url?.indexOf(marker);
      if (at === undefined || at < 0) return next();
      const relRaw = req.url.slice(at + marker.length);
      let rel: string;
      try { rel = decodeURIComponent(relRaw); } catch { rel = relRaw; }
      // pagesUrl 的路径形如 uploads/meetings/...，而 repoUploads 已指向 uploads/
      if (rel.startsWith('uploads/')) rel = rel.slice('uploads/'.length);
      let file = path.join(repoUploads, rel);
      // Windows 下 decodeURIComponent 的中文路径可能和磁盘文件名字节不一致，
      // 兜底：在目标目录里按「URL 编码后的名字」直接匹配真实文件。
      if (!fs.existsSync(file)) {
        const dir = path.dirname(file);
        const wanted = Buffer.from(relRaw, 'utf8').toString('hex');
        if (fs.existsSync(dir)) {
          const hit = fs.readdirSync(dir).find(
            (n) => Buffer.from(encodeURIComponent(n), 'utf8').toString('hex') === wanted
          );
          if (hit) file = path.join(dir, hit);
        }
      }
      // 防目录穿越：解析后必须仍在 uploads/ 内
      if (!file.startsWith(repoUploads + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.statusCode = 404;
        res.end('not found');
        return;
      }
      const ext = path.extname(file).toLowerCase();
      const mime: Record<string, string> = {
        '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.pdf': 'application/pdf',
      };
      res.setHeader('Content-Type', mime[ext] ?? 'application/octet-stream');
      fs.createReadStream(file).pipe(res as never);
    });
  },
};

export default defineConfig({
  base: "/rising-sun/",
  build: {
    sourcemap: false, // 不生成 .map：避免 sourcemap 进入仓库和线上
    /*
     * 成果目录（CCF 644 条 + 高质量科技期刊 68 条 + 一类目录 13 本）编译后
     * 是纯数据，体积约 100 kB，单独切块：既避免主包超过 500 kB 警告，
     * 也让浏览器可以把它和业务代码分开缓存。
     */
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          /*
           * 中科院分区表 3.8 万条，压缩后仍是约 460 kB 的字符串常量。
           * 单独切一个 chunk，让选刊手册页可以懒加载它；
           * 注意它必须排在 catalog 之前判断，否则会被卷进 catalog。
           */
          if (id.includes("data/casFull")) {
            return "cas";
          }
          if (
            id.includes("data/ccfCatalog") ||
            id.includes("data/ccfFull") ||
            id.includes("data/cseeFull") ||
            id.includes("data/venueCatalog") ||
            id.includes("data/venueFull") ||
            id.includes("data/venueIndex") ||
            id.includes("data/venueGrades") ||
            id.includes("data/degreeAwards") ||
            id.includes("data/degreeRequirements")
          ) {
            return "catalog";
          }
          return undefined;
        },
      },
    },
  },
  plugins: [
    react(),
    tsconfigPaths(),
    localUploadsPlugin,
  ],
})
