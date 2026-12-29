import { useMemo, useState } from 'react';
import {
  getIndustryRelationship,
  INDUSTRY_DIRECTORS,
  INDUSTRY_FEMALE_ACTORS,
  INDUSTRY_MALE_ACTORS,
  IndustryCategory,
  isIndustryFriend,
} from '../game/industry';
import { getPersonLikeness } from '../game/likeness';
import { CharacterState, SheetRoute } from '../game/types';
import { AvatarSvg } from './AvatarSvg';
import { SheetRow } from './SheetShell';
import { StatBar } from './StatBar';

export function IndustryDirectoryView({
  s,
  push,
}: {
  s: CharacterState;
  push: (route: SheetRoute) => void;
}) {
  const [tab, setTab] = useState<IndustryCategory>('male');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const base =
      tab === 'male'
        ? INDUSTRY_MALE_ACTORS
        : tab === 'female'
          ? INDUSTRY_FEMALE_ACTORS
          : INDUSTRY_DIRECTORS;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q),
    );
  }, [tab, query]);

  const tabs: Array<{ id: IndustryCategory; label: string }> = [
    { id: 'male', label: `Male (${INDUSTRY_MALE_ACTORS.length})` },
    { id: 'female', label: `Female (${INDUSTRY_FEMALE_ACTORS.length})` },
    { id: 'director', label: `Directors (${INDUSTRY_DIRECTORS.length})` },
  ];

  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-3 py-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bb-surface-alt)] p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg py-1.5 text-[11.5px] font-bold transition-colors ${
                tab === t.id
                  ? 'bg-[var(--bb-brand)] text-white'
                  : 'text-[var(--bb-soft)] hover:text-[var(--bb-ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search actors or directors..."
          className="mt-2 w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-xs focus:border-[var(--bb-brand)] focus:outline-none"
        />
      </div>

      {list.length === 0 ? (
        <div className="p-8 text-center text-sm text-[var(--bb-soft)]">
          No matches found for “{query}”.
        </div>
      ) : (
        <div>
          {list.map((p) => {
            const rel = getIndustryRelationship(s, p);
            const friend = isIndustryFriend(s, p);
            const avatar = getPersonLikeness(
              p.name,
              p.category === 'director' ? 'Director' : 'Cast',
              p.gender,
            ).avatar;
            return (
              <SheetRow
                key={p.id}
                icon={
                  <AvatarSvg
                    avatar={avatar}
                    age={p.age}
                    gender={p.gender}
                    happiness={Math.max(40, rel)}
                    isEmployed
                    className="h-9 w-9"
                  />
                }
                title={`${p.name}${friend ? ' · Friend' : ''}`}
                subtitle={
                  <div className="space-y-1">
                    <div className="text-[11px] text-[var(--bb-soft)]">
                      {p.tag} · Age {p.age}
                    </div>
                    <StatBar label="Relationship" value={rel} showPercent={false} compact />
                  </div>
                }
                onClick={() => push({ type: 'industryMember', personId: p.id })}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
