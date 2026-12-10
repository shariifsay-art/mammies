import type { Express, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { loadFirebaseAppletConfig, verifyFirebaseBearerToken } from './parentalRoutes.ts';
import {
  collectDirectoryFiles,
  collectProjectSourceFiles,
  createZipBuffer,
} from './zipBuilder.ts';

const OWNER_EMAIL = 'shariifsay@gmail.com';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function computeGitBlobSha(data: Buffer): string {
  const header = Buffer.from(`blob ${data.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(header).update(data).digest('hex');
}

export function isValidUtf8Text(data: Buffer): boolean {
  if (data.includes(0)) return false;
  return Buffer.from(data.toString('utf8'), 'utf8').equals(data);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isOwnerAuthorized(req: Request, apiKey: string): Promise<boolean> {
  const authUser = await verifyFirebaseBearerToken(req, apiKey);
  if (authUser && authUser.emailVerified && authUser.email.toLowerCase() === OWNER_EMAIL) {
    return true;
  }
  return false;
}

interface GitHubApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T;
  message?: string;
}

async function githubApi<T = unknown>(
  endpoint: string,
  token: string,
  init: { method?: string; body?: unknown; maxRetries?: number } = {}
): Promise<GitHubApiResult<T>> {
  const maxRetries = init.maxRetries ?? 3;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetch(`https://api.github.com${endpoint}`, {
      method: init.method || 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'mammies-deploy-helper',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    });

    let data: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    const message =
      data && typeof data === 'object' && 'message' in data
        ? String((data as { message?: unknown }).message || '')
        : undefined;

    const isRateLimited =
      (res.status === 403 || res.status === 429) &&
      (Boolean(res.headers.get('retry-after')) || /rate limit/i.test(message || ''));

    if (isRateLimited && attempt < maxRetries) {
      const retryAfterHeader = Number(res.headers.get('retry-after') || '0');
      const waitMs =
        Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
          ? Math.min(15000, Math.max(1500, retryAfterHeader * 1000))
          : 2500 * (attempt + 1);
      await sleep(waitMs);
      continue;
    }

    return {
      ok: res.ok,
      status: res.status,
      data: data as T,
      message,
    };
  }

  return {
    ok: false,
    status: 429,
    data: null as T,
    message: 'GitHub rate limit exceeded. Please wait a minute and retry.',
  };
}

export function parseRepoInput(rawRepo: string): { owner?: string; repo?: string } {
  let cleaned = rawRepo.trim();
  cleaned = cleaned.replace(/^git@github\.com:/i, '');
  cleaned = cleaned.replace(/^https?:\/\/(www\.)?github\.com\//i, '');
  cleaned = cleaned.replace(/^(www\.)?github\.com\//i, '');
  cleaned = cleaned.split('?')[0].split('#')[0];
  cleaned = cleaned.replace(/\.git$/i, '');
  cleaned = cleaned.replace(/^\/+|\/+$/g, '');

  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length === 1 && /^[a-zA-Z0-9._-]+$/.test(parts[0])) {
    return { repo: parts[0] };
  }
  if (
    parts.length >= 2 &&
    /^[a-zA-Z0-9._-]+$/.test(parts[0]) &&
    /^[a-zA-Z0-9._-]+$/.test(parts[1])
  ) {
    return { owner: parts[0], repo: parts[1].replace(/\.git$/i, '') };
  }
  return {};
}

export function sanitizeGitHubToken(rawToken: string): string | null {
  const raw = String(rawToken || '').trim();
  if (!raw) return null;

  // If the user pasted extra Arabic text or labels alongside a GitHub token, extract the token automatically
  const embedded = raw.match(
    /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,255}|github_pat_[A-Za-z0-9_]{20,255}/
  );
  if (embedded) {
    return embedded[0];
  }

  // Reject any whitespace or non-ASCII characters that would crash HTTP Authorization headers
  if (!/^[\x21-\x7E]{10,255}$/.test(raw)) {
    return null;
  }

  return raw;
}

type GitTreeItemInput =
  | { path: string; mode: '100644'; type: 'blob'; sha: string }
  | { path: string; mode: '100644'; type: 'blob'; content: string };

