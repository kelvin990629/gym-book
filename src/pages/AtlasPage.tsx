import React, { useMemo, useState } from 'react';
import {
  Activity,
  Eye,
  Heart,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CustomExerciseModal } from '../components/CustomExerciseModal';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail';
import { MuscleMapSvg } from '../components/MuscleMapSvg';
import {
  getEquipmentLabel,
  getResistanceLabel,
  EQUIPMENT_LABELS,
  RESISTANCE_LABELS,
} from '../data/exercises';
import {
  getMuscleGroupName,
  getSubMuscleName,
  getSubMusclesByGroup,
  MUSCLE_GROUP_ORDER,
  SUB_MUSCLES,
} from '../data/muscles';
import { db } from '../db/database';
import { getRecommendedPrescription } from '../engine/prescription';
import {
  getExerciseSubtitle,
  getExerciseTitle,
  useLanguage,
} from '../i18n';
import {
  EquipmentType,
  Exercise,
  ExerciseOverride,
  MuscleGroupId,
  ResistanceProfile,
  SubMuscleId,
  UserProfile,
} from '../types';

interface AtlasPageProps {
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
}

export const AtlasPage: React.FC<AtlasPageProps> = ({
  allExercises,
  allExercisesMap,
  overridesMap,
  profile,
}) => {
  const { lang, isEn, bi } = useLanguage();

  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupId | 'all'>('all');
  const [selectedSub, setSelectedSub] = useState<SubMuscleId | null>(null);
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'all'>('all');
  const [selectedResistance, setSelectedResistance] = useState<ResistanceProfile | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(true);
  const [autoAnimate, setAutoAnimate] = useState(false);

  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [customModalEx, setCustomModalEx] = useState<Exercise | 'new' | null>(null);

  const formatCompactSubMuscle = (id: SubMuscleId) => {
    const full = getSubMuscleName(id, lang);
    if (!isEn) return full.split('（')[0];
    return id === 'calves_gastroc' || id === 'calves_soleus'
      ? full
      : full.split(' (')[0];
  };

  const subMuscleChips = useMemo(() => {
    if (selectedGroup === 'all') return [];
    return getSubMusclesByGroup(selectedGroup);
  }, [selectedGroup]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (selectedGroup !== 'all' && ex.groupId !== selectedGroup) return false;
      if (
        selectedSub &&
        !ex.primaryMuscles.includes(selectedSub) &&
        !ex.secondaryMuscles.includes(selectedSub)
      ) {
        return false;
      }
      if (selectedEquipment !== 'all' && ex.equipment !== selectedEquipment) return false;
      if (selectedResistance !== 'all' && ex.resistanceProfile !== selectedResistance) {
        return false;
      }
      if (onlyFavorites && !overridesMap[ex.id]?.isFavorite) return false;

      if (q) {
        const hay = [
          ex.nameZh,
          ex.nameEn,
          ...(ex.aliases ?? []),
          ...ex.primaryMuscles.map((m) => `${SUB_MUSCLES[m].nameZh} ${SUB_MUSCLES[m].nameEn}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allExercises,
    query,
    selectedGroup,
    selectedSub,
    selectedEquipment,
    selectedResistance,
    onlyFavorites,
    overridesMap,
  ]);

  const handleSelectMapMuscle = (id: SubMuscleId) => {
    if (selectedSub === id) {
      setSelectedSub(null);
    } else {
      setSelectedSub(id);
      setSelectedGroup(SUB_MUSCLES[id].groupId);
    }
  };

  const handleSaveOverride = async (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => {
    const existing = overridesMap[exerciseId];
    await db.exerciseOverrides.put({
      ...existing,
      ...next,
      exerciseId,
      updatedAt: Date.now(),
    });
  };

  const hasExtraFilter =
    selectedEquipment !== 'all' || selectedResistance !== 'all' || !showThumbnails || autoAnimate;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {bi('動作百科', 'Exercise Atlas')}
          </h1>
          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-mono-num text-[var(--text-secondary)]">
            {allExercises.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCustomModalEx('new')}
          className="px-3.5 py-2 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{bi('新增', 'Custom')}</span>
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="surface-card p-3.5 space-y-2.5">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={bi('搜尋動作、肌群或別名...', 'Search exercises or muscles...')}
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] pl-9 pr-8 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={bi('清除搜尋', 'Clear search')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyFavorites((f) => !f)}
              aria-label={bi('僅看收藏', 'Favorites Only')}
              title={bi('僅看收藏', 'Favorites Only')}
              className={`p-2 rounded-xl border transition ${
                onlyFavorites
                  ? 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
                  : 'btn-ghost text-[var(--text-secondary)]'
              }`}
            >
              <Heart className={`w-4 h-4 ${onlyFavorites ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowMap((s) => !s)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
                showMap || selectedSub
                  ? 'bg-[var(--info-soft)] border-[var(--info)]/45 text-[var(--info)]'
                  : 'btn-ghost text-[var(--text-secondary)]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{bi('肌群圖', 'Anatomy')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition relative ${
                showFilters || hasExtraFilter
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/45 text-[var(--accent)]'
                  : 'btn-ghost text-[var(--text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{bi('篩選', 'Filters')}</span>
              {hasExtraFilter && !showFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              )}
            </button>
          </div>
        </div>

        {/* Major Muscle Group Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup('all');
              setSelectedSub(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition ${
              selectedGroup === 'all'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'btn-ghost'
            }`}
          >
            {bi('全部', 'All')}
          </button>
          {MUSCLE_GROUP_ORDER.map((gid) => (
            <button
              key={gid}
              type="button"
              onClick={() => {
                setSelectedGroup(gid);
                setSelectedSub(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition ${
                selectedGroup === gid
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'btn-ghost'
              }`}
            >
              {getMuscleGroupName(gid, lang)}
            </button>
          ))}
        </div>

        {/* Sub-Muscle Chips when group is selected */}
        {subMuscleChips.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {subMuscleChips.map((sm) => (
              <button
                key={sm.id}
                type="button"
                onClick={() => setSelectedSub((prev) => (prev === sm.id ? null : sm.id))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  selectedSub === sm.id
                    ? 'bg-[var(--info-soft)] border-[var(--info)]/50 text-[var(--info)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {getSubMuscleName(sm.id, lang)}
              </button>
            ))}
          </div>
        )}

        {/* Secondary Filter Controls (Progressive Disclosure) */}
        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <select
              value={selectedEquipment}
              onChange={(e) => setSelectedEquipment(e.target.value as EquipmentType | 'all')}
              className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">{bi('所有器材', 'All Equipment')}</option>
              {(Object.keys(EQUIPMENT_LABELS) as EquipmentType[]).map((eq) => (
                <option key={eq} value={eq}>
                  {getEquipmentLabel(eq, lang)}
                </option>
              ))}
            </select>

            <select
              value={selectedResistance}
              onChange={(e) =>
                setSelectedResistance(e.target.value as ResistanceProfile | 'all')
              }
              className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">{bi('所有阻力曲線', 'All Profiles')}</option>
              {(Object.keys(RESISTANCE_LABELS) as ResistanceProfile[]).map((rp) => (
                <option key={rp} value={rp}>
                  {getResistanceLabel(rp, lang)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowThumbnails((s) => !s)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition ${
                showThumbnails
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--accent)]'
                  : 'btn-ghost'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{bi('預覽圖', 'Previews')}</span>
            </button>

            {showThumbnails && (
              <button
                type="button"
                onClick={() => setAutoAnimate((a) => !a)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition ${
                  autoAnimate
                    ? 'bg-[var(--info-soft)] border-[var(--info)]/50 text-[var(--info)]'
                    : 'btn-ghost'
                }`}
              >
                <Play className={`w-3.5 h-3.5 ${autoAnimate ? 'fill-current' : ''}`} />
                <span>{bi('輪播', 'Animate')}</span>
              </button>
            )}
          </div>
        )}

        {(selectedSub ||
          selectedGroup !== 'all' ||
          selectedEquipment !== 'all' ||
          selectedResistance !== 'all' ||
          onlyFavorites ||
          query) && (
          <div className="flex items-center justify-between text-xs pt-0.5">
            <span className="text-[var(--text-muted)]">
              {bi(`${filtered.length} 個動作`, `${filtered.length} results`)}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGroup('all');
                setSelectedSub(null);
                setSelectedEquipment('all');
                setSelectedResistance('all');
                setOnlyFavorites(false);
              }}
              className="text-[var(--accent)] hover:underline"
            >
              {bi('重設篩選', 'Reset filters')}
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Interactive Anatomical Map */}
      {showMap && (
        <div className="surface-card p-3.5">
          <MuscleMapSvg
            mode="filter"
            selectedMuscle={selectedSub}
            onSelectMuscle={handleSelectMapMuscle}
            compact
          />
        </div>
      )}

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="surface-card p-8 text-center text-sm text-[var(--text-secondary)]">
          {bi(
            '找不到符合條件的動作，試著清除部分篩選條件或右上角新增自訂動作。',
            'No matching exercises found. Try clearing some filters or adding a custom exercise above.'
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((ex) => {
            const ov = overridesMap[ex.id];
            const rx = getRecommendedPrescription(ex, profile, lang);
            const isSubPrimary = selectedSub ? ex.primaryMuscles.includes(selectedSub) : true;
            const subtitle = getExerciseSubtitle(ex, lang);
            const eqLabel = getEquipmentLabel(ex.equipment, lang);
            const compactEq = isEn ? eqLabel : eqLabel.split(' ')[0];

            return (
              <div
                key={ex.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveExercise(ex)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveExercise(ex);
                  }
                }}
                className="surface-card p-3.5 text-left hover:border-[var(--accent)] transition flex flex-col justify-between gap-2.5 cursor-pointer focus:outline-none focus:border-[var(--accent)]"
              >
                <div className="space-y-2">
                  {showThumbnails && (
                    <ExerciseThumbnail
                      exercise={ex}
                      size="card"
                      autoAnimate={autoAnimate}
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--text-primary)] leading-snug">
                        {getExerciseTitle(ex, lang)}
                      </div>
                      {subtitle && (
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {subtitle}
                        </div>
                      )}
                    </div>
                    {ov?.isFavorite && (
                      <Heart className="w-4 h-4 text-[var(--danger)] fill-current shrink-0" />
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {ex.primaryMuscles.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-semibold"
                      >
                        {formatCompactSubMuscle(m)}
                      </span>
                    ))}
                    {!isSubPrimary && selectedSub && (
                      <span className="px-2 py-0.5 rounded bg-[var(--info-soft)] text-[var(--info)] text-[10px]">
                        {bi('協同訓練', 'Synergist')}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px]">
                      {compactEq}
                    </span>
                    {ex.isCustom && (
                      <span className="px-2 py-0.5 rounded bg-[var(--ok-soft)] text-[var(--ok)] text-[10px]">
                        {bi('自訂', 'Custom')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono-num text-[var(--text-secondary)]">
                  {isEn
                    ? `${rx.setsMin}–${rx.setsMax} sets × ${rx.repMin}–${rx.repMax} reps`
                    : `${rx.setsMin}–${rx.setsMax}組 × ${rx.repMin}–${rx.repMax}下`}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Exercise Detail Modal */}
      {activeExercise && (
        <ExerciseDetailModal
          exercise={activeExercise}
          override={overridesMap[activeExercise.id]}
          profile={profile}
          allExercisesMap={allExercisesMap}
          onSaveOverride={(next) => handleSaveOverride(activeExercise.id, next)}
          onSelectExercise={(ex) => setActiveExercise(ex)}
          onEditCustom={(ex) => {
            setActiveExercise(null);
            setCustomModalEx(ex);
          }}
          onDeleteCustom={async (id) => {
            await db.customExercises.delete(id);
          }}
          onClose={() => setActiveExercise(null)}
        />
      )}

      {/* Custom Exercise Create/Edit Modal */}
      {customModalEx && (
        <CustomExerciseModal
          initial={customModalEx === 'new' ? undefined : customModalEx}
          onSave={async (ex) => {
            await db.customExercises.put(ex);
            setActiveExercise(ex);
          }}
          onClose={() => setCustomModalEx(null)}
        />
      )}
    </div>
  );
};
