import {
  getDimensions,
  LENGTH_SECONDS,
} from '../catalog';
import type {
  JobConfig,
  PlanId,
  ResolvedThemeId,
  SceneSpec,
  Storyboard,
  SubtitleStyleId,
  WorkspaceConfig,
} from '../types';
import { runGuardrails } from './guardrails';
import { toProxiedImageUrl } from './images';
import type { ScrapedArticle } from './scraper';

function pickAutoBgm(text: string): string {
  const lower = text.toLowerCase();
  if (/(ai|công nghệ|chip|phần mềm|iphone|startup|tech|robot)/i.test(lower)) {
    return 'tech_minimal';
  }
  if (/(vàng|chứng khoán|tài chính|ngân hàng|lãi suất|kinh tế|usd|bất động sản|gdp)/i.test(lower)) {
    return 'finance_focus';
  }
  if (/(rapper|showbiz|ca sĩ|diễn viên|cưới|lấy vợ|phim|nhạc|giải trí|tiktok)/i.test(lower)) {
    return 'showbiz_upbeat';
  }
  if (/(đời sống|gia đình|câu chuyện|nhân văn|hành trình|sức khỏe)/i.test(lower)) {
    return 'story_warm';
  }
  return 'news_pulse';
}

function pickAutoTheme(text: string): ResolvedThemeId {
  const lower = text.toLowerCase();
  if (/(ai|công nghệ|chip|phần mềm|iphone|startup|tech|robot)/i.test(lower)) {
    return 'dark_tech';
  }
  if (/(vàng|chứng khoán|tài chính|ngân hàng|lãi suất|kinh tế|usd|bất động sản|gdp)/i.test(lower)) {
    return 'dark_emerald';
  }
  if (/(rapper|showbiz|ca sĩ|diễn viên|cưới|lấy vợ|phim|nhạc|giải trí|tiktok)/i.test(lower)) {
    return 'dark_electric';
  }
  if (/(bóng đá|thể thao|cầu thủ|tuyển|vđv|world cup|giải đấu|hagl)/i.test(lower)) {
    return 'dark_ember';
  }
  if (/(sức khỏe|bác sĩ|bệnh viện|dinh dưỡng|giáo dục|đại học|học sinh)/i.test(lower)) {
    return 'light_mint';
  }
  if (/(quốc tế|mỹ|trung quốc|châu âu|khoa học|vũ trụ|biển)/i.test(lower)) {
    return 'dark_ocean';
  }
  return 'light_press';
}

function estimateWordTimings(narration: string, startSec: number, durationSec: number) {
  const words = narration
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return [];
  const totalWeight = words.reduce((acc, w) => acc + Math.max(2, w.length), 0);
  let cursor = startSec;
  return words.map((word) => {
    const share = (Math.max(2, word.length) / totalWeight) * durationSec;
    const wStart = Number(cursor.toFixed(3));
    const wEnd = Number((cursor + share).toFixed(3));
    cursor += share;
    return { word, startSec: wStart, endSec: wEnd };
  });
}

function extractHeroNumber(text: string): { number: string; label: string; context: string } | null {
  const match = text.match(/(\d+(?:[.,]\d+)?\s*(?:%|triệu|tỷ|nghìn|ngàn|tỉ|lượng|cầu thủ|xe|năm|giờ|ngày))/i);
  if (!match) return null;
  const idx = match.index || 0;
  const snippet = text.slice(Math.max(0, idx - 35), Math.min(text.length, idx + 70)).trim();
  return {
    number: match[1].trim(),
    label: 'CON SỐ ĐÁNG CHÚ Ý',
    context: snippet,
  };
}

function splitSentences(paragraphs: string[]): string[] {
  const joined = paragraphs.join(' ');
  const parts = joined
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);
  return parts;
}

function truncateSentence(s: string, maxWords: number): string {
  const words = s.trim().split(/\s+/);
  if (words.length <= maxWords) return s.trim();
  return `${words.slice(0, maxWords).join(' ')}...`;
}

interface LlmSceneDraft {
  type: SceneSpec['type'];
  label: string;
  narration: string;
  headline?: string;
  subheadline?: string;
  highlightSentence?: string;
  keyNumber?: string;
  keyNumberLabel?: string;
  keyNumberContext?: string;
  bullets?: string[];
  chartData?: Array<{ label: string; value: number; unit?: string }>;
  timeline?: Array<{ date: string; text: string }>;
  compare?: {
    leftTitle: string;
    leftValue: string;
    rightTitle: string;
    rightValue: string;
  };
  imageIndex?: number;
}

