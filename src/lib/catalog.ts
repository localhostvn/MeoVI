import type {
  AspectRatio,
  FooterEdgeId,
  HookLayoutId,
  LengthTier,
  PlanId,
  PronunciationRule,
  ResolvedThemeId,
  SubtitleStyleId,
} from './types';

export interface ThemePalette {
  id: ResolvedThemeId;
  name: string;
  tag: string;
  bg: string;
  bgSecondary: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  highlight: string;
  isDark: boolean;
}

export const VIDEO_THEMES: Record<ResolvedThemeId, ThemePalette> = {
  dark_tech: {
    id: 'dark_tech',
    name: 'Tối – Công nghệ',
    tag: 'Công nghệ / Tin nhanh',
    bg: '#090d16',
    bgSecondary: '#111827',
    surface: 'rgba(17, 24, 39, 0.88)',
    border: 'rgba(56, 189, 248, 0.28)',
    text: '#f8fafc',
    muted: '#94a3b8',
    accent: '#38bdf8',
    accentText: '#082f49',
    highlight: '#fde047',
    isDark: true,
  },
  light_press: {
    id: 'light_press',
    name: 'Sáng – Báo chí',
    tag: 'Thời sự / Kinh tế',
    bg: '#f8fafc',
    bgSecondary: '#e2e8f0',
    surface: 'rgba(255, 255, 255, 0.94)',
    border: 'rgba(15, 23, 42, 0.12)',
    text: '#0f172a',
    muted: '#475569',
    accent: '#dc2626',
    accentText: '#ffffff',
    highlight: '#fef08a',
    isDark: false,
  },
  warm_paper: {
    id: 'warm_paper',
    name: 'Giấy – Ấm',
    tag: 'Đời sống / Phân tích',
    bg: '#f5efe6',
    bgSecondary: '#eadfce',
    surface: 'rgba(255, 251, 245, 0.94)',
    border: 'rgba(120, 53, 15, 0.16)',
    text: '#1c1917',
    muted: '#57534e',
    accent: '#d97706',
    accentText: '#ffffff',
    highlight: '#fde68a',
    isDark: false,
  },
  dark_electric: {
    id: 'dark_electric',
    name: 'Tối – Tím điện',
    tag: 'Showbiz / Giải trí',
    bg: '#0d0718',
    bgSecondary: '#1b1033',
    surface: 'rgba(29, 17, 54, 0.9)',
    border: 'rgba(192, 132, 252, 0.35)',
    text: '#faf5ff',
    muted: '#c4b5fd',
    accent: '#a855f7',
    accentText: '#ffffff',
    highlight: '#f472b6',
    isDark: true,
  },
  light_mint: {
    id: 'light_mint',
    name: 'Sáng – Bạc hà',
    tag: 'Sức khỏe / Giáo dục',
    bg: '#ecfdf5',
    bgSecondary: '#d1fae5',
    surface: 'rgba(255, 255, 255, 0.92)',
    border: 'rgba(16, 185, 129, 0.25)',
    text: '#064e3b',
    muted: '#047857',
    accent: '#10b981',
    accentText: '#ffffff',
    highlight: '#a7f3d0',
    isDark: false,
  },
  dark_ocean: {
    id: 'dark_ocean',
    name: 'Tối – Đại dương',
    tag: 'Quốc tế / Khoa học',
    bg: '#041221',
    bgSecondary: '#0a2540',
    surface: 'rgba(10, 37, 64, 0.9)',
    border: 'rgba(14, 165, 233, 0.32)',
    text: '#f0f9ff',
    muted: '#7dd3fc',
    accent: '#0ea5e9',
    accentText: '#ffffff',
    highlight: '#38bdf8',
    isDark: true,
  },
  dark_ember: {
    id: 'dark_ember',
    name: 'Tối – Than hồng',
    tag: 'Thể thao / Nóng',
    bg: '#160908',
    bgSecondary: '#2a110e',
    surface: 'rgba(42, 17, 14, 0.9)',
    border: 'rgba(249, 115, 22, 0.34)',
    text: '#fff7ed',
    muted: '#fdba74',
    accent: '#f97316',
    accentText: '#ffffff',
    highlight: '#fb923c',
    isDark: true,
  },
  dark_emerald: {
    id: 'dark_emerald',
    name: 'Tối – Ngọc lục',
    tag: 'Tài chính / Chứng khoán',
    bg: '#04140e',
    bgSecondary: '#09291d',
    surface: 'rgba(9, 41, 29, 0.9)',
    border: 'rgba(52, 211, 153, 0.32)',
    text: '#ecfdf5',
    muted: '#6ee7b7',
    accent: '#10b981',
    accentText: '#022c22',
    highlight: '#34d399',
    isDark: true,
  },
};

