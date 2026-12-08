import { describe, expect, it } from 'vitest';
import {
  analyzeInBodyHistory,
  generateInBodyCsvTemplate,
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
});