async function generateScenesWithLlm(params: {
  article: ScrapedArticle;
  config: JobConfig;
  workspace: WorkspaceConfig;
  targetSec: number;
}): Promise<{ title: string; summary: string; scenes: LlmSceneDraft[]; engine: string } | null> {
  const geminiKey = params.workspace.apiKeys.geminiApiKey || process.env.GEMINI_API_KEY;
  const openaiKey = params.workspace.apiKeys.openaiApiKey || process.env.OPENAI_API_KEY;
  if (!geminiKey && !openaiKey) return null;

  const sceneCount = params.targetSec <= 35 ? 5 : params.targetSec <= 65 ? 7 : 9;
  const wordBudget = Math.round(params.targetSec * 3.1);

  const systemInstruction = [
    'Bạn là đạo diễn & biên tập viên video tin tức ngắn (TikTok/Reels/Shorts) chuẩn báo chí.',
    `Hãy chuyển nội dung đầu vào thành kịch bản JSON có đúng ${sceneCount} cảnh, tổng khoảng ${wordBudget} từ tiếng ${params.config.outputLang === 'en' ? 'Anh' : 'Việt'}.`,
    'Chỉ sử dụng thông tin và số liệu có thật trong nguồn (không bịa đặt).',
    'Cảnh đầu tiên PHẢI có type "hook". Cảnh cuối cùng PHẢI có type "outro".',
    'Các cảnh ở giữa linh hoạt chọn từ: "photo_scene", "article_highlight", "key_figure", "bullet_list", "chart", "timeline", "compare".',
    params.workspace.systemPrompt ? `Lời dặn phong cách của kênh: ${params.workspace.systemPrompt}` : '',
    params.config.customBrief ? `Yêu cầu riêng cho bài này: ${params.config.customBrief}` : '',
    'Trả về DUY NHẤT JSON hợp lệ theo schema: {"title":"...","summary":"...","scenes":[{"type":"hook","label":"Mở đầu","narration":"...","headline":"...","subheadline":"...","highlightSentence":"...","keyNumber":"...","keyNumberLabel":"...","keyNumberContext":"...","bullets":["..."],"chartData":[{"label":"...","value":10,"unit":"%"}],"imageIndex":0}]}',
  ]
    .filter(Boolean)
    .join('\n');

  const userPrompt = [
    `Tiêu đề nguồn: ${params.article.title}`,
    `Nguồn: ${params.article.domain}`,
    `Số lượng ảnh sẵn có: ${params.article.images.length} (dùng imageIndex từ 0 đến ${Math.max(0, params.article.images.length - 1)})`,
    'Nội dung bài viết:',
    params.article.paragraphs.slice(0, 12).join('\n\n'),
  ].join('\n');

  try {
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.5,
            },
          }),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            title?: string;
            summary?: string;
            scenes?: LlmSceneDraft[];
          };
          if (parsed.scenes && parsed.scenes.length >= 3) {
            return {
              title: parsed.title || params.article.title,
              summary: parsed.summary || params.article.paragraphs[0] || '',
              scenes: parsed.scenes,
              engine: `Gemini (${model})`,
            };
          }
        }
      }
    }

    if (openaiKey) {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: 'json_object' },
          temperature: 0.5,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawText = data.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            title?: string;
            summary?: string;
            scenes?: LlmSceneDraft[];
          };
          if (parsed.scenes && parsed.scenes.length >= 3) {
            return {
              title: parsed.title || params.article.title,
              summary: parsed.summary || params.article.paragraphs[0] || '',
              scenes: parsed.scenes,
              engine: `OpenAI (${model})`,
            };
          }
        }
      }
    }
  } catch {
    // Fallback cleanly to built-in journalistic director
  }
  return null;
}