export const HOOK_LAYOUTS: Array<{
  id: HookLayoutId;
  name: string;
  description: string;
}> = [
  { id: 'breaking_news', name: 'Bản tin', description: 'Nhãn TIN NÓNG nổi bật + tít lớn kiểu truyền hình' },
  { id: 'blur_frame', name: 'Khung mờ', description: 'Nền ảnh mờ toàn màn hình kèm khung ảnh chính ở giữa' },
  { id: 'tv_lower_third', name: 'Thanh ngang TV', description: 'Dải tiêu đề đặt thấp kiểu bản tin 24h' },
  { id: 'rounded_card', name: 'Thẻ bo góc', description: 'Thẻ tin tức bo góc hiện đại, sạch mắt cho TikTok' },
  { id: 'magazine_cover', name: 'Bìa tạp chí', description: 'Typography cỡ lớn kiểu trang bìa tạp chí' },
  { id: 'cinematic', name: 'Điện ảnh', description: 'Khung ảnh rộng, chuyển động mượt, nhấn cảm xúc' },
];

export const FOOTER_EDGES: Array<{ id: FooterEdgeId; name: string }> = [
  { id: 'straight', name: 'Thẳng' },
  { id: 'curve', name: 'Cong' },
  { id: 'wave', name: 'Sóng' },
  { id: 'slant', name: 'Xiên' },
  { id: 'zigzag', name: 'Răng cưa' },
];

export const SUBTITLE_STYLES: Array<{
  id: SubtitleStyleId;
  name: string;
  description: string;
}> = [
  { id: 'auto', name: '✨ AI chọn tự động', description: 'Tự khớp theo mẫu video' },
  { id: 'karaoke_pop', name: 'Karaoke nổi từ', description: 'Tô màu từng từ đang đọc theo nhịp giọng' },
  { id: 'news_box', name: 'Hộp bản tin', description: 'Nền mờ tương phản cao, cực dễ đọc trên điện thoại' },
  { id: 'bold_stroke', name: 'Chữ đậm viền đen', description: 'Phong cách TikTok/Reels viral rõ nét' },
  { id: 'minimal_clean', name: 'Tối giản tinh gọn', description: 'Nhẹ mắt, phù hợp phân tích / tài chính' },
];

export interface VoiceCatalogItem {
  id: string;
  name: string;
  lang: 'vi' | 'en' | 'de' | 'hi';
  region: string;
  gender: 'Nam' | 'Nữ';
  purpose: string;
  provider: 'edge' | 'elevenlabs' | 'openai';
  providerVoiceId: string;
  description: string;
}

