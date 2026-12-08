import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  EQUIPMENT_LABELS,
  getEquipmentLabel,
  getResistanceLabel,
  RESISTANCE_LABELS,
} from '../data/exercises';
import {
  getMuscleGroupName,
  getSubMuscleName,
  getSubMusclesByGroup,
  MUSCLE_GROUP_ORDER,
} from '../data/muscles';
import { useLanguage } from '../i18n';
import {
  EquipmentType,
  Exercise,
  MuscleGroupId,
  ResistanceProfile,
  SubMuscleId,
} from '../types';

interface CustomExerciseModalProps {
  initial?: Exercise;
  onSave: (exercise: Exercise) => Promise<void>;
  onClose: () => void;
}

export const CustomExerciseModal: React.FC<CustomExerciseModalProps> = ({
  initial,
  onSave,
  onClose,
}) => {
  const { lang, bi } = useLanguage();
  const [nameZh, setNameZh] = useState(initial?.nameZh ?? '');
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? '');
  const [groupId, setGroupId] = useState<MuscleGroupId>(initial?.groupId ?? 'chest');
  const [primaryMuscles, setPrimaryMuscles] = useState<SubMuscleId[]>(
    initial?.primaryMuscles ?? ['mid_chest']
  );
  const [equipment, setEquipment] = useState<EquipmentType>(
    initial?.equipment ?? 'machine'
  );
  const [isCompound, setIsCompound] = useState<boolean>(initial?.isCompound ?? false);
  const [resistanceProfile, setResistanceProfile] = useState<ResistanceProfile>(
    initial?.resistanceProfile ?? 'midrange'
  );
  const [setupText, setSetupText] = useState(
    initial?.formSteps.setupZh.join('\n') ?? ''
  );
  const [execText, setExecText] = useState(
    initial?.formSteps.executionZh.join('\n') ?? ''
  );
  const [cueZh, setCueZh] = useState(initial?.formSteps.cueZh ?? '');
  const [mistakeZh, setMistakeZh] = useState(
    initial?.commonErrors[0]?.mistakeZh ?? ''
  );
  const [fixZh, setFixZh] = useState(initial?.commonErrors[0]?.fixZh ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const subOptions = getSubMusclesByGroup(groupId);

  const handleGroupChange = (g: MuscleGroupId) => {
    setGroupId(g);
    const list = getSubMusclesByGroup(g);
    if (list.length > 0) setPrimaryMuscles([list[0].id]);
  };

  const togglePrimary = (id: SubMuscleId) => {
    setPrimaryMuscles((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameZh.trim() && !(lang === 'en' && nameEn.trim())) {
      setErrorMsg(
        bi('請填寫動作名稱', 'Please enter an exercise name.')
      );
      return;
    }

    const resolvedPrimaryName = nameZh.trim() || nameEn.trim();
    const resolvedEnName = nameEn.trim() || resolvedPrimaryName;
    const id = initial?.id ?? `custom_${Date.now()}`;
    const exercise: Exercise = {
      id,
      nameZh: resolvedPrimaryName,
      nameEn: resolvedEnName,
      groupId,
      primaryMuscles,
      secondaryMuscles: [],
      equipment,
      isCompound,
      resistanceProfile,
      difficulty: 'beginner',
      movementPattern: isCompound ? 'horizontal_push' : 'elbow_flexion',
      formSteps: {
        setupZh: setupText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        executionZh: execText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        breathingZh: bi(
          '發力向心吐氣、控制離心吸氣。',
          'Exhale on the concentric push/pull, inhale during the controlled eccentric.'
        ),
        cueZh:
          cueZh.trim() ||
          bi(
            '保持核心穩定與完整行程，控制離心2–3秒。',
            'Keep core braced with full range of motion and a 2-3s eccentric.'
          ),
      },
      commonErrors: [
        {
          mistakeZh:
            mistakeZh.trim() ||
            bi('重量過重借力甩動、代償其他肌群', 'Using momentum / ego-lifting'),
          whyBadZh: bi(
            '減弱主攻肌群張力並增加關節壓力。',
            'Reduces target muscle tension and increases joint stress.'
          ),
          riskLevel: 'medium',
          fixZh:
            fixZh.trim() ||
            bi(
              '調輕重量至可穩控離心2秒再重新累進。',
              'Lower weight until you can control a 2s eccentric cleanly.'
            ),
        },
        {
          mistakeZh: bi('動作行程縮水只做半程', 'Cutting range of motion short'),
          whyBadZh: bi(
            '錯過肌肉伸展端與縮短端的刺激區間。',
            'Misses key stretch-mediated hypertrophy tension.'
          ),
          riskLevel: 'low',
          fixZh: bi(
            '全程控制達到穩定充分的伸展與收縮。',
            'Move smoothly through full stretch and peak contraction.'
          ),
        },
      ],
      substitutes: [],
      youtubeQueryZh: `${resolvedPrimaryName} 正確姿勢 教學`,
      youtubeQueryEn: `${resolvedEnName} proper form`,
      isCustom: true,
    };

    if (exercise.formSteps.setupZh.length === 0) {
      exercise.formSteps.setupZh = [
        bi(
          '調整椅墊與器材軸心對齊身體關節，保持軀幹穩定。',
          'Align seat/machine pivot with your joint axis and brace your torso.'
        ),
      ];
    }
    if (exercise.formSteps.executionZh.length === 0) {
      exercise.formSteps.executionZh = [
        bi(
          '主攻肌群發力完成全行程收縮，頂端微停後慢速控制放回。',
          'Drive smoothly with the target muscle, pause at peak, then control the return.'
        ),
      ];
    }

    await onSave(exercise);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="surface-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>
              {initial
                ? bi('編輯自訂動作', 'Edit Custom Exercise')
                : bi('新增自訂重訓動作', 'Add Custom Exercise')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={bi('關閉', 'Close')}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3.5 text-xs">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {lang === 'en' ? 'Primary Name *' : '動作中文名稱 *'}
              </label>
              <input
                type="text"
                value={nameZh}
                onChange={(e) => setNameZh(e.target.value)}
                placeholder={bi(
                  '例：Panatta 上斜機械推胸',
                  'e.g. Panatta Incline Chest Press'
                )}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('英文名稱（選填）', 'English Display Name (Optional)')}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder={bi(
                  '例：Panatta Incline Chest Press',
                  'e.g. Panatta Incline Chest Press'
                )}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('大肌群', 'Muscle Group')}
              </label>
              <select
                value={groupId}
                onChange={(e) => handleGroupChange(e.target.value as MuscleGroupId)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {MUSCLE_GROUP_ORDER.map((g) => (
                  <option key={g} value={g}>
                    {getMuscleGroupName(g, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('器材類型', 'Equipment Type')}
              </label>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value as EquipmentType)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {Object.keys(EQUIPMENT_LABELS).map((k) => (
                  <option key={k} value={k}>
                    {getEquipmentLabel(k as EquipmentType, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              {bi('主攻細部部位（可複選）', 'Primary Target Sub-Muscles')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {subOptions.map((sm) => {
                const active = primaryMuscles.includes(sm.id);
                return (
                  <button
                    key={sm.id}
                    type="button"
                    onClick={() => togglePrimary(sm.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'btn-ghost'
                    }`}
                  >
                    {getSubMuscleName(sm.id, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('動作性質', 'Exercise Type')}
              </label>
              <select
                value={isCompound ? 'compound' : 'isolation'}
                onChange={(e) => setIsCompound(e.target.value === 'compound')}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                <option value="compound">{bi('複合多關節', 'Compound (Multi-Joint)')}</option>
                <option value="isolation">{bi('孤立單關節', 'Isolation (Single-Joint)')}</option>
              </select>
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('阻力曲線', 'Resistance Profile')}
              </label>
              <select
                value={resistanceProfile}
                onChange={(e) => setResistanceProfile(e.target.value as ResistanceProfile)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {Object.keys(RESISTANCE_LABELS).map((k) => (
                  <option key={k} value={k}>
                    {getResistanceLabel(k as ResistanceProfile, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              {bi('起勢設定步驟（每行一點）', 'Setup Steps (1 per line)')}
            </label>
            <textarea
              rows={2}
              value={setupText}
              onChange={(e) => setSetupText(e.target.value)}
              placeholder={bi(
                '例：座椅調第3格，握把對準上胸...',
                'e.g. Set seat pin to 3, handles aligned with upper chest...'
              )}
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              {bi('執行要領步驟（每行一點）', 'Execution Steps (1 per line)')}
            </label>
            <textarea
              rows={2}
              value={execText}
              onChange={(e) => setExecText(e.target.value)}
              placeholder={bi(
                '例：沿固定弧線上推，離心控制3秒...',
                'e.g. Press along the fixed arc, 3s controlled lowering...'
              )}
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              {bi('核心發力口訣', 'Core Coaching Cue')}
            </label>
            <input
              type="text"
              value={cueZh}
              onChange={(e) => setCueZh(e.target.value)}
              placeholder={bi(
                '例：沉肩鎖住肩胛骨貼背墊',
                'e.g. Lock shoulder blades down into the pad'
              )}
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('常見錯誤提醒', 'Common Mistake')}
              </label>
              <input
                type="text"
                value={mistakeZh}
                onChange={(e) => setMistakeZh(e.target.value)}
                placeholder={bi('例：推出時聳肩圓肩', 'e.g. Shrugging shoulders forward')}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('正確修正方法', 'Form Fix')}
              </label>
              <input
                type="text"
                value={fixZh}
                onChange={(e) => setFixZh(e.target.value)}
                placeholder={bi(
                  '例：肩胛壓實椅背、減少配重',
                  'e.g. Depress scapulae and reduce weight'
                )}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)] flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl btn-ghost text-xs">
            {bi('取消', 'Cancel')}
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl btn-accent text-xs">
            {bi('儲存動作', 'Save Exercise')}
          </button>
        </div>
      </form>
    </div>
  );
};
