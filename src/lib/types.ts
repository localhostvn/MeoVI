export type JobStatus =
  | 'queued'
  | 'preparing'
  | 'ready_to_render'
  | 'rendering'
  | 'done'
  | 'failed';

export type InputMode = 'url' | 'topic' | 'text';
export type LengthTier = 's30' | 's60' | 's90';
export type AspectRatio = '9:16' | '16:9' | '1:1' | '3:4';
export type OutputLang = 'vi' | 'en' | 'de' | 'hi';
export type SfxLevel = 'off' | 'light' | 'normal' | 'strong';
export type PlanId = 'free' | 'standard' | 'pro' | 'advanced';

export type ThemeId =
  | 'auto'
  | 'light_press'
  | 'dark_tech'
  | 'warm_paper'
  | 'dark_electric'
  | 'light_mint'
  | 'dark_ocean'
  | 'dark_ember'
  | 'dark_emerald';

export type ResolvedThemeId = Exclude<ThemeId, 'auto'>;

export type HookLayoutId =
  | 'breaking_news'
  | 'blur_frame'
  | 'tv_lower_third'
  | 'rounded_card'
  | 'magazine_cover'
  | 'cinematic';

export type FooterEdgeId = 'straight' | 'curve' | 'wave' | 'slant' | 'zigzag';

export type SubtitleStyleId =
  | 'auto'
  | 'karaoke_pop'
  | 'news_box'
  | 'minimal_clean'
  | 'bold_stroke';

export type SceneType =
  | 'hook'
  | 'photo_scene'
  | 'article_highlight'
  | 'key_figure'
  | 'chart'
  | 'bullet_list'
  | 'timeline'
  | 'compare'
  | 'outro';

export interface WordTiming {
  word: string;
  startSec: number;
  endSec: number;
}

export interface ChartDatum {
  label: string;
  value: number;
  unit?: string;
}

export interface TimelineItem {
  date: string;
  text: string;
}

export interface ComparePair {
  leftTitle: string;
  leftValue: string;
  rightTitle: string;
  rightValue: string;
}

export interface SceneSpec {
  id: string;
  type: SceneType;
  label: string;
  narration: string;
  ttsText: string;
  durationSec: number;
  startSec: number;
  endSec: number;
  headline?: string;
  subheadline?: string;
  imageUrl?: string;
  imageCaption?: string;
  highlightSentence?: string;
  sourceDomain?: string;
  keyNumber?: string;
  keyNumberLabel?: string;
  keyNumberContext?: string;
  bullets?: string[];
  chartData?: ChartDatum[];
  timeline?: TimelineItem[];
  compare?: ComparePair;
  sfx?: 'whoosh' | 'pop' | 'hit' | 'none';
  wordTimings: WordTiming[];
  audioUrl?: string;
  entityVerified?: boolean;
}

export interface FactCheckEntry {
  claim: string;
  verified: boolean;
  sourceSnippet?: string;
}

export interface GuardrailReport {
  factCheckPassed: boolean;
  entityCheckPassed: boolean;
  checkedClaims: FactCheckEntry[];
  pronunciationApplied: Array<{ from: string; to: string }>;
  notes: string[];
}

export interface Storyboard {
  title: string;
  summary: string;
  sourceDomain: string;
  sourceUrl?: string;
  themeId: ResolvedThemeId;
  hookLayout: HookLayoutId;
  subtitleStyle: Exclude<SubtitleStyleId, 'auto'>;
  aspectRatio: AspectRatio;
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  watermarked: boolean;
  brandName: string;
  brandAccent: string;
  brandLogoUrl?: string;
  footerEdge: FooterEdgeId;
  bgmId: string;
  bgmVolume: number;
  sfxLevel: SfxLevel;
  voiceId: string;
  voiceProvider: string;
  aiEngine: string;
  scenes: SceneSpec[];
  guardrails: GuardrailReport;
}

export interface JobConfig {
  inputMode: InputMode;
  sourceUrl?: string;
  rawInput: string;
  lengthTier: LengthTier;
  aspectRatio: AspectRatio;
  outputLang: OutputLang;
  reviewBeforeRender: boolean;
  themeId: ThemeId;
  voiceId: string;
  bgmId: string;
  subtitleStyleId: SubtitleStyleId;
  sfxLevel: SfxLevel;
  webImageSearch: boolean;
  customBrief?: string;
  uploadedImages: string[];
  enabledTools: string[];
}

export interface JobLogEntry {
  at: string;
  step: JobStatus;
  message: string;
}

export interface JobRecord {
  id: string;
  title: string;
  status: JobStatus;
  progress: number;
  progressMessage: string;
  config: JobConfig;
  scrapedArticle?: {
    title: string;
    domain: string;
    url?: string;
    publishedAt?: string;
    paragraphs: string[];
    images: string[];
  };
  storyboard?: Storyboard;
  outputVideoPath?: string;
  outputVideoUrl?: string;
  durationSec?: number;
  watermarked: boolean;
  resolutionLabel: string;
  creditsSpent: number;
  isFavorite: boolean;
  feedback?: 'publishable' | 'needs_work';
  error?: string;
  logs: JobLogEntry[];
  createdAt: string;
  updatedAt: string;
  readyAt?: string;
}

export interface PronunciationRule {
  id: string;
  written: string;
  spoken: string;
  caseSensitive: boolean;
  enabled: boolean;
}

export interface BrandKitConfig {
  channelName: string;
  accentColor: string;
  logoDataUrl?: string;
  hookLayout: HookLayoutId;
  footerEdge: FooterEdgeId;
  footerSurface: 'solid' | 'gradient' | 'glass';
  showCornerWatermark: boolean;
}

export interface DailyAutoVideoConfig {
  enabled: boolean;
  topic: 'breaking' | 'tech' | 'finance' | 'sports';
  hourLocal: number;
}

export interface ApiKeysConfig {
  geminiApiKey?: string;
  openaiApiKey?: string;
  elevenLabsApiKey?: string;
}

export interface WorkspaceConfig {
  defaultVoiceId: string;
  defaultBgmId: string;
  bgmVolume: number; // 0 to 1
  defaultSfxLevel: SfxLevel;
  systemPrompt: string;
  pronunciationRules: PronunciationRule[];
  enabledTools: string[];
  brandKit: BrandKitConfig;
  dailyAutoVideo: DailyAutoVideoConfig;
  apiKeys: ApiKeysConfig;
  uiLang: OutputLang;
}

export interface CreditTransaction {
  id: string;
  delta: number;
  reason: string;
  jobId?: string;
  createdAt: string;
}

export interface AccountState {
  plan: PlanId;
  credits: number;
  planExpiresAt: string;
  firstPurchaseOfferEndsAt: string;
  transactions: CreditTransaction[];
}

export interface TrendingArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  category: 'breaking' | 'tech' | 'finance' | 'sports';
  publishedLabel: string;
  imageUrl: string;
  summary: string;
}
