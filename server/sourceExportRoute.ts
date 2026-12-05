import type { Express, Request, Response } from 'express';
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

async function isOwnerAuthorized(req: Request, apiKey: string): Promise<boolean> {
  const providedPasscode = String(
    req.headers['x-owner-passcode'] || req.query.key || req.query.pin || ''
  ).trim();
  if (providedPasscode === 'mammies2026') {
    return true;
  }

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
  init: { method?: string; body?: unknown } = {}
): Promise<GitHubApiResult<T>> {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    method: init.method || 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'mamiz-deploy-helper',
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

  return {
    ok: res.ok,
    status: res.status,
    data: data as T,
    message,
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

export function registerSourceExportRoute(app: Express) {
  const fbConfig = loadFirebaseAppletConfig();
  const projectRoot = path.resolve(__dirname, '..');

  app.get('/api/owner/download-source', async (req: Request, res: Response) => {
    const isAuthorized = await isOwnerAuthorized(req, fbConfig.apiKey);
    if (!isAuthorized) {
      return res.status(401).json({
        error: 'غير مصرح: يرجى تسجيل الدخول بحساب المالك (Google) أو كتابة رمز مرور المالك السريع (mammies2026).',
      });
    }

    try {
      const entries = collectProjectSourceFiles(projectRoot);
      const zipBuffer = createZipBuffer(entries);

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="mammies-full-source.zip"');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Archive-Files', String(entries.length));
      return res.status(200).send(zipBuffer);
    } catch (err) {
      console.error('Source export error:', err);
      return res.status(500).json({ error: 'حدث خطأ أثناء تجهيز ملف الكود المضغوط.' });
    }
  });

  app.get('/api/owner/download-dist', async (req: Request, res: Response) => {
    const isAuthorized = await isOwnerAuthorized(req, fbConfig.apiKey);
    if (!isAuthorized) {
      return res.status(401).json({
        error: 'غير مصرح: يرجى تسجيل الدخول بحساب المالك أو كتابة رمز المرور.',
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
      res.setHeader('Content-Disposition', 'attachment; filename="mamiz-ready-site.zip"');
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
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const rawRepo = typeof body.repo === 'string' ? body.repo.trim() : '';

    if (!token) {
      return res.status(400).json({ error: 'من فضلك الصق كود الربط (GitHub Token) أولاً.' });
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
            description: 'mamiz Parenting & Kids Safety App',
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
              message: 'Initialize mamiz repository',
              content: Buffer.from('# mamiz\n\nSmart Parenting & Child Safety Platform.\n', 'utf8').toString('base64'),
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

      const entries = collectProjectSourceFiles(projectRoot);
      const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

      const BATCH_SIZE = 8;
      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const batch = entries.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.all(
          batch.map(async (entry) => {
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
              throw new Error(
                `فشل رفع الملف ${entry.name}: ${blobRes.message || blobRes.status}`
              );
            }
            return {
              path: entry.name,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: blobRes.data.sha,
            };
          })
        );
        treeItems.push(...batchResults);
      }

      const treeRes = await githubApi<{ sha?: string }>(
        `/repos/${owner}/${repoName}/git/trees`,
        token,
        {
          method: 'POST',
          body: { tree: treeItems },
        }
      );

      if (!treeRes.ok || !treeRes.data?.sha) {
        return res.status(500).json({
          error: `تعذر تجميع ملفات المشروع في GitHub (${treeRes.message || treeRes.status}).`,
        });
      }

      const commitRes = await githubApi<{ sha?: string }>(
        `/repos/${owner}/${repoName}/git/commits`,
        token,
        {
          method: 'POST',
          body: {
            message: 'Deploy mamiz app from mobile',
            tree: treeRes.data.sha,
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
        return res.status(500).json({
          error: `تعذر تحديث الفرع الرئيسي ${defaultBranch} (${updateRefRes.message || updateRefRes.status}).`,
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