export const VOICE_CATALOG: VoiceCatalogItem[] = [
  {
    id: 'auto',
    name: '✨ AI chọn giọng phù hợp',
    lang: 'vi',
    region: 'Tự động',
    gender: 'Nữ',
    purpose: 'Tự động',
    provider: 'edge',
    providerVoiceId: 'vi-VN-HoaiMyNeural',
    description: 'Tự chọn giọng khớp sắc thái bài báo',
  },
  {
    id: 'vi_hoaimy',
    name: 'Hoài My – Biên tập viên',
    lang: 'vi',
    region: 'Miền Bắc',
    gender: 'Nữ',
    purpose: 'Thuyết minh',
    provider: 'edge',
    providerVoiceId: 'vi-VN-HoaiMyNeural',
    description: 'Giọng nữ chuẩn báo chí, tròn vành rõ chữ, nhịp nhanh gọn',
  },
  {
    id: 'vi_namminh',
    name: 'Nam Minh – Bản tin 24h',
    lang: 'vi',
    region: 'Miền Bắc',
    gender: 'Nam',
    purpose: 'Tin tức',
    provider: 'edge',
    providerVoiceId: 'vi-VN-NamMinhNeural',
    description: 'Giọng nam trầm ấm, uy tín cho tin kinh tế – công nghệ – thể thao',
  },
  {
    id: 'vi_minhanh_11',
    name: 'Minh Anh (ElevenLabs v4)',
    lang: 'vi',
    region: 'Chuẩn',
    gender: 'Nữ',
    purpose: 'Mạng xã hội',
    provider: 'elevenlabs',
    providerVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    description: 'Cần ELEVENLABS_API_KEY – tự nhiên, biểu cảm cao',
  },
  {
    id: 'vi_quanghuy_11',
    name: 'Quang Huy (ElevenLabs v4)',
    lang: 'vi',
    region: 'Miền Nam',
    gender: 'Nam',
    purpose: 'Kể chuyện',
    provider: 'elevenlabs',
    providerVoiceId: 'pNInz6obpgDQGcFmaJgB',
    description: 'Cần ELEVENLABS_API_KEY – hợp kể chuyện & phân tích sâu',
  },
  {
    id: 'en_aria',
    name: 'Aria – News Anchor',
    lang: 'en',
    region: 'US',
    gender: 'Nữ',
    purpose: 'News',
    provider: 'edge',
    providerVoiceId: 'en-US-AriaNeural',
    description: 'Crisp US news anchor voice',
  },
  {
    id: 'en_guy',
    name: 'Guy – Tech Explainer',
    lang: 'en',
    region: 'US',
    gender: 'Nam',
    purpose: 'Explainer',
    provider: 'edge',
    providerVoiceId: 'en-US-GuyNeural',
    description: 'Clear male voice for tech & finance',
  },
];

export interface BgmCatalogItem {
  id: string;
  name: string;
  mood: string;
  bpm: number;
  description: string;
}

export const BGM_CATALOG: BgmCatalogItem[] = [
  { id: 'auto', name: '✨ AI chọn nhạc nền', mood: 'Tự động', bpm: 112, description: 'Khớp năng lượng & chủ đề video' },
  { id: 'none', name: 'Không nhạc nền', mood: 'Im lặng', bpm: 0, description: 'Chỉ giữ giọng đọc & hiệu ứng âm thanh' },
  { id: 'news_pulse', name: 'Newsroom Pulse', mood: 'Tin nóng', bpm: 120, description: 'Nhịp dồn dập chuẩn bản tin ngắn' },
  { id: 'tech_minimal', name: 'Silicon Minimal', mood: 'Công nghệ', bpm: 110, description: 'Synth tối giản hiện đại' },
  { id: 'finance_focus', name: 'Market Focus', mood: 'Tài chính', bpm: 104, description: 'Chuyên nghiệp, điềm tĩnh, đáng tin' },
  { id: 'showbiz_upbeat', name: 'Trending Beat', mood: 'Giải trí', bpm: 124, description: 'Năng lượng trẻ trung cho TikTok/Reels' },
  { id: 'story_warm', name: 'Warm Documentary', mood: 'Đời sống', bpm: 92, description: 'Gần gũi, giàu cảm xúc' },
];

export interface AiToolDefinition {
  id: string;
  name: string;
  group: 'core' | 'safety' | 'visual' | 'graphics' | 'motion' | 'coming_soon';
  description: string;
  locked?: boolean;
  defaultEnabled: boolean;
  comingSoon?: boolean;
}