export function registerSourceExportRoute(app: Express) {
  const fbConfig = loadFirebaseAppletConfig();
  const projectRoot = path.resolve(__dirname, '..');

  app.get('/api/owner/download-dist', async (req: Request, res: Response) => {
    const isAuthorized = await isOwnerAuthorized(req, fbConfig.apiKey);
    if (!isAuthorized) {
      return res.status(401).json({
        error: 'غير مصرح: يرجى تسجيل الدخول بحساب المالك المعتمد عبر Google.',
      });
    }

    try {
      const distDir = path.join(projectRoot, 'dist');
      const distIndex = path.join(distDir, 'index.html');
      if (!fs.existsSync(distIndex)) {
        execFileSync('npx', ['vite', 'build'], {
          cwd: projectRoot,
          stdio: 'pipe',
          timeout: 120000,
        });
      }

      const entries = collectDirectoryFiles(distDir);
      if (!entries.some((e) => e.name === '_redirects')) {
        entries.push({
          name: '_redirects',
          data: Buffer.from('/* /index.html 200\n', 'utf8'),
        });
      }

      const zipBuffer = createZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="mammies-ready-site.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Archive-Files', String(entries.length));
      return res.status(200).send(zipBuffer);
    } catch (err) {
      console.error('Dist export error:', err);
      return res.status(500).json({ error: 'تعذر تجهيز نسخة النشر الجاهزة في الوقت الحالي.' });
    }
  });

  app.post('/api/owner/push-github', async (req: Request, res: Response) => {
    const isAuthorized = await isOwnerAuthorized(req, fbConfig.apiKey);
    if (!isAuthorized) {
      return res.status(401).json({
        error: 'غير مصرح: يرجى تأكيد جلسة المالك أولاً.',
      });
    }

    const body = (req.body || {}) as { token?: unknown; repo?: unknown };
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const rawRepo = typeof body.repo === 'string' ? body.repo.trim() : '';

    if (!rawToken) {
      return res.status(400).json({ error: 'من فضلك الصق كود الربط (GitHub Token) أولاً.' });
    }
    const token = sanitizeGitHubToken(rawToken);
    if (!token) {
      return res.status(400).json({
        error:
          'كود الربط (Token) يحتوي على حروف عربية أو رموز غير صحيحة. امسح الخانة والصق فقط كود GitHub الإنجليزي الذي يبدأ بـ ghp_ أو github_pat_.',
      });
    }
    if (!rawRepo) {
      return res.status(400).json({ error: 'من فضلك اكتب اسم الريبو على GitHub (مثال: mammies).' });
    }

    try {
      const userRes = await githubApi<{ login?: string }>('/user', token);
      if (!userRes.ok || !userRes.data?.login) {
        return res.status(400).json({
          error: 'كود الربط (Token) غير صحيح أو منتهي الصلاحية. أنشئ كوداً جديداً وتأكد من تفعيل صلاحية repo.',
        });
      }

      const parsed = parseRepoInput(rawRepo);
      const repoName = parsed.repo;
      const owner = parsed.owner || userRes.data.login;

      if (!repoName || !owner) {
        return res.status(400).json({
          error: 'اسم الريبو غير واضح. اكتب الاسم فقط مثل mammies أو رابط الريبو من GitHub.',
        });
      }

      let defaultBranch = 'main';
      const repoInfo = await githubApi<{ default_branch?: string }>(
        `/repos/${owner}/${repoName}`,
        token
      );

      if (repoInfo.status === 404) {
        if (owner.toLowerCase() !== userRes.data.login.toLowerCase()) {
          return res.status(404).json({
            error: `الريبو ${owner}/${repoName} غير موجود أو كود الربط لا يملك صلاحية الوصول إليه.`,
          });
        }
        const created = await githubApi<{ default_branch?: string }>('/user/repos', token, {
          method: 'POST',
          body: {
            name: repoName,
            private: false,
            auto_init: false,
            description: 'ماميز (Mammies) Parenting & Family Care App',
          },
        });
        if (!created.ok) {
          return res.status(400).json({
            error: `تعذر إنشاء الريبو ${repoName} تلقائياً (${created.message || created.status}). تأكد من صلاحية repo في الكود.`,
          });
        }
        defaultBranch = created.data?.default_branch || 'main';
      } else if (!repoInfo.ok) {
        return res.status(400).json({
          error: `تعذر فتح الريبو (${repoInfo.message || repoInfo.status}). تأكد من تفعيل صلاحية repo في الكود.`,
        });
      } else {
        defaultBranch = repoInfo.data?.default_branch || 'main';
      }

      let parentCommitSha = '';
      const refRes = await githubApi<{ object?: { sha?: string } }>(
        `/repos/${owner}/${repoName}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
        token
      );

      if (refRes.ok && refRes.data?.object?.sha) {
        parentCommitSha = refRes.data.object.sha;
      } else {
        const initRes = await githubApi<{ commit?: { sha?: string } }>(
          `/repos/${owner}/${repoName}/contents/README.md`,
          token,
          {
            method: 'PUT',
            body: {
              message: 'Initialize Mammies repository',
              content: Buffer.from('# ماميز (Mammies)\n\nSmart Parenting & Family Care Platform.\n', 'utf8').toString('base64'),
              branch: defaultBranch,
            },
          }
        );

        if (!initRes.ok || !initRes.data?.commit?.sha) {
          return res.status(400).json({
            error: `تعذر تهيئة الريبو الفارغ (${initRes.message || initRes.status}). تأكد من تفعيل صلاحية repo في كود GitHub.`,
          });
        }
        parentCommitSha = initRes.data.commit.sha;
      }

      // Fetch existing remote tree SHAs so unchanged files (especially images) require ZERO uploads
      const existingTreeMap = new Map<string, string>();
      const parentCommitRes = await githubApi<{ tree?: { sha?: string } }>(
        `/repos/${owner}/${repoName}/git/commits/${parentCommitSha}`,
        token
      );
      if (parentCommitRes.ok && parentCommitRes.data?.tree?.sha) {
        const existingTreeRes = await githubApi<{
          truncated?: boolean;
          tree?: Array<{ path?: string; type?: string; sha?: string }>;
        }>(
          `/repos/${owner}/${repoName}/git/trees/${parentCommitRes.data.tree.sha}?recursive=1`,
          token
        );
        if (existingTreeRes.ok && Array.isArray(existingTreeRes.data?.tree)) {
          for (const item of existingTreeRes.data.tree) {
            if (item.type === 'blob' && item.path && item.sha) {
              existingTreeMap.set(item.path, item.sha);
            }
          }
        }
      }

      const entries = collectProjectSourceFiles(projectRoot);
      const treeItems: GitTreeItemInput[] = [];
      let uploadedBlobsCount = 0;

      for (const entry of entries) {
        const localSha = computeGitBlobSha(entry.data);
        if (existingTreeMap.get(entry.name) === localSha) {
          treeItems.push({
            path: entry.name,
            mode: '100644',
            type: 'blob',
            sha: localSha,
          });
          continue;
        }

        if (isValidUtf8Text(entry.data)) {
          // UTF-8 text files are embedded directly in POST /git/trees (saves 150+ blob POST calls!)
          treeItems.push({
            path: entry.name,
            mode: '100644',
            type: 'blob',
            content: entry.data.toString('utf8'),
          });
          continue;
        }

        // Binary files only: sequential upload with gentle spacing to avoid GitHub secondary rate limits
        if (uploadedBlobsCount > 0) {
          await sleep(200);
        }
        const blobRes = await githubApi<{ sha?: string }>(
          `/repos/${owner}/${repoName}/git/blobs`,
          token,
          {
            method: 'POST',
            body: {
              content: entry.data.toString('base64'),
              encoding: 'base64',
            },
          }
        );
        if (!blobRes.ok || !blobRes.data?.sha) {
          const isRateLimitMsg = /rate limit/i.test(blobRes.message || '') || blobRes.status === 403 || blobRes.status === 429;
          throw new Error(
            isRateLimitMsg
              ? 'موقع GitHub طلب الانتظار دقيقة واحدة بسبب محاولات رفع متتالية سريعة — انتظر 60 ثانية ثم اضغط «رفع الملفات الآن» مرة أخرى.'
              : `فشل رفع الملف ${entry.name}: ${blobRes.message || blobRes.status}`
          );
        }
        uploadedBlobsCount++;
        treeItems.push({
          path: entry.name,
          mode: '100644',
          type: 'blob',
          sha: blobRes.data.sha,
        });
      }

      // Build Git tree in size-safe chunks if needed (replacing entire repo snapshot cleanly on chunk 1)
      let currentTreeSha = '';
      const MAX_INLINE_BYTES = 2_500_000;
      const chunks: GitTreeItemInput[][] = [];
      let currentChunk: GitTreeItemInput[] = [];
      let currentBytes = 0;

      for (const item of treeItems) {
        const itemBytes = 'content' in item ? Buffer.byteLength(item.content, 'utf8') : 128;
        if (currentChunk.length > 0 && currentBytes + itemBytes > MAX_INLINE_BYTES) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentBytes = 0;
        }
        currentChunk.push(item);
        currentBytes += itemBytes;
      }
      if (currentChunk.length > 0) {
        chunks.push(currentChunk);
      }

      for (let i = 0; i < chunks.length; i++) {
        const treeBody: { tree: GitTreeItemInput[]; base_tree?: string } = {
          tree: chunks[i],
        };
        if (i > 0 && currentTreeSha) {
          treeBody.base_tree = currentTreeSha;
        }
        const treeRes = await githubApi<{ sha?: string }>(
          `/repos/${owner}/${repoName}/git/trees`,
          token,
          {
            method: 'POST',
            body: treeBody,
          }
        );
        if (!treeRes.ok || !treeRes.data?.sha) {
          const isRateLimitMsg = /rate limit/i.test(treeRes.message || '') || treeRes.status === 403 || treeRes.status === 429;
          return res.status(500).json({
            error: isRateLimitMsg
              ? 'موقع GitHub طلب الانتظار دقيقة واحدة قبل المحاولة التالية — انتظر 60 ثانية ثم اضغط «رفع الملفات الآن».'
              : `تعذر تجميع ملفات المشروع في GitHub (${treeRes.message || treeRes.status}).`,
          });
        }
        currentTreeSha = treeRes.data.sha;
      }

      const commitRes = await githubApi<{ sha?: string }>(
        `/repos/${owner}/${repoName}/git/commits`,
        token,
        {
          method: 'POST',
          body: {
            message: 'Deploy Mammies app update',
            tree: currentTreeSha,
            parents: [parentCommitSha],
          },
        }
      );

      if (!commitRes.ok || !commitRes.data?.sha) {
        return res.status(500).json({
          error: `تعذر حفظ التحديث في GitHub (${commitRes.message || commitRes.status}).`,
        });
      }

      const updateRefRes = await githubApi(
        `/repos/${owner}/${repoName}/git/refs/heads/${encodeURIComponent(defaultBranch)}`,
        token,
        {
          method: 'PATCH',
          body: {
            sha: commitRes.data.sha,
            force: true,
          },
        }
      );

      if (!updateRefRes.ok) {
        const msg = updateRefRes.message || String(updateRefRes.status);
        const needsWorkflowScope = /workflow/i.test(msg);
        return res.status(500).json({
          error: needsWorkflowScope
            ? 'كود GitHub يحتاج صلاحية workflow لبناء ملف الـ APK تلقائياً. اضغطي «1) فتح GitHub Token جاهز» (مضاف به repo + workflow) وأعيدي الرفع.'
            : `تعذر تحديث الفرع الرئيسي ${defaultBranch} (${msg}).`,
        });
      }

      return res.status(200).json({
        ok: true,
        owner,
        repo: repoName,
        branch: defaultBranch,
        filesCount: entries.length,
        commitSha: commitRes.data.sha,
        repoUrl: `https://github.com/${owner}/${repoName}`,
      });
    } catch (err) {
      console.error('GitHub push error:', err);
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'حدث خطأ أثناء رفع المشروع إلى GitHub.',
      });
    }
  });
}
