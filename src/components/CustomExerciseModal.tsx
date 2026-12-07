import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { EQUIPMENT_LABELS, RESISTANCE_LABELS } from '../data/exercises';
import {
  getSubMusclesByGroup,
  MUSCLE_GROUPS,
  MUSCLE_GROUP_ORDER,
} from '../data/muscles';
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
    if (!nameZh.trim()) {
      setErrorMsg('請填寫動作中文名稱');
      return;
    }

    const id = initial?.id ?? `custom_${Date.now()}`;
    const exercise: Exercise = {
      id,
      nameZh: nameZh.trim(),
      nameEn: nameEn.trim() || nameZh.trim(),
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
        breathingZh: '發力向心吐氣、控制離心吸氣。',
        cueZh: cueZh.trim() || '保持核心穩定與完整行程，控制離心2–3秒。',
      },
      commonErrors: [
        {
          mistakeZh: mistakeZh.trim() || '重量過重借力甩動、代償其他肌群',
          whyBadZh: '減弱主攻肌群張力並增加關節壓力。',
          riskLevel: 'medium',
          fixZh: fixZh.trim() || '調輕重量至可穩控離心2秒再重新累進。',
        },
        {
          mistakeZh: '動作行程縮水只做半程',
          whyBadZh: '錯過肌肉伸展端與縮短端的刺激區間。',
          riskLevel: 'low',
          fixZh: '全程控制達到穩定充分的伸展與收縮。',
        },
      ],
      substitutes: [],
      youtubeQueryZh: `${nameZh.trim()} 正確姿勢 教學`,
      youtubeQueryEn: `${nameEn.trim() || nameZh.trim()} proper form`,
      isCustom: true,
    };

    if (exercise.formSteps.setupZh.length === 0) {
      exercise.formSteps.setupZh = ['調整椅墊與器材軸心對齊身體關節，保持軀幹穩定。'];
    }
    if (exercise.formSteps.executionZh.length === 0) {
      exercise.formSteps.executionZh = ['主攻肌群發力完成全行程收縮，頂端微停後慢速控制放回。'];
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
            <span>{initial ? '編輯自訂動作' : '新增自訂重訓動作'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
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
                動作中文名稱 *
              </label>
              <input
                type="text"
                value={nameZh}
                onChange={(e) => setNameZh(e.target.value)}
                placeholder="例：Panatta 上斜機械推胸"
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                英文名稱（選填）
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="例：Panatta Incline Chest Press"
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">大肌群</label>
              <select
                value={groupId}
                onChange={(e) => handleGroupChange(e.target.value as MuscleGroupId)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {MUSCLE_GROUP_ORDER.map((g) => (
                  <option key={g} value={g}>
                    {MUSCLE_GROUPS[g].nameZh}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">器材類型</label>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value as EquipmentType)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              主攻細部部位（可複選）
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
                    {sm.nameZh}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">動作性質</label>
              <select
                value={isCompound ? 'compound' : 'isolation'}
                onChange={(e) => setIsCompound(e.target.value === 'compound')}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                <option value="compound">複合多關節</option>
                <option value="isolation">孤立單關節</option>
              </select>
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">阻力曲線</label>
              <select
                value={resistanceProfile}
                onChange={(e) => setResistanceProfile(e.target.value as ResistanceProfile)}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
              >
                {Object.entries(RESISTANCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              起勢設定步驟（每行一點）
            </label>
            <textarea
              rows={2}
              value={setupText}
              onChange={(e) => setSetupText(e.target.value)}
              placeholder="例：座椅調第3格，握把對準上胸..."
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              執行要領步驟（每行一點）
            </label>
            <textarea
              rows={2}
              value={execText}
              onChange={(e) => setExecText(e.target.value)}
              placeholder="例：沿固定弧線上推，離心控制3秒..."
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              核心發力口訣
            </label>
            <input
              type="text"
              value={cueZh}
              onChange={(e) => setCueZh(e.target.value)}
              placeholder="例：沉肩鎖住肩胛骨貼背墊"
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                常見錯誤提醒
              </label>
              <input
                type="text"
                value={mistakeZh}
                onChange={(e) => setMistakeZh(e.target.value)}
                placeholder="例：推出時聳肩圓肩"
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                正確修正方法
              </label>
              <input
                type="text"
                value={fixZh}
                onChange={(e) => setFixZh(e.target.value)}
                placeholder="例：肩胛壓實椅背、減少配重"
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--border-subtle)] flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl btn-ghost text-xs">
            取消
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl btn-accent text-xs">
            儲存動作
          </button>
        </div>
      </form>
    </div>
  );
};