export const AI_TOOLS_CATALOG: AiToolDefinition[] = [
  // Core (5)
  { id: 'script_writer', name: 'Viết lời', group: 'core', description: 'Tóm tắt bài báo thành kịch bản hook mạnh, câu ngắn dễ nghe', locked: true, defaultEnabled: true },
  { id: 'voice_tts', name: 'Giọng đọc', group: 'core', description: 'Chuyển kịch bản thành giọng đọc tự nhiên + đồng bộ mốc từ', locked: true, defaultEnabled: true },
  { id: 'word_subtitles', name: 'Phụ đề', group: 'core', description: 'Phụ đề khớp từng từ đang đọc theo phong cách đã chọn', locked: true, defaultEnabled: true },
  { id: 'web_enrich', name: 'Bổ sung thông tin từ web', group: 'core', description: 'Mở rộng bối cảnh khi đầu vào là chủ đề ngắn hoặc tin vắn', defaultEnabled: true },
  { id: 'stick_to_script', name: 'Bám sát kịch bản', group: 'core', description: 'Giữ nguyên ý chính & cấu trúc khi người dùng dán bài sẵn', defaultEnabled: true },

  // Safety Guardrails (2 - always locked ON)
  { id: 'right_person', name: 'Đúng người', group: 'safety', description: 'Xác minh ảnh khớp đúng nhân vật và bối cảnh trong bài', locked: true, defaultEnabled: true },
  { id: 'fact_check', name: 'Kiểm số liệu', group: 'safety', description: 'Đối chiếu tên riêng, mốc thời gian và số liệu với nguồn gốc', locked: true, defaultEnabled: true },

  // Visuals (8)
  { id: 'article_photos', name: 'Ảnh trong bài', group: 'visual', description: 'Tự động trích xuất và lọc ảnh chất lượng cao từ bài báo gốc', defaultEnabled: true },
  { id: 'web_image_search', name: 'Tìm ảnh trên mạng', group: 'visual', description: 'Bổ sung hình ảnh minh họa phù hợp khi bài gốc thiếu ảnh', defaultEnabled: true },
  { id: 'user_media', name: 'Ảnh/video tải lên', group: 'visual', description: 'Ưu tiên lồng ghép ảnh hoặc clip do bạn tự đính kèm', defaultEnabled: true },
  { id: 'stock_broll', name: 'Minh hoạ', group: 'visual', description: 'Chèn cảnh minh họa bổ trợ khi chuyển ý', defaultEnabled: true },
  { id: 'image_upscale', name: 'Làm nét ảnh', group: 'visual', description: 'Tăng cường độ sắc nét cho ảnh báo chí độ phân giải thấp', defaultEnabled: true },
  { id: 'article_highlight', name: 'Tô chữ trong bài', group: 'visual', description: 'Trích khung bài báo và tô sáng đúng câu trích dẫn quan trọng', defaultEnabled: true },
  { id: 'subject_closeup', name: 'Cận cảnh chủ thể', group: 'visual', description: 'Zoom mượt vào chủ thể trọng tâm trên ảnh', defaultEnabled: true },
  { id: 'subject_callout', name: 'Đánh dấu chủ thể', group: 'visual', description: 'Tạo vòng sáng / nhãn nhấn mạnh điểm quan trọng', defaultEnabled: true },

  // Motion Graphics (8)
  { id: 'explainer_gfx', name: 'Đồ hoạ giải thích', group: 'graphics', description: 'Tự tạo thẻ đồ họa minh họa số liệu & mốc sự kiện', defaultEnabled: true },
  { id: 'location_map', name: 'Bản đồ vị trí', group: 'graphics', description: 'Hiển thị thẻ địa điểm khi bài nhắc tới tỉnh thành / quốc gia', defaultEnabled: true },
  { id: 'charts', name: 'Biểu đồ', group: 'graphics', description: 'Biến bảng số liệu thành biểu đồ cột chuyển động', defaultEnabled: true },
  { id: 'bullet_list', name: 'Danh sách', group: 'graphics', description: 'Tóm tắt 3–5 điểm chính thành danh sách có icon nổi bật', defaultEnabled: true },
  { id: 'timeline', name: 'Dòng thời gian', group: 'graphics', description: 'Sắp xếp diễn biến sự kiện theo trình tự thời gian', defaultEnabled: true },
  { id: 'cause_effect', name: 'Sơ đồ', group: 'graphics', description: 'Trực quan hóa mối quan hệ nguyên nhân – kết quả', defaultEnabled: true },
  { id: 'compare_cards', name: 'So sánh', group: 'graphics', description: 'So sánh 2 đối tượng hoặc trước/sau song song trên màn hình', defaultEnabled: true },
  { id: 'key_figure', name: 'Con số nổi bật', group: 'graphics', description: 'Đẩy con số ấn tượng nhất lên cỡ lớn với hiệu ứng chạy số', defaultEnabled: true },

  // Motion & Audio (5)
  { id: 'photo_motion', name: 'Hiệu ứng ảnh', group: 'motion', description: 'Ken Burns zoom & pan mượt theo nhịp câu', defaultEnabled: true },
  { id: 'transitions', name: 'Chuyển cảnh', group: 'motion', description: 'Hiệu ứng chuyển cảnh dứt khoát giữa các đoạn', defaultEnabled: true },
  { id: 'bgm_ducking', name: 'Nhạc nền', group: 'motion', description: 'Tự động giảm âm lượng nhạc nền khi có giọng đọc (auto-ducking)', defaultEnabled: true },
  { id: 'sfx_hits', name: 'Hiệu ứng âm thanh', group: 'motion', description: 'Âm thanh whoosh / pop khi hiện đồ họa hoặc chuyển cảnh', defaultEnabled: true },
  { id: 'footer_motif', name: 'Hoạ tiết động ở footer', group: 'motion', description: 'Dải họa tiết chạy nhẹ ở phần chân video', defaultEnabled: false },

  // Coming soon (3)
  { id: 'ai_image_gen', name: 'Sinh ảnh AI', group: 'coming_soon', description: 'Tạo ảnh minh họa mới bằng mô hình sinh ảnh', defaultEnabled: false, comingSoon: true },
  { id: 'ai_video_gen', name: 'Sinh video AI', group: 'coming_soon', description: 'Tạo đoạn B-roll chuyển động bằng AI', defaultEnabled: false, comingSoon: true },
  { id: 'photo_collage', name: 'Ghép ảnh', group: 'coming_soon', description: 'Tự động dàn trang nhiều ảnh theo bố cục tạp chí', defaultEnabled: false, comingSoon: true },
];