function buildDeterministicDrafts(
  article: ScrapedArticle,
  config: JobConfig,
  targetSec: number,
): LlmSceneDraft[] {
  const sentences = splitSentences(article.paragraphs);
  const fullText = `${article.title}. ${article.paragraphs.join(' ')}`;
  const hero = extractHeroNumber(fullText);
  const tools = new Set(config.enabledTools);

  const hookSentence =
    sentences[0]
      ? truncateSentence(sentences[0], 20)
      : `${article.title} đang trở thành tâm điểm chú ý mới nhất hôm nay.`;

  const drafts: LlmSceneDraft[] = [
    {
      type: 'hook',
      label: 'Mở đầu (Hook)',
      headline: article.title,
      subheadline: `Nguồn: ${article.domain.toUpperCase()}`,
      narration: hookSentence,
      imageIndex: 0,
    },
  ];

  // Scene 2: Article highlight (signature ainius effect!)
  const highlightSrc = sentences[1] || sentences[0] || article.title;
  if (tools.has('article_highlight')) {
    drafts.push({
      type: 'article_highlight',
      label: 'Tô chữ trong bài',
      headline: article.title,
      highlightSentence: truncateSentence(highlightSrc, 22),
      narration: truncateSentence(highlightSrc, 22),
      imageIndex: 1,
    });
  } else {
    drafts.push({
      type: 'photo_scene',
      label: 'Diễn biến chính',
      headline: 'Diễn biến đáng chú ý',
      narration: truncateSentence(highlightSrc, 22),
      imageIndex: 1,
    });
  }

  // Scene 3: Key Figure or Photo Scene
  if (hero && tools.has('key_figure')) {
    drafts.push({
      type: 'key_figure',
      label: 'Con số nổi bật',
      keyNumber: hero.number,
      keyNumberLabel: hero.label,
      keyNumberContext: truncateSentence(hero.context, 18),
      narration: `Đáng chú ý nhất là con số ${hero.number}. ${truncateSentence(sentences[2] || hero.context, 18)}`,
      imageIndex: 2,
    });
  } else {
    drafts.push({
      type: 'photo_scene',
      label: 'Chi tiết sự việc',
      headline: 'Góc nhìn cận cảnh',
      narration: truncateSentence(
        sentences[2] ||
          'Sự việc nhanh chóng thu hút hàng nghìn lượt quan tâm và bình luận trái chiều trên các nền tảng mạng xã hội.',
        22,
      ),
      imageIndex: 2,
    });
  }

  // Scene 4: Bullet list / Summary points (if 30s+)
  if (tools.has('bullet_list')) {
    const bulletItems = [
      truncateSentence(sentences[0] || article.title, 10),
      truncateSentence(sentences[1] || 'Tác động trực tiếp đến cộng đồng & thị trường', 10),
      truncateSentence(sentences[2] || 'Nhiều diễn biến mới tiếp tục được cập nhật', 10),
    ];
    drafts.push({
      type: 'bullet_list',
      label: 'Tóm tắt nhanh',
      headline: '3 điểm cốt lõi cần nắm',
      bullets: bulletItems,
      narration: `Tóm gọn lại có 3 điểm chính: thứ nhất, ${bulletItems[0]}; thứ hai, ${bulletItems[1]}; và thứ ba, ${bulletItems[2]}.`,
      imageIndex: 0,
    });
  }

  // Extra scenes for 60s & 90s tiers
  if (targetSec >= 55) {
    drafts.push({
      type: tools.has('compare_cards') ? 'compare' : 'photo_scene',
      label: 'Góc nhìn đối chiếu',
      headline: 'Hai luồng ý kiến nổi bật',
      compare: {
        leftTitle: 'Kỳ vọng tích cực',
        leftValue: 'Tạo bước ngoặt mới & tăng tốc đổi mới',
        rightTitle: 'Điểm cần lưu ý',
        rightValue: 'Cần theo dõi sát tác động thực tế',
      },
      narration: truncateSentence(
        sentences[3] ||
          'Dư luận hiện chia thành hai luồng quan điểm rõ rệt: một bên đánh giá cao tính đột phá, bên còn lại giữ tâm lý thận trọng chờ kết quả thực tế.',
        26,
      ),
      imageIndex: 3,
    });

    if (tools.has('timeline')) {
      drafts.push({
        type: 'timeline',
        label: 'Dòng thời gian',
        headline: 'Diễn biến chính',
        timeline: [
          { date: 'Khởi phát', text: truncateSentence(article.title, 9) },
          { date: 'Hiện tại', text: truncateSentence(sentences[1] || 'Thông tin bùng nổ trên truyền thông', 9) },
          { date: 'Tiếp theo', text: 'Chờ động thái chính thức tiếp theo' },
        ],
        narration: truncateSentence(
          sentences[4] ||
            'Từ lúc thông tin xuất hiện cho đến nay, câu chuyện đã liên tục leo top tìm kiếm và dự kiến còn nhiều tình tiết mới trong những ngày tới.',
          24,
        ),
      });
    }
  }

  if (targetSec >= 85) {
    drafts.push({
      type: 'chart',
      label: 'Biểu đồ mức độ quan tâm',
      headline: 'Chỉ số quan tâm theo giai đoạn',
      chartData: [
        { label: 'Trước đó', value: 32, unit: '%' },
        { label: 'Công bố', value: 74, unit: '%' },
        { label: 'Hiện tại', value: 96, unit: '%' },
      ],
      narration: truncateSentence(
        sentences[5] ||
          'Mức độ thảo luận tăng vọt ngay sau khi thông tin được công bố, cho thấy sức nóng rất lớn của chủ đề này với độc giả.',
        24,
      ),
    });
  }

  // Final Outro scene
  drafts.push({
    type: 'outro',
    label: 'Kết & Gợi thảo luận',
    headline: 'Bạn nghĩ sao về câu chuyện này?',
    subheadline: 'Để lại bình luận và theo dõi kênh để cập nhật tin nhanh mỗi ngày',
    narration: 'Còn bạn nghĩ sao về câu chuyện này? Hãy để lại bình luận bên dưới và nhấn theo dõi để không bỏ lỡ bản tin tiếp theo nhé!',
  });

  return drafts;
}

