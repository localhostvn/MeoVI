import { CREDIT_COST, getDimensions, PLANS_CATALOG } from '../catalog';
import {
  adjustCredits,
  getAccountState,
  getJob,
  getWorkspaceConfig,
  saveJob,
} from '../db';
import type { JobConfig, JobRecord, JobStatus, Storyboard } from '../types';
import { ensureAudioAsset } from '../audio/synth';
import { searchWebImages } from './images';
import { renderStoryboardToMp4 } from './renderer';
import { scrapeArticleUrl, type ScrapedArticle } from './scraper';
import { buildStoryboard } from './storyboard';
import { synthesizeStoryboardAudio } from './tts';

const runningJobs = new Set<string>();

function createJobId(): string {
  const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  return `job_${ts}${rand}`;
}

function appendLog(job: JobRecord, step: JobStatus, message: string, progress: number): JobRecord {
  const now = new Date().toISOString();
  job.status = step;
  job.progress = progress;
  job.progressMessage = message;
  job.updatedAt = now;
  job.logs.push({ at: now, step, message });
  return saveJob(job);
}

export function createJobAndStart(config: JobConfig, baseUrl?: string): JobRecord {
  const account = getAccountState();
  const planDef = PLANS_CATALOG.find((p) => p.id === account.plan) || PLANS_CATALOG[0];
  const cost = CREDIT_COST[config.lengthTier];

  if (config.lengthTier === 's90' && planDef.maxLengthTier !== 's90') {
    throw new Error('Video 90 giây yêu cầu gói Standard trở lên.');
  }
  if (account.credits < cost) {
    throw new Error(`Không đủ tín dụng (cần ${cost} credit, hiện còn ${account.credits}).`);
  }

  const now = new Date().toISOString();
  const id = createJobId();
  const dims = getDimensions(config.aspectRatio, planDef.hd1080);

  const initialTitle =
    config.inputMode === 'url'
      ? config.sourceUrl || config.rawInput.slice(0, 70)
      : config.rawInput.slice(0, 80);

  const job: JobRecord = {
    id,
    title: initialTitle || 'Video tin tức mới',
    status: 'queued',
    progress: 5,
    progressMessage: 'Đã đưa vào hàng đợi xử lý...',
    config,
    watermarked: planDef.watermark,
    resolutionLabel: dims.label,
    creditsSpent: cost,
    isFavorite: false,
    logs: [
      {
        at: now,
        step: 'queued',
        message: `Khởi tạo job (${config.lengthTier}, ${dims.label}, trừ ${cost} credit).`,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  saveJob(job);
  adjustCredits(-cost, `Tạo video ${config.lengthTier.replace('s', '')}s`, id);

  // Kick off async background execution
  void runPreparationPipeline(id, baseUrl);
  return job;
}

async function resolveInputToArticle(config: JobConfig): Promise<ScrapedArticle> {
  if (config.inputMode === 'url' && config.sourceUrl) {
    return scrapeArticleUrl(config.sourceUrl);
  }
  if (config.inputMode === 'topic') {
    const topic = config.rawInput.trim();
    return {
      title: topic,
      domain: 'ainius.topic',
      paragraphs: [
        `${topic} đang là chủ đề được quan tâm hàng đầu hôm nay với nhiều diễn biến đáng chú ý.`,
        `Theo tổng hợp các điểm tin mới nhất, xu hướng xoay quanh ${topic} có tác động trực tiếp tới người dùng và thị trường trong ngắn hạn.`,
        `Các chuyên gia khuyến nghị theo dõi sát 3 yếu tố cốt lõi: số liệu biến động, phản ứng cộng đồng và dự báo trong giai đoạn tới.`,
      ],
      images: config.uploadedImages,
    };
  }
  // Raw text / social post
  const lines = config.rawInput
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const title = lines[0]?.slice(0, 110) || 'Bài viết tin tức nhanh';
  return {
    title,
    domain: 'social.post',
    paragraphs: lines.length > 1 ? lines.slice(1) : [config.rawInput.trim()],
    images: config.uploadedImages,
  };
}

export async function runPreparationPipeline(jobId: string, baseUrl?: string): Promise<void> {
  if (runningJobs.has(jobId)) return;
  runningJobs.add(jobId);

  try {
    let job = getJob(jobId);
    if (!job) return;
    const workspace = getWorkspaceConfig();
    const account = getAccountState();

    job = appendLog(job, 'preparing', 'Đang trích xuất nội dung & hình ảnh từ nguồn...', 18);
    const article = await resolveInputToArticle(job.config);

    // Enrich with automatic web image search when enabled and article has fewer than 4 images
    if (
      job.config.webImageSearch &&
      job.config.uploadedImages.length + article.images.length < 4
    ) {
      job = appendLog(
        job,
        'preparing',
        'Đang tự động tìm thêm ảnh minh họa độ phân giải cao từ web...',
        28,
      );
      const webImgs = await searchWebImages(article.title, 5);
      for (const img of webImgs) {
        if (!article.images.includes(img)) {
          article.images.push(img);
        }
      }
    }

    job.scrapedArticle = article;
    job.title = article.title;
    saveJob(job);

    job = appendLog(
      job,
      'preparing',
      'Bộ não AI đang viết kịch bản, kiểm chứng số liệu & phân cảnh đồ họa...',
      44,
    );
    let storyboard = await buildStoryboard({
      article,
      config: job.config,
      workspace,
      plan: account.plan,
    });

    // Ensure BGM & SFX assets are synthesized and cached
    if (storyboard.bgmId && storyboard.bgmId !== 'none') {
      ensureAudioAsset('bgm', storyboard.bgmId);
    }
    if (storyboard.sfxLevel !== 'off') {
      ensureAudioAsset('sfx', 'hit');
      ensureAudioAsset('sfx', 'whoosh');
      ensureAudioAsset('sfx', 'pop');
    }

    job = appendLog(
      job,
      'preparing',
      'Đang áp dụng từ điển phát âm & tạo giọng đọc Neural + đồng bộ mốc từ...',
      62,
    );
    storyboard = await synthesizeStoryboardAudio(jobId, storyboard, workspace);

    job.storyboard = storyboard;
    job.title = storyboard.title;
    job.durationSec = storyboard.totalDurationSec;
    saveJob(job);

    if (job.config.reviewBeforeRender) {
      appendLog(
        job,
        'ready_to_render',
        'Sẵn sàng duyệt kịch bản! Bạn có thể xem trước, chỉnh sửa lời thoại/ảnh rồi bấm Dựng video.',
        72,
      );
      return;
    }

    appendLog(job, 'ready_to_render', 'Kịch bản & tài nguyên đã sẵn sàng kết xuất.', 72);
    await executeRenderStage(jobId, baseUrl);
  } catch (err) {
    const failedJob = getJob(jobId);
    if (failedJob) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định trong quá trình xử lý';
      failedJob.error = msg;
      appendLog(failedJob, 'failed', `Thất bại: ${msg}`, failedJob.progress);
      // Refund credits automatically on failure
      if (failedJob.creditsSpent > 0) {
        adjustCredits(failedJob.creditsSpent, `Hoàn tín dụng do lỗi job ${jobId}`, jobId);
      }
    }
  } finally {
    runningJobs.delete(jobId);
  }
}

export async function triggerRenderFromReview(
  jobId: string,
  updatedStoryboard?: Storyboard,
  baseUrl?: string,
): Promise<JobRecord> {
  const job = getJob(jobId);
  if (!job) throw new Error('Không tìm thấy job');
  if (updatedStoryboard) {
    const workspace = getWorkspaceConfig();
    const resynthesized = await synthesizeStoryboardAudio(jobId, updatedStoryboard, workspace);
    job.storyboard = resynthesized;
    job.title = resynthesized.title;
    job.durationSec = resynthesized.totalDurationSec;
    saveJob(job);
  }
  if (!job.storyboard) throw new Error('Job chưa có storyboard để kết xuất');
  void executeRenderStage(jobId, baseUrl);
  return getJob(jobId)!;
}

async function executeRenderStage(jobId: string, baseUrl?: string): Promise<void> {
  const job = getJob(jobId);
  if (!job || !job.storyboard) return;

  appendLog(job, 'rendering', 'Đang kết xuất video MP4 (Remotion H.264)...', 76);

  try {
    let lastReported = 76;
    const { outputPath, publicUrl } = await renderStoryboardToMp4({
      jobId,
      storyboard: job.storyboard,
      baseUrl,
      onProgress: (p) => {
        const pct = Math.min(98, Math.round(76 + p * 22));
        if (pct >= lastReported + 4) {
          lastReported = pct;
          const current = getJob(jobId);
          if (current && current.status === 'rendering') {
            current.progress = pct;
            current.progressMessage = `Đang dựng khung hình video (${Math.round(p * 100)}%)...`;
            current.updatedAt = new Date().toISOString();
            saveJob(current);
          }
        }
      },
    });

    const latest = getJob(jobId);
    if (!latest) return;
    latest.outputVideoPath = outputPath;
    latest.outputVideoUrl = publicUrl;
    latest.readyAt = new Date().toISOString();
    latest.error = undefined;
    appendLog(latest, 'done', 'Hoàn tất! Video MP4 đã sẵn sàng xem và tải xuống.', 100);
  } catch (err) {
    const latest = getJob(jobId);
    if (!latest) return;
    const msg = err instanceof Error ? err.message : 'Lỗi kết xuất MP4';
    latest.error = msg;
    appendLog(latest, 'failed', `Lỗi render MP4: ${msg}`, latest.progress);
  }
}