export const DEFAULT_PRONUNCIATION_RULES: PronunciationRule[] = [
  { id: 'pr_1', written: 'TPHCM', spoken: 'Thành phố Hồ Chí Minh', caseSensitive: false, enabled: true },
  { id: 'pr_2', written: 'TP.HCM', spoken: 'Thành phố Hồ Chí Minh', caseSensitive: false, enabled: true },
  { id: 'pr_3', written: 'CSGT', spoken: 'Cảnh sát giao thông', caseSensitive: true, enabled: true },
  { id: 'pr_4', written: 'CAHN', spoken: 'Công an Hà Nội', caseSensitive: true, enabled: true },
  { id: 'pr_5', written: 'BHXH', spoken: 'Bảo hiểm xã hội', caseSensitive: true, enabled: true },
  { id: 'pr_6', written: 'BHYT', spoken: 'Bảo hiểm y tế', caseSensitive: true, enabled: true },
  { id: 'pr_7', written: 'CNTT', spoken: 'Công nghệ thông tin', caseSensitive: true, enabled: true },
  { id: 'pr_8', written: 'GTGT', spoken: 'Giá trị gia tăng', caseSensitive: true, enabled: true },
  { id: 'pr_9', written: 'PCCC', spoken: 'Phòng cháy chữa cháy', caseSensitive: true, enabled: true },
  { id: 'pr_10', written: 'UBND', spoken: 'Ủy ban nhân dân', caseSensitive: true, enabled: true },
  { id: 'pr_11', written: 'HAGL', spoken: 'Hoàng Anh Gia Lai', caseSensitive: true, enabled: true },
  { id: 'pr_12', written: 'VĐV', spoken: 'Vận động viên', caseSensitive: true, enabled: true },
];

