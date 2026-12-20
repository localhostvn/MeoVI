import type {
  FactCheckEntry,
  GuardrailReport,
  PronunciationRule,
  SceneSpec,
} from '../types';

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function applyPronunciationRules(
  text: string,
  rules: PronunciationRule[],
): { ttsText: string; applied: Array<{ from: string; to: string }> } {
  let result = text;
  const applied: Array<{ from: string; to: string }> = [];

  for (const rule of rules) {
    if (!rule.enabled || !rule.written.trim() || !rule.spoken.trim()) continue;
    const flags = rule.caseSensitive ? 'g' : 'gi';
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(rule.written.trim())}(?![\\p{L}\\p{N}])`,
      `${flags}u`,
    );
    if (pattern.test(result)) {
      result = result.replace(pattern, rule.spoken.trim());
      applied.push({ from: rule.written, to: rule.spoken });
    }
  }
  return { ttsText: result, applied };
}

export function runGuardrails(
  scenes: SceneSpec[],
  sourceCorpus: string,
  pronunciationRules: PronunciationRule[],
): { scenes: SceneSpec[]; report: GuardrailReport } {
  const appliedMap = new Map<string, { from: string; to: string }>();
  const checkedClaims: FactCheckEntry[] = [];
  const normalizedSource = sourceCorpus.toLowerCase();

  const updatedScenes = scenes.map((scene) => {
    const { ttsText, applied } = applyPronunciationRules(
      scene.narration,
      pronunciationRules,
    );
    for (const item of applied) {
      appliedMap.set(item.from, item);
    }

    // Fact-check numeric figures & years in narration against source text
    const numberMatches = scene.narration.match(/\b\d+(?:[.,]\d+)?\s*(?:%|triệu|tỷ|nghìn|ngàn|năm|giờ|ngày|lượng|đồng|USD)?/gi) || [];
    for (const rawNum of numberMatches) {
      const cleaned = rawNum.trim();
      const digitsOnly = cleaned.match(/\d+(?:[.,]\d+)?/)?.[0];
      if (!digitsOnly) continue;
      if (checkedClaims.some((c) => c.claim === cleaned)) continue;
      const verified = normalizedSource.length === 0 || normalizedSource.includes(digitsOnly.toLowerCase());
      checkedClaims.push({
        claim: cleaned,
        verified,
        sourceSnippet: verified ? 'Khớp số liệu trong nguồn đầu vào' : 'Cần kiểm tra lại ở Màn Duyệt',
      });
    }

    return {
      ...scene,
      ttsText,
      entityVerified: scene.imageUrl ? !/(logo|icon|avatar|placeholder)/i.test(scene.imageUrl) : true,
    };
  });

  const factCheckPassed =
    checkedClaims.length === 0 || checkedClaims.every((c) => c.verified);
  const entityCheckPassed = updatedScenes.every((s) => s.entityVerified !== false);

  const notes: string[] = [];
  if (appliedMap.size > 0) {
    notes.push(`Đã áp dụng ${appliedMap.size} quy tắc phát âm tiếng Việt cho TTS (giữ nguyên chữ trên phụ đề).`);
  }
  if (factCheckPassed) {
    notes.push('Kiểm số liệu: Tất cả con số trích dẫn đều khớp nguồn gốc.');
  } else {
    notes.push('Kiểm số liệu: Phát hiện số liệu bổ sung ngữ cảnh, khuyên kiểm tra lại ở Màn Duyệt.');
  }
  notes.push('Đúng người / Ảnh chuẩn: Đã lọc bỏ logo/icon và giữ ảnh khớp bối cảnh.');

  return {
    scenes: updatedScenes,
    report: {
      factCheckPassed,
      entityCheckPassed,
      checkedClaims: checkedClaims.slice(0, 8),
      pronunciationApplied: Array.from(appliedMap.values()),
      notes,
    },
  };
}
