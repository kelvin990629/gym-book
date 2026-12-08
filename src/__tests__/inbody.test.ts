import { describe, expect, it } from 'vitest';
import {
  analyzeInBodyHistory,
  generateInBodyCsvTemplate,
  mergeParsedInBody,
  parseInBodyCsv,
  parseInBodyRawText,
} from '../engine/inbody';
import { BodyStatEntry } from '../types';

describe('24/7 Fitness InBody Parser & Analyzer', () => {
  it('parses Traditional Chinese 24/7 InBody Live Text while ignoring bracketed reference ranges', () => {
    const sample = `
      24/7 Fitness InBody 270
      日期：2026.12.01   身高：175 cm
      身體總水分 44.8 kg (37.0 - 45.2)
      蛋白質 12.1 kg (9.9 - 12.1)
      無機鹽 4.21 kg (3.44 - 4.20)
      體脂肪重 12.2 kg (8.6 - 17.2)
      體重 73.3 kg (59.3 - 80.3)
      骨骼肌重 34.6 kg (29.5 - 36.1)
      體脂率 16.6 % (10.0 - 20.0)
      BMI 23.9 (18.5 - 25.0)
      腰臀比 0.84 (0.80 - 0.90)
      內臟脂肪等級 5
      基礎代謝率 1728 kcal
      InBody 分數 83 / 100
      ECW/TBW 0.379 (0.360 - 0.390)
      右上肢 3.35 kg  左上肢 3.31 kg
      軀幹 27.0 kg
      右下肢 9.24 kg  左下肢 9.18 kg
    `;

    const parsed = parseInBodyRawText(sample);
    expect(parsed.date).toBe('2026-12-01');
    expect(parsed.heightCm).toBe(175);
    expect(parsed.weightKg).toBe(73.3);
    expect(parsed.skeletalMuscleMassKg).toBe(34.6);
    expect(parsed.bodyFatMassKg).toBe(12.2);
    expect(parsed.bodyFatPct).toBe(16.6);
    expect(parsed.bmi).toBe(23.9);
    expect(parsed.whr).toBe(0.84);
    expect(parsed.visceralFatLevel).toBe(5);
    expect(parsed.bmrKcal).toBe(1728);
    expect(parsed.inbodyScore).toBe(83);
    expect(parsed.ecwRatio).toBe(0.379);
    expect(parsed.segLeanRightArmKg).toBe(3.35);
    expect(parsed.segLeanLeftArmKg).toBe(3.31);
    expect(parsed.segLeanTrunkKg).toBe(27.0);
    expect(parsed.segLeanRightLegKg).toBe(9.24);
    expect(parsed.segLeanLeftLegKg).toBe(9.18);
  });

  it('parses English InBody App copy-pasted summary', () => {
    const sample = `
      Test Date: 2026-11-18
      Height 178cm  Weight 78.4 kg
      SMM 36.2 kg (31.0 - 38.0)
      Body Fat Mass 13.0 kg
      PBF 16.6%
      InBody Score 86
      Visceral Fat Level 6
      BMR 1795 kcal
    `;
    const parsed = parseInBodyRawText(sample);
    expect(parsed.date).toBe('2026-11-18');
    expect(parsed.weightKg).toBe(78.4);
    expect(parsed.skeletalMuscleMassKg).toBe(36.2);
    expect(parsed.bodyFatMassKg).toBe(13.0);
    expect(parsed.bodyFatPct).toBe(16.6);
    expect(parsed.inbodyScore).toBe(86);
    expect(parsed.visceralFatLevel).toBe(6);
    expect(parsed.bmrKcal).toBe(1795);
  });

  it('parses generated InBody CSV template rows cleanly', () => {
    const csv = generateInBodyCsvTemplate();
    const rows = parseInBodyCsv(csv);
    expect(rows.length).toBe(2);
    expect(rows[0].date).toBe('2026-10-15');
    expect(rows[0].skeletalMuscleMassKg).toBe(33.2);
    expect(rows[1].date).toBe('2026-12-01');
    expect(rows[1].inbodyScore).toBe(83);
  });

  it('analyzes body recomp, D-type physique, FFMI, symmetry alert, and elevated ECW', () => {
    const entries: BodyStatEntry[] = [
      {
        id: '1',
        date: '2026-10-01',
        source: 'inbody',
        heightCm: 175,
        weightKg: 74.0,
        skeletalMuscleMassKg: 33.0,
        bodyFatMassKg: 14.0,
        bodyFatPct: 18.9,
        inbodyScore: 78,
        bmrKcal: 1690,
        createdAt: 1,
      },
      {
        id: '2',
        date: '2026-12-01',
        source: 'inbody',
        heightCm: 175,
        weightKg: 74.2,
        skeletalMuscleMassKg: 34.6,
        bodyFatMassKg: 12.2,
        bodyFatPct: 16.4,
        inbodyScore: 84,
        bmrKcal: 1730,
        ecwRatio: 0.394,
        segLeanLeftArmKg: 3.1,
        segLeanRightArmKg: 3.45,
        segLeanLeftLegKg: 9.1,
        segLeanRightLegKg: 9.2,
        segLeanTrunkKg: 27.1,
        createdAt: 2,
      },
    ];

    const report = analyzeInBodyHistory(entries, 175, 4);
    expect(report).not.toBeNull();
    expect(report!.cycleVerdict?.code).toBe('recomp');
    expect(report!.bodyType?.code).toBe('D');
    expect(report!.deltas?.skeletalMuscleMassKg).toBe(1.6);
    expect(report!.deltas?.bodyFatMassKg).toBe(-1.8);
    expect(report!.ffmi?.value).toBeGreaterThan(19);
    expect(report!.ecwStatus?.level).toBe('elevated');
    expect(report!.symmetry?.imbalanceAlertsZh.length).toBe(1);
    expect(report!.symmetry?.imbalanceAlertsZh[0]).toContain('左上肢');
  });

  it('merges multi-page 24/7 HowBody app text screenshots including 3D circumferences without overwriting fields', () => {
    const page1Overview = `
      2026-12-07 24/7 Fitness HowBody
      身體得分 85 分
      體重 74.5 kg (60.0 - 78.0)
      肌肉量 35.1 kg
      脂肪量 11.8 kg
      體脂率 15.8 %
      內臟脂肪指數 5
    `;

    const page2SegmentsAnd3D = `
      基礎代謝 1742 kcal
      腰臀比 0.83
      左臂 3.38 kg  右臂 3.41 kg
      軀幹 27.6 kg
      左腿 9.35 kg  右腿 9.38 kg
      胸圍 102.5 cm
      腰圍 77.2 cm
      臂圍 36.8 cm
      腿圍 56.4 cm
    `;

    const p1 = parseInBodyRawText(page1Overview);
    const p2 = parseInBodyRawText(page2SegmentsAnd3D);
    const merged = mergeParsedInBody(p1, p2);

    expect(merged.date).toBe('2026-12-07');
    expect(merged.inbodyScore).toBe(85);
    expect(merged.weightKg).toBe(74.5);
    expect(merged.skeletalMuscleMassKg).toBe(35.1);
    expect(merged.bodyFatMassKg).toBe(11.8);
    expect(merged.bodyFatPct).toBe(15.8);
    expect(merged.visceralFatLevel).toBe(5);
    expect(merged.bmrKcal).toBe(1742);
    expect(merged.whr).toBe(0.83);
    expect(merged.segLeanLeftArmKg).toBe(3.38);
    expect(merged.segLeanRightArmKg).toBe(3.41);
    expect(merged.chestCm).toBe(102.5);
    expect(merged.waistCm).toBe(77.2);
    expect(merged.armCm).toBe(36.8);
    expect(merged.thighCm).toBe(56.4);
  });
});