export const CREDIT_COST: Record<LengthTier, number> = {
  s30: 2,
  s60: 4,
  s90: 6,
};

export const LENGTH_SECONDS: Record<LengthTier, number> = {
  s30: 30,
  s60: 60,
  s90: 90,
};

export function getDimensions(aspectRatio: AspectRatio, isHd1080: boolean): { width: number; height: number; label: string } {
  if (aspectRatio === '16:9') {
    return isHd1080
      ? { width: 1920, height: 1080, label: '1080p (16:9)' }
      : { width: 1280, height: 720, label: '720p (16:9)' };
  }
  if (aspectRatio === '1:1') {
    return isHd1080
      ? { width: 1080, height: 1080, label: '1080p (1:1)' }
      : { width: 720, height: 720, label: '720p (1:1)' };
  }
  if (aspectRatio === '3:4') {
    return isHd1080
      ? { width: 1080, height: 1440, label: '1080p (3:4)' }
      : { width: 720, height: 960, label: '720p (3:4)' };
  }
  return isHd1080
    ? { width: 1080, height: 1920, label: '1080p (9:16)' }
    : { width: 720, height: 1280, label: '720p (9:16)' };
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceVnd: number;
  durationDays: number;
  credits: number;
  firstBonusCredits: number;
  maxLengthTier: LengthTier;
  hd1080: boolean;
  watermark: boolean;
  brandKit: boolean;
  voiceCloneLimit: number;
  concurrentJobs: number;
  featured?: boolean;
  highlights: string[];
}

export const PLANS_CATALOG: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Miễn phí',
    priceVnd: 0,
    durationDays: 30,
    credits: 10,
    firstBonusCredits: 0,
    maxLengthTier: 's60',
    hd1080: false,
    watermark: true,
    brandKit: false,
    voiceCloneLimit: 0,
    concurrentJobs: 1,
    highlights: [
      '10 tín dụng chào mừng',
      'Xuất video 720p (có watermark)',
      'Độ dài tối đa 60 giây',
      'Đầy đủ Màn duyệt & Bộ công cụ AI',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    priceVnd: 299000,
    durationDays: 30,
    credits: 120,
    firstBonusCredits: 30,
    maxLengthTier: 's90',
    hd1080: true,
    watermark: false,
    brandKit: true,
    voiceCloneLimit: 1,
    concurrentJobs: 2,
    featured: true,
    highlights: [
      '120 tín dụng (+30 thưởng mua lần đầu)',
      'Xuất Full HD 1080p, không watermark',
      'Gỡ watermark hồi tố cho video 7 ngày qua',
      'Mở khóa video 90 giây & Brand Kit đầy đủ',
      '1 giọng nhân bản (Voice Cloning)',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceVnd: 599000,
    durationDays: 30,
    credits: 360,
    firstBonusCredits: 60,
    maxLengthTier: 's90',
    hd1080: true,
    watermark: false,
    brandKit: true,
    voiceCloneLimit: 5,
    concurrentJobs: 3,
    highlights: [
      '360 tín dụng (+60 thưởng mua lần đầu)',
      'Chạy đồng thời 3 video cùng lúc',
      'Ưu tiên hàng đợi render cao',
      '5 giọng tùy chỉnh & Brand Kit không giới hạn',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced',
    priceVnd: 1690000,
    durationDays: 90,
    credits: 1290,
    firstBonusCredits: 120,
    maxLengthTier: 's90',
    hd1080: true,
    watermark: false,
    brandKit: true,
    voiceCloneLimit: 10,
    concurrentJobs: 6,
    highlights: [
      '1.290 tín dụng sử dụng trong 90 ngày',
      'Chạy song song 6 job, ưu tiên cao nhất',
      '10 giọng nhân bản cho nhiều kênh',
      'Phù hợp team sản xuất & agency tin tức',
    ],
  },
];