export async function buildStoryboard(params: {
  article: ScrapedArticle;
  config: JobConfig;
  workspace: WorkspaceConfig;
  plan: PlanId;
}): Promise<Storyboard> {
  const { article, config, workspace, plan } = params;
  const targetSec = LENGTH_SECONDS[config.lengthTier];
  const isHd1080 = plan !== 'free';
  const watermarked = plan === 'free';
  const dims = getDimensions(config.aspectRatio, isHd1080);

  const combinedText = `${article.title}\n${article.paragraphs.join('\n')}`;
  const themeId: ResolvedThemeId =
    config.themeId === 'auto' ? pickAutoTheme(combinedText) : config.themeId;

  const subtitleStyle: Exclude<SubtitleStyleId, 'auto'> =
    config.subtitleStyleId === 'auto' ? 'karaoke_pop' : config.subtitleStyleId;

  const llmResult = await generateScenesWithLlm({
    article,
    config,
    workspace,
    targetSec,
  });

  const drafts =
    llmResult?.scenes || buildDeterministicDrafts(article, config, targetSec);

  const allImages = [
    ...config.uploadedImages,
    ...article.images,
  ]
    .filter(Boolean)
    .map((u) => toProxiedImageUrl(u));

  // Distribute timing across scenes proportional to narration word count
  const wordCounts = drafts.map((d) => Math.max(8, d.narration.split(/\s+/).length));
  const totalWords = wordCounts.reduce((a, b) => a + b, 0);

  let cursor = 0;
  const rawScenes: SceneSpec[] = drafts.map((draft, idx) => {
    const rawDuration = Math.max(3.2, (wordCounts[idx] / totalWords) * targetSec);
    const durationSec = Number(rawDuration.toFixed(2));
    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + durationSec).toFixed(2));
    cursor += durationSec;

    const pickedImg =
      allImages.length > 0
        ? allImages[(draft.imageIndex ?? idx) % allImages.length]
        : undefined;

    return {
      id: `scene_${idx + 1}`,
      type: draft.type,
      label: draft.label || `Cảnh ${idx + 1}`,
      narration: draft.narration,
      ttsText: draft.narration,
      durationSec,
      startSec,
      endSec,
      headline: draft.headline,
      subheadline: draft.subheadline,
      imageUrl: pickedImg,
      highlightSentence: draft.highlightSentence,
      sourceDomain: article.domain,
      keyNumber: draft.keyNumber,
      keyNumberLabel: draft.keyNumberLabel,
      keyNumberContext: draft.keyNumberContext,
      bullets: draft.bullets,
      chartData: draft.chartData,
      timeline: draft.timeline,
      compare: draft.compare,
      sfx: idx === 0 ? 'hit' : draft.type === 'key_figure' || draft.type === 'chart' ? 'pop' : 'whoosh',
      wordTimings: estimateWordTimings(draft.narration, 0, durationSec),
    };
  });

  const { scenes: checkedScenes, report } = runGuardrails(
    rawScenes,
    combinedText,
    workspace.pronunciationRules,
  );

  const totalDurationSec = Number(
    checkedScenes.reduce((acc, s) => acc + s.durationSec, 0).toFixed(2),
  );

  return {
    title: llmResult?.title || article.title,
    summary: llmResult?.summary || article.paragraphs[0] || article.title,
    sourceDomain: article.domain,
    sourceUrl: article.url,
    themeId,
    hookLayout: workspace.brandKit.hookLayout || 'breaking_news',
    subtitleStyle,
    aspectRatio: config.aspectRatio,
    fps: 30,
    width: dims.width,
    height: dims.height,
    totalDurationSec,
    watermarked,
    brandName: workspace.brandKit.channelName || 'AINIUS STUDIO',
    brandAccent: workspace.brandKit.accentColor || '#38bdf8',
    brandLogoUrl: workspace.brandKit.logoDataUrl,
    footerEdge: workspace.brandKit.footerEdge || 'straight',
    bgmId: config.bgmId === 'auto' ? pickAutoBgm(combinedText) : config.bgmId,
    bgmVolume: workspace.bgmVolume,
    sfxLevel: config.sfxLevel,
    voiceId: config.voiceId === 'auto' ? 'vi_hoaimy' : config.voiceId,
    voiceProvider: 'pending',
    aiEngine: llmResult?.engine || 'Ainius Journalistic Engine (Built-in)',
    scenes: checkedScenes,
    guardrails: report,
  };
}
