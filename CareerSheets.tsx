import {
  CALLBACK_PROMPTS,
  COMMUNITY_COLLEGE_MAJORS,
  FILMS,
  FIRST_NAMES,
  FRANCHISES,
  FREELANCE_GIGS,
  getProjectMeta,
  GRAD_PROGRAMS,
  GradProgramDef,
  INTERVIEW_QUESTIONS,
  LAST_NAMES,
  MILITARY_BRANCHES,
  PART_TIME_JOBS,
  SCHOOL_CLUBS,
  SET_SCENES,
  SPECIAL_CAREERS,
  TV_SHOWS,
  UNI_MAJORS,
} from '../game/data';
import {
  addLog,
  auditionFit,
  buildFilmCast,
  bumpYearlyCount,
  createNpc,
  ensureFilmCast,
  ensurePeers,
  estimateRoleFee,
  generateTalentAgent,
  getActingLessonCost,
  getAgentCommissionPct,
  getAgentFitBonus,
  getLivingParents,
  getOrGenerateMovieOffers,
  getPerformanceCap,
  getReputation,
  getYearlyCount,
  makeJobListings,
  pickSetScenePopup,
  REAL_CAST_VERSION,
  restoreCoreStats,
  rollAuditionOutcome,
  rollParentActingLessonsApproval,
  scaleActingCourseCost,
  scaleActingGain,
  snapshotCoreStats,
  syncFilmRelationships,
} from '../game/engine';
import {
  getIndustryPerson,
  getIndustryRelationship,
  getPitchableFilms,
  isIndustryFriend,
  pitchDuoForFilm,
} from '../game/industry';
import { getPersonLikeness } from '../game/likeness';
import { FRANCHISE_FULL_CASTS, FILM_FULL_CASTS } from '../game/realCasts';
import { formatRoleLabel, pickFilmCharacterRole, TV_CHARACTERS } from '../game/roles';
import { CastMember, CharacterState, FilmRoleType, PopupRequest, RoleOffer, SheetRoute } from '../game/types';
import { clamp, formatMoney, pick, rand, uid } from '../game/utils';
import { AvatarSvg } from './AvatarSvg';
import { IndustryDirectoryView } from './IndustrySheet';
import { SheetRow, SheetSection } from './SheetShell';
import { StatBar } from './StatBar';

export interface SheetContext {
  state: CharacterState;
  push: (route: SheetRoute) => void;
  pop: () => void;
  closeAll: () => void;
  mutate: (fn: (draft: CharacterState) => void, popups?: PopupRequest[], confetti?: boolean) => void;
  notify: (p: PopupRequest) => void;
  toastInfo: (title: string, body: string, tone?: 'default' | 'good' | 'bad' | 'award', kicker?: string) => void;
  triggerConfetti: () => void;
  onStartNewLife: (custom?: boolean) => void;
  onContinueAsChild: (childId: string) => void;
  onToggleDark: () => void;
  darkMode: boolean;
}

export function renderCareerSheet(route: SheetRoute, ctx: SheetContext): { title: string; body: React.ReactNode } | null {
  const { state: s, push, closeAll, mutate, notify, toastInfo } = ctx;

  const HARD_ONCE_KEYS = /^(dramaSchool|methodIntensive|raise|gig_|privateReq|nurse)/;

  const getEffectiveCap = (key: string): number => {
    if (
      key === 'actingLessons' ||
      key === 'actingClasses' ||
      key === 'youthDrama' ||
      key === 'sceneStudy' ||
      key === 'dialectCoach'
    ) {
      return 3;
    }
    if (
      key === 'study' ||
      key === 'workHard' ||
      key === 'auditions'
    ) {
      return 2;
    }
    return 1;
  };

  const guardOnce = (key: string, fn: (draft: CharacterState) => void): boolean => {
    const count = getYearlyCount(s, key);
    if (HARD_ONCE_KEYS.test(key) && count >= 1) {
      return false;
    }
    const shouldHaveEffect = count < getEffectiveCap(key);
    mutate((d) => {
      bumpYearlyCount(d, key);
      if (shouldHaveEffect) {
        fn(d);
      } else {
        const snap = snapshotCoreStats(d);
        fn(d);
        restoreCoreStats(d, snap);
      }
    });
    return true;
  };

  const openFindAgentFlow = () => {
    if (s.agent) {
      push({ type: 'agent' });
      return;
    }
    const searchCost = 1500;
    notify({
      id: uid('pop'),
      kicker: 'Acting',
      cardStyle: 'red',
      showCloseX: true,
      icon: '🥸',
      title: 'Talent Agent',
      body: 'Start a search for a talent agent today!',
      rows: [{ label: 'Cost', value: formatMoney(searchCost) }],
      buttons: [
        {
          label: 'Look for an agent',
          variant: 'primary',
          onClick: () => {
            if (s.cash < searchCost) {
              notify({
                id: uid('pop'),
                cardStyle: 'blue',
                dismissibleBackdrop: true,
                title: 'Not enough',
                body: `You don't have enough money to find a talent agent.\n\nYou are ${formatMoney(searchCost - s.cash)} short.`,
                rows: [
                  { label: 'Cost', value: formatMoney(searchCost) },
                  { label: 'Bank Balance', value: formatMoney(s.cash) },
                ],
              });
              return;
            }
            const findOdds = clamp(
              0.28 + s.talent / 160 + s.fame / 140 + s.filmCredits.length * 0.08 + (getReputation(s) - 50) / 200,
              0.25,
              0.92,
            );
            mutate((d) => {
              d.cash -= searchCost;
              addLog(d, `I paid ${formatMoney(searchCost)} to search for a talent agent.`);
            });
            if (Math.random() > findOdds) {
              mutate((d) => {
                addLog(d, 'I was unable to find a talent agent willing to represent me.', 'bad');
              });
              notify({
                id: uid('pop'),
                cardStyle: 'blue',
                dismissibleBackdrop: true,
                title: 'No luck',
                body: 'You were unable to find anyone interested in becoming your talent agent.',
              });
              return;
            }
            const candidate = generateTalentAgent(s);
            const noun = candidate.gender === 'F' ? 'woman' : 'man';
            const objPron = candidate.gender === 'F' ? 'her' : 'him';
            const subjPron = candidate.gender === 'F' ? 'She' : 'He';
            const possPron = candidate.gender === 'F' ? 'her' : 'his';
            notify({
              id: uid('pop'),
              kicker: 'Acting',
              headerPerson: {
                name: candidate.name,
                age: candidate.age,
                gender: candidate.gender,
                avatar: candidate.avatar,
              },
              cardStyle: 'red',
              icon: '🥸',
              title: 'Talent Agent',
              body: `A ${noun} named ${candidate.name} has offered to represent you as your agent.\n\n${subjPron} promises to do ${possPron} best to faithfully represent you.`,
              rows: [
                { label: 'Age', value: String(candidate.age) },
                { label: 'Years of Experience', value: String(candidate.experienceYears) },
                { label: 'Commission', value: `${candidate.commissionPct.toFixed(1)}%` },
                { label: 'Famous Clients', value: candidate.famousClients.join(', ') },
              ],
              meters: [{ label: 'Reputation', value: candidate.reputation }],
              buttons: [
                {
                  label: `Hire ${objPron}`,
                  variant: 'primary',
                  onClick: () => {
                    mutate((d) => {
                      d.agent = true;
                      d.agentProfile = { ...candidate, relationship: candidate.relationship ?? rand(58, 78) };
                      d.roleOffers = [];
                      d.roleOffersAge = -1;
                      d.reputation = clamp((d.reputation ?? 50) + 3);
                      addLog(d, `I hired ${candidate.name} as my talent agent (${candidate.commissionPct.toFixed(1)}% commission).`, 'milestone');
                    });
                    notify({
                      id: uid('pop'),
                      cardStyle: 'blue',
                      dismissibleBackdrop: true,
                      title: 'Signed!',
                      body: `${candidate.name} is now your talent agent (${candidate.commissionPct.toFixed(1)}% cut). Studio films and major TV networks are now unlocked!`,
                    });
                  },
                },
                {
                  label: `Turn ${objPron} down`,
                  variant: 'secondary',
                  onClick: () => mutate((d) => addLog(d, `I turned down talent agent ${candidate.name}.`)),
                },
              ],
            });
          },
        },
      ],
    });
  };

  const openExtraSearchFlow = () => {
    if (s.age < 18) {
      toastInfo('Too Young', 'Background extra casting opens at age 18.');
      return;
    }
    const usedExtras = getYearlyCount(s, 'extra');
    if (usedExtras >= 3) {
      toastInfo('No More Calls', 'You already looked for extra gigs three times this year.');
      return;
    }
    notify({
      id: uid('pop'),
      kicker: 'Acting',
      cardStyle: 'red',
      showCloseX: true,
      icon: '👥',
      title: 'Extra',
      body: 'Look for an opportunity to work as an extra today!',
      buttons: [
        {
          label: 'Start a search',
          variant: 'primary',
          onClick: () => {
            mutate((d) => {
              bumpYearlyCount(d, 'extra');
            });
            const hitOdds = clamp(0.55 + s.looks / 250 + s.talent / 250, 0.45, 0.9);
            if (Math.random() > hitOdds) {
              mutate((d) => addLog(d, 'I looked for work as an extra but had no luck.'));
              notify({
                id: uid('pop'),
                cardStyle: 'blue',
                dismissibleBackdrop: true,
                title: 'No luck',
                body: 'You were unable to find an opportunity to work as an extra.',
              });
              return;
            }
            const isTv = Math.random() < 0.55;
            const proj = isTv ? pick(TV_SHOWS) : pick(FILMS);
            const meta = getProjectMeta(proj.title, proj.budgetM, proj.minAge, isTv ? 'TV' : 'Film');
            const part = pick([
              'a coffee shop patron',
              'a concert attendee',
              'a museum visitor',
              'a pool boy',
              'a dog walker',
              'a restaurant diner',
              'a background commuter',
              'an amusement park ride operator',
            ]);
            const pay = Math.round(rand(350, 1950) * (1 - getAgentCommissionPct(s) / 100));
            const gain = rand(2, 4);
            notify({
              id: uid('pop'),
              kicker: isTv ? 'Television' : 'Movie',
              cardStyle: 'red',
              icon: meta.icon,
              title: 'Extra Role',
              body: `You discovered an opportunity to work as an extra on ${isTv ? 'an episode of the TV show' : 'the upcoming film'} '${proj.title}'.`,
              rows: [
                { label: 'Compensation', value: formatMoney(pay) },
                { label: 'Role', value: `${part} (Extra)` },
                { label: isTv ? 'TV Show' : 'Movie', value: `${proj.title} (${meta.genre})` },
                { label: 'Budget', value: formatMoney(proj.budgetM * 1_000_000) },
                { label: 'Producer', value: meta.studio },
              ],
              buttons: [
                {
                  label: 'Take the opportunity',
                  variant: 'primary',
                  onClick: () => {
                    const nextExtraCredits = (s.extraCredits ?? 0) + 1;
                    mutate((d) => {
                      d.cash += pay;
                      d.extraCredits = (d.extraCredits ?? 0) + 1;
                      d.talent = clamp(d.talent + scaleActingGain(d, gain));
                      d.reputation = clamp((d.reputation ?? 50) + 1);
                      addLog(d, `I earned ${formatMoney(pay)} by playing ${part} in '${proj.title}'.`);
                    });

                    // Low-probability RNG discovery check: bypass auditions for a supporting role or unsolicited agent outreach!
                    const discoveryChance = clamp(
                      0.06 + (nextExtraCredits - 1) * 0.03 + (s.looks >= 70 ? 0.04 : 0) + (s.talent >= 40 ? 0.04 : 0),
                      0.06,
                      0.26,
                    );
                    const discovered = Math.random() < discoveryChance;

                    const showDiscoveryPopup = () => {
                      if (!discovered) return;
                      if (!s.agent && Math.random() < 0.55) {
                        const agentOffer = generateTalentAgent(s);
                        notify({
                          id: uid('pop'),
                          kicker: 'Discovered!',
                          headerPerson: {
                            name: agentOffer.name,
                            age: agentOffer.age,
                            gender: agentOffer.gender,
                            avatar: agentOffer.avatar,
                          },
                          cardStyle: 'green',
                          title: 'Agent Outreach!',
                          body: `${agentOffer.name} spotted you standing out on set of '${proj.title}' and wants to sign you immediately — no search fee required!`,
                          rows: [
                            { label: 'Experience', value: `${agentOffer.experienceYears} yrs` },
                            { label: 'Commission', value: `${agentOffer.commissionPct.toFixed(1)}%` },
                            { label: 'Notable Client', value: agentOffer.famousClients[0] ?? 'Various' },
                          ],
                          meters: [{ label: 'Reputation', value: agentOffer.reputation }],
                          buttons: [
                            {
                              label: 'Sign with them',
                              variant: 'primary',
                              onClick: () => {
                                mutate((d) => {
                                  d.agent = true;
                                  d.agentProfile = { ...agentOffer, relationship: rand(65, 82) };
                                  d.roleOffers = [];
                                  d.roleOffersAge = -1;
                                  addLog(d, `I was discovered on set and signed with talent agent ${agentOffer.name}!`, 'milestone');
                                });
                                toastInfo('Signed!', `${agentOffer.name} is now your talent agent.`, 'good');
                              },
                            },
                            { label: 'Decline', variant: 'secondary' },
                          ],
                        });
                        return;
                      }

                      if (!s.activeFilm && !s.workedThisYear) {
                        const candidateFilms = FILMS.filter(
                          (f) => !s.doneFilms[f.id] && s.age >= f.minAge && s.age <= f.maxAge && f.budgetM <= 45,
                        );
                        const pickFilm = candidateFilms.length ? pick(candidateFilms) : null;
                        const roleDef = pickFilm ? pickFilmCharacterRole(pickFilm.title, 'Supporting', s.gender) : null;
                        if (pickFilm && roleDef) {
                          const fMeta = getProjectMeta(pickFilm.title, pickFilm.budgetM, pickFilm.minAge, 'Film');
                          const offerFee = estimateRoleFee(s, pickFilm.budgetM, roleDef.role, 1);
                          notify({
                            id: uid('pop'),
                            kicker: 'Discovered!',
                            cardStyle: 'green',
                            icon: '🌟',
                            title: 'Surprise Contract Offer!',
                            body: `A casting producer noticed your presence on '${proj.title}' and bypassed auditions to offer you a formal contract for ${roleDef.characterName} in '${pickFilm.title}'!`,
                            rows: [
                              { label: 'Role', value: `${roleDef.characterName} (${roleDef.role})` },
                              { label: 'Movie', value: `${pickFilm.title} (${fMeta.genre})` },
                              { label: 'Director', value: pickFilm.director },
                              { label: 'Budget', value: formatMoney(pickFilm.budgetM * 1_000_000) },
                              { label: 'Compensation', value: formatMoney(offerFee) },
                            ],
                            buttons: [
                              {
                                label: 'Accept contract',
                                variant: 'primary',
                                onClick: () => {
                                  mutate((d) => {
                                    d.doneFilms[pickFilm.id] = true;
                                    d.workedThisYear = true;
                                    const baseRel = Math.round(48 + d.fame * 0.1 + (getReputation(d) - 50) * 0.2);
                                    const costarRel = clamp(baseRel + rand(-5, 6), 30, 76);
                                    const directorRel = clamp(baseRel + rand(-4, 8), 32, 78);
                                    d.activeFilm = {
                                      title: pickFilm.title,
                                      director: pickFilm.director,
                                      costarName: pickFilm.costar,
                                      budgetM: pickFilm.budgetM,
                                      quality: pickFilm.quality,
                                      role: roleDef.role,
                                      characterName: roleDef.characterName,
                                      replacesActor: roleDef.replacesActor,
                                      roleAgeRange: `${pickFilm.minAge}–${pickFilm.maxAge}`,
                                      payMult: 1,
                                      prep: 30,
                                      hype: 20,
                                      castRel: Math.round((costarRel + directorRel) / 2),
                                      costarRel,
                                      directorRel,
                                      castMembers: buildFilmCast(
                                        pickFilm.title,
                                        pickFilm.director,
                                        pickFilm.costar,
                                        roleDef.role,
                                        directorRel,
                                        costarRel,
                                        undefined,
                                        roleDef.replacesActor,
                                      ),
                                      castVersion: REAL_CAST_VERSION,
                                      used: {},
                                      uses: {},
                                    };
                                    addLog(d, `🌟 Discovered as an extra! I bypassed auditions to play ${roleDef.characterName} in '${pickFilm.title}'!`, 'milestone');
                                  });
                                  push({ type: 'myRole' });
                                },
                              },
                              { label: 'Pass on it', variant: 'secondary' },
                            ],
                          });
                        }
                      }
                    };

                    notify({
                      id: uid('pop'),
                      cardStyle: 'blue',
                      dismissibleBackdrop: !discovered,
                      title: pick(['Could you even see me?', 'Extra extra!']),
                      body: `You served as an extra by playing ${part} in ${isTv ? `an episode of the TV show '${proj.title}'` : `the upcoming film '${proj.title}'`}.`,
                      rows: [{ label: 'Compensation', value: formatMoney(pay) }],
                      ...(discovered
                        ? {
                            buttons: [
                              {
                                label: 'Continue',
                                variant: 'primary' as const,
                                onClick: showDiscoveryPopup,
                              },
                            ],
                          }
                        : {}),
                    });
                  },
                },
                {
                  label: 'Pass on it',
                  variant: 'secondary',
                  onClick: () => mutate((d) => addLog(d, `I passed on an extra role in '${proj.title}'.`)),
                },
              ],
            });
          },
        },
      ],
    });
  };

  const NO_CALLBACK_TITLES = [
    'Worth a shot',
    'No chance',
    "Keep on pushin'",
    'Left on read',
    'Shooters shoot',
    'Give me a chance...',
    'RUDE',
    'Probably not worth my time',
    "It's a numbers game",
  ];

  const pickRivalActor = (exclude?: string) => {
    const pool = FILMS.map((f) => f.costar).filter((n) => n && n !== exclude && n !== 'Original voice cast');
    return pick(pool) ?? 'a major A-list star';
  };

  const pickRejectionLine = (title: string, costar?: string) => {
    const rival = pickRivalActor(costar);
    if (s.fame < 15 && s.filmCredits.length === 0) {
      return pick([
        'They said they were looking to cast somebodies, not nobodies.',
        `They said they heard a rumor that ${rival} wanted the part, so they want to keep it open just in case.`,
        `They told you to audition for a role like this after you've had some more experience.`,
        `They said your audition lacked conviction.`,
      ]);
    }
    return pick([
      `They said the production needs more star power, so they're going with ${rival}.`,
      `They said they're looking for someone on par with ${rival} and sadly that isn't you.`,
      `They said they didn't think you fit the vision for '${title}'.`,
      `They said you didn't make it past the first round of cuts.`,
    ]);
  };

  if (route.type === 'job') {
    if (s.jailYears > 0) {
      return {
        title: 'Occupation',
        body: (
          <div className="p-6 text-center">
            <p className="text-4xl">🔒</p>
            <h3 className="font-display mt-3 text-xl font-bold">In Prison</h3>
            <p className="mt-1 text-sm text-[var(--bb-soft)]">
              {s.jailYears} year{s.jailYears === 1 ? '' : 's'} remaining on my sentence.
            </p>
            <button
              type="button"
              onClick={() => push({ type: 'prison' })}
              className="mt-5 rounded-xl bg-[var(--bb-brand)] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Open Prison Yard
            </button>
          </div>
        ),
      };
    }

    if (s.age < 5) {
      return {
        title: 'Occupation',
        body: (
          <div className="p-6 text-center">
            <p className="text-4xl">🧸</p>
            <h3 className="font-display mt-3 text-xl font-bold">Too young</h3>
            <p className="mt-1 text-sm text-[var(--bb-soft)]">
              School starts at age 5 and acting auditions begin at age 6.
            </p>
          </div>
        ),
      };
    }

    const isHigherEdu =
      s.education?.stage === 'community' ||
      s.education?.stage === 'university' ||
      s.education?.stage === 'grad';

    const confirmDropOut = () => {
      if (!s.education) return;
      if (s.age < 16 && !isHigherEdu) {
        toastInfo('Too young', 'I cannot drop out before age 16.');
        return;
      }
      notify({
        id: uid('pop'),
        title: 'Drop out?',
        body: 'Leaving early may limit future career options.',
        buttons: [
          { label: 'Stay enrolled', variant: 'secondary' },
          {
            label: 'Drop out',
            variant: 'danger',
            onClick: () => {
              mutate((d) => {
                d.education = null;
                if (!isHigherEdu) d.droppedOut = true;
                d.people = d.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
                addLog(d, 'I dropped out of school.', 'bad');
              });
            },
          },
        ],
      });
    };

    const enrollProgram = (
      name: string,
      stage: 'community' | 'university' | 'grad',
      years: number,
      cost: number,
    ) => {
      const parent = s.people.find(
        (p) => (p.role === 'Mother' || p.role === 'Father') && p.stats.Generosity >= 50 && p.money >= cost * 0.7,
      );
      const kicker =
        stage === 'community'
          ? 'Community College'
          : stage === 'grad'
            ? 'Graduate & Professional School'
            : 'University';
      notify({
        id: uid('pop'),
        kicker,
        title: `Pay Tuition · ${formatMoney(cost)}`,
        body: `How should I fund ${years} year${years === 1 ? '' : 's'} of ${name}?`,
        buttons: [
          ...(s.smarts >= 78 && s.grades >= 80
            ? [
                {
                  label: 'Scholarship (Free)',
                  variant: 'primary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I won a scholarship and enrolled in ${name}!`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(parent
            ? [
                {
                  label: `Parents pay (${parent.name})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      const p = d.people.find((x) => x.id === parent.id);
                      if (p) p.money = Math.max(0, p.money - cost);
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `My parents paid my tuition for ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(s.cash >= cost
            ? [
                {
                  label: `Pay cash (${formatMoney(cost)})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.cash -= cost;
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I paid cash and enrolled in ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          {
            label: 'Student Loan (repaid from salary)',
            variant: 'secondary',
            onClick: () => {
              mutate((d) => {
                d.studentLoan += cost;
                d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                d.work = null;
                ensurePeers(d, 'Classmate', 4);
                addLog(d, `I took out a ${formatMoney(cost)} student loan to study ${name}.`, 'milestone');
              });
              closeAll();
            },
          },
          { label: 'Cancel', variant: 'danger' },
        ],
      });
    };

    const handleGradProgramClick = (g: GradProgramDef) => {
      if (s.education) {
        toastInfo('Already Enrolled', `Finish or drop out of ${s.education.major ?? 'school'} first.`);
        return;
      }
      if (s.age < 18) {
        toastInfo('Too young', 'Higher education opens at age 18.');
        return;
      }
      const hasAnyMatching = !g.requiresAny || g.requiresAny.some((req) => s.degrees.includes(req));
      const needsUndergrad = !g.allowDirect && s.degrees.length === 0;
      if (needsUndergrad) {
        toastInfo('Not Qualified', `${g.name} requires a university degree first.`, 'bad');
        return;
      }
      if (!hasAnyMatching && !g.allowDirect) {
        toastInfo(
          'Not Qualified',
          `${g.name} requires one of these degrees: ${g.requiresAny!.join(', ')}.`,
          'bad',
        );
        return;
      }
      enrollProgram(g.degree, 'grad', g.years, g.cost);
    };

    const eduLabel = s.education
      ? s.education.stage === 'community' ||
        s.education.stage === 'university' ||
        s.education.stage === 'grad'
        ? `${s.education.major}`
        : s.education.isPrivate
          ? 'Private School'
          : 'Public School'
      : '';

    return {
      title: 'Occupation',
      body: (
        <div>
          {(s.education || s.work || s.activeFilm || s.partTime) && (
            <>
              <SheetSection title="Current" />
              {s.education && (
                <SheetRow
                  icon={isHigherEdu ? '🎓' : '🎒'}
                  title={eduLabel}
                  subtitle={<StatBar label="Grades" value={s.grades} compact />}
                  rightText={`${s.education.yearsLeft}y left`}
                  onClick={() => push({ type: 'school' })}
                />
              )}
              {s.activeFilm && (
                <SheetRow
                  icon="🎬"
                  title={s.activeFilm.title}
                  subtitle={`Filming now · ${formatRoleLabel(s.activeFilm.characterName, s.activeFilm.role)}`}
                  onClick={() => push({ type: 'myRole' })}
                />
              )}
              {s.work && (
                <SheetRow
                  icon={s.work.isMilitary ? '🪖' : '💼'}
                  title={s.work.title}
                  subtitle={<StatBar label="Performance" value={s.work.performance} compact />}
                  rightText={`${formatMoney(s.work.salary)}/yr`}
                  onClick={() => push({ type: 'myJob' })}
                />
              )}
              {s.partTime && (
                <SheetRow
                  icon={s.partTime.icon}
                  title={s.partTime.title}
                  subtitle="Part-time · tap to quit"
                  rightText={`${formatMoney(s.partTime.salary)}/yr`}
                  onClick={() =>
                    notify({
                      id: uid('pop'),
                      title: 'Quit part-time job?',
                      body: `Leave my role as ${s.partTime?.title}?`,
                      buttons: [
                        { label: 'Keep it', variant: 'secondary' },
                        {
                          label: 'Quit',
                          variant: 'danger',
                          onClick: () =>
                            mutate((d) => {
                              addLog(d, `I quit my part-time job as ${d.partTime?.title}.`);
                              d.partTime = null;
                            }),
                        },
                      ],
                    })
                  }
                />
              )}
            </>
          )}

          {/* 1. Special Careers (plural) */}
          <SheetSection title="Special Careers" />
          {SPECIAL_CAREERS.map((sc) => {
            if (sc.id === 'actor') {
              return (
                <SheetRow
                  key={sc.id}
                  icon={sc.icon}
                  title={sc.title}
                  subtitle={
                    s.age < 6
                      ? 'Auditions open at age 6'
                      : s.activeFilm
                        ? `Filming ${s.activeFilm.title}`
                        : `${s.filmCredits.length} credit${s.filmCredits.length === 1 ? '' : 's'}`
                  }
                  locked={s.age < 6}
                  onClick={() =>
                    s.age < 6
                      ? toastInfo('Too young', 'Auditions open at age 6.')
                      : push(s.activeFilm ? { type: 'myRole' } : { type: 'actor' })
                  }
                />
              );
            }
            return (
              <SheetRow
                key={sc.id}
                icon={sc.icon}
                title={sc.title}
                subtitle="Coming soon"
                locked
                onClick={() =>
                  toastInfo(sc.title, `${sc.title} career isn't playable yet — try Actor to build your fame!`)
                }
              />
            );
          })}

          {/* 2. Education (separate section) */}
          <SheetSection title="Education" />
          {s.education && (
            <SheetRow
              icon="🚪"
              title="Drop Out"
              subtitle={s.age < 16 && !isHigherEdu ? 'From age 16' : `Leave ${eduLabel}`}
              danger
              locked={s.age < 16 && !isHigherEdu}
              onClick={confirmDropOut}
            />
          )}
          <SheetRow
            icon="🏛️"
            title="University"
            subtitle={
              s.age < 18
                ? 'From age 18'
                : s.education
                  ? 'Finish current schooling first'
                  : '4-year bachelor’s degree'
            }
            locked={s.age < 18 || Boolean(s.education)}
            onClick={() => {
              if (s.age < 18) return toastInfo('Locked', 'University opens at age 18.');
              if (s.education) return toastInfo('Already Enrolled', `Finish or drop out of ${eduLabel} first.`);
              push({ type: 'uni' });
            }}
          />
          {GRAD_PROGRAMS.map((g) => {
            const lockedAge = s.age < 18;
            const enrolled = Boolean(s.education);
            const hasMatching = !g.requiresAny || g.requiresAny.some((req) => s.degrees.includes(req));
            const needsDegree = !g.allowDirect && s.degrees.length === 0;
            const locked = lockedAge || enrolled || needsDegree || (!hasMatching && !g.allowDirect);
            const sub = lockedAge
              ? 'From age 18'
              : enrolled
                ? 'Finish current schooling first'
                : needsDegree
                  ? 'Requires a university degree'
                  : !hasMatching && !g.allowDirect
                    ? `Needs: ${g.requiresAny!.join(' or ')}`
                    : `${g.years} yrs · ${g.degree} (${formatMoney(g.cost)})`;
            return (
              <SheetRow
                key={g.id}
                icon={g.icon}
                title={g.name}
                subtitle={sub}
                locked={locked}
                onClick={() => handleGradProgramClick(g)}
              />
            );
          })}
          <SheetRow
            icon="🏫"
            title="Community College"
            subtitle={
              s.age < 18
                ? 'From age 18'
                : s.education
                  ? 'Finish current schooling first'
                  : '2-year associate degree ($14,000)'
            }
            locked={s.age < 18 || Boolean(s.education)}
            onClick={() => {
              if (s.age < 18) return toastInfo('Locked', 'Community college opens at age 18.');
              if (s.education) return toastInfo('Already Enrolled', `Finish or drop out of ${eduLabel} first.`);
              push({ type: 'communityCollege' });
            }}
          />

          {/* 3. Jobs (separate section) */}
          <SheetSection title="Jobs" />
          <SheetRow
            icon="📋"
            title="Full-Time Jobs"
            subtitle={s.age < 18 ? 'From age 18' : s.work ? 'Manage current job' : 'Browse job listings'}
            locked={s.age < 18}
            onClick={() => {
              if (s.age < 18) {
                toastInfo('Locked', 'Full-time jobs start at age 18.');
                return;
              }
              if (!s.work && (s.jobListingsAge !== s.age || s.jobListings.length === 0)) {
                mutate((d) => {
                  d.jobListings = makeJobListings(d.age);
                  d.jobListingsAge = d.age;
                });
              }
              push(s.work ? { type: 'myJob' } : { type: 'board' });
            }}
          />
          <SheetRow
            icon="🕒"
            title="Part-Time Jobs"
            subtitle={s.age < 16 ? 'From age 16' : 'Flexible hourly work'}
            locked={s.age < 16}
            onClick={() =>
              s.age < 16 ? toastInfo('Locked', 'Part-time jobs start at age 16.') : push({ type: 'parts' })
            }
          />
          <SheetRow
            icon="🧢"
            title="Freelance Gigs"
            subtitle={s.age < 12 ? 'From age 12' : 'Quick cash on the side'}
            locked={s.age < 12}
            onClick={() =>
              s.age < 12 ? toastInfo('Locked', 'Freelance gigs start at age 12.') : push({ type: 'gigs' })
            }
          />
          <SheetRow
            icon="🪖"
            title="Military"
            subtitle={s.age < 18 ? 'From age 18' : s.work?.isMilitary ? `Serving in ${s.work.militaryBranch}` : 'Enlist or commission as an officer'}
            locked={s.age < 18}
            onClick={() => {
              if (s.age < 18) return toastInfo('Locked', 'Military enlistment starts at age 18.');
              if (s.work?.isMilitary) return push({ type: 'myJob' });
              push({ type: 'military' });
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'actor') {
    const rep = getReputation(s);
    const auditionsUsed = getYearlyCount(s, 'auditions');
    const auditionsLocked = s.workedThisYear || auditionsUsed >= 2;
    const agentRel = clamp(s.agentProfile?.relationship ?? 68);
    return {
      title: 'Actor',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[var(--bb-soft)]">
              <span>
                Age {s.age} · {s.age < 18 ? 'Minor (youth roles & parent negotiation)' : 'Adult (full studio eligibility)'}
              </span>
              {s.agent && <span className="text-emerald-600 dark:text-emerald-400">Agent Signed</span>}
            </div>
            <div className="space-y-2">
              <StatBar label="Acting Skill" value={s.talent} showPercent={false} />
              <StatBar label="Fame" value={s.fame} showPercent={false} />
              <StatBar label="Reputation" value={rep} showPercent={false} />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--bb-soft)]">
              <span>Credits: {s.filmCredits.length}</span>
              <span>·</span>
              <span>Oscars: {s.oscars}</span>
            </div>
          </div>
          {s.filmCredits.length > 0 && (
            <SheetRow
              icon="🎞️"
              title="Filmography"
              subtitle={`View your filmography (${s.filmCredits.length} credits)`}
              onClick={() => push({ type: 'filmography' })}
            />
          )}
          <SheetSection title="Activities" />
          <SheetRow
            icon="🥸"
            title={s.agent ? (s.agentProfile?.name ?? 'Talent Agent') : 'Agent'}
            subtitle={
              s.agent ? (
                <StatBar label="Relationship" value={agentRel} showPercent={false} compact />
              ) : (
                'Look for a talent agent'
              )
            }
            onClick={openFindAgentFlow}
          />
          <SheetRow
            icon="🎬"
            title="Audition — Movie Roles"
            subtitle={
              s.workedThisYear
                ? 'Already booked this year'
                : auditionsUsed >= 2
                  ? 'No open auditions left this year'
                  : 'Browse film & franchise auditions'
            }
            locked={auditionsLocked}
            onClick={() => {
              if (s.workedThisYear) {
                toastInfo('Booked', 'I already booked an acting project this year. Age up to audition again.');
                return;
              }
              if (auditionsUsed >= 2) {
                toastInfo('All Auditions Used', 'I already attended two auditions this year. Age up for new casting calls.');
                return;
              }
              if (
                s.roleOffersAge !== s.age ||
                s.roleOffers.length === 0 ||
                s.roleOffers.some((o) => !o.characterName)
              ) {
                mutate((d) => {
                  getOrGenerateMovieOffers(d);
                });
              }
              push({ type: 'movies' });
            }}
          />
          <SheetRow
            icon="📺"
            title="Audition — Television Roles"
            subtitle={
              s.workedThisYear
                ? 'Already booked this year'
                : auditionsUsed >= 2
                  ? 'No open auditions left this year'
                  : 'Audition for TV series'
            }
            locked={auditionsLocked}
            onClick={() => {
              if (s.workedThisYear) {
                toastInfo('Booked', 'I already booked an acting project this year. Age up to audition again.');
              } else if (auditionsUsed >= 2) {
                toastInfo('All Auditions Used', 'I already attended two auditions this year. Age up for new casting calls.');
              } else {
                push({ type: 'shows' });
              }
            }}
          />
          <SheetRow
            icon="👥"
            title="Extra"
            subtitle={s.age < 18 ? 'Available from age 18' : 'Try to become an extra'}
            locked={s.age < 18}
            onClick={openExtraSearchFlow}
          />
          <SheetRow
            icon="🎭"
            title="Acting Classes & Workshops"
            subtitle="Train acting craft, scene study & dialects"
            onClick={() => push({ type: 'train' })}
          />
          <SheetRow
            icon="🌟"
            title="The Industry"
            subtitle="100 male stars, 100 female stars & top 20 directors"
            onClick={() => push({ type: 'industry' })}
          />
          {s.filmCredits.length === 0 && (
            <SheetRow
              icon="🎞️"
              title="Filmography"
              subtitle="0 completed credits"
              onClick={() => push({ type: 'filmography' })}
            />
          )}
        </div>
      ),
    };
  }

  if (route.type === 'agent') {
    if (!s.agent) {
      return {
        title: 'Talent Agent',
        body: (
          <div className="p-6 text-center">
            <p className="text-4xl">🥸</p>
            <h3 className="font-display mt-3 text-xl font-bold">No Agent Signed</h3>
            <p className="mt-1 text-sm text-[var(--bb-soft)]">
              Hire a talent agent to unlock studio films, major TV networks, and higher audition fit.
            </p>
            <button
              type="button"
              onClick={openFindAgentFlow}
              className="mt-5 rounded-xl bg-[var(--bb-brand)] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Look for an agent ($1,500)
            </button>
          </div>
        ),
      };
    }

    const ag = s.agentProfile ?? generateTalentAgent(s);
    const rel = clamp(ag.relationship ?? 68);
    const fitBonus = getAgentFitBonus(s);
    const objPron = ag.gender === 'F' ? 'her' : 'him';
    const possPron = ag.gender === 'F' ? 'her' : 'his';

    const updateAgentRel = (
      title: string,
      relDelta: number,
      body: string,
      extra?: (d: CharacterState) => void,
      cardStyle: 'blue' | 'red' = relDelta >= 0 ? 'blue' : 'red',
    ) => {
      const nextRel = clamp(rel + relDelta);
      mutate((d) => {
        if (!d.agentProfile) d.agentProfile = { ...ag };
        d.agentProfile.relationship = clamp((d.agentProfile.relationship ?? 68) + relDelta);
        if (extra) extra(d);
      });
      notify({
        id: uid('pop'),
        cardStyle,
        dismissibleBackdrop: true,
        title,
        body,
        meters: [{ label: `${ag.name}'s Relationship`, value: nextRel }],
      });
    };

    const doAgentGift = () => {
      const gifts = [
        { label: 'Espresso & pastries', cost: 45, gain: rand(6, 11) },
        { label: 'Vintage wine bottle', cost: 250, gain: rand(12, 18) },
        { label: 'Designer leather briefcase', cost: 1800, gain: rand(20, 28) },
        { label: 'Luxury watch', cost: 8500, gain: rand(30, 42) },
      ];
      notify({
        id: uid('pop'),
        kicker: 'Agent',
        headerPerson: { name: ag.name, age: ag.age, gender: ag.gender, avatar: ag.avatar },
        cardStyle: 'red',
        showCloseX: true,
        title: `Gift for ${ag.name}`,
        body: 'Pick a thank-you gift to strengthen your working relationship.',
        buttons: gifts.map((g) => ({
          label: `${g.label} (${formatMoney(g.cost)})`,
          variant: 'secondary' as const,
          onClick: () => {
            if (s.cash < g.cost) {
              toastInfo('Not Enough Cash', `You need ${formatMoney(g.cost)} for ${g.label.toLowerCase()}.`, 'bad');
              return;
            }
            updateAgentRel(
              'Thoughtful Gift',
              g.gain,
              `You gifted ${ag.name} ${g.label.toLowerCase()}. They beamed and promised to prioritize your scripts!`,
              (d) => {
                d.cash -= g.cost;
                addLog(d, `I gave my agent ${ag.name} ${g.label.toLowerCase()} (${formatMoney(g.cost)}).`);
              },
            );
          },
        })),
      });
    };

    return {
      title: 'Agent',
      body: (
        <div>
          {/* Dedicated Agent profile & relationship card (strictly inside Agent tab) */}
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <div className="flex items-center gap-3.5">
              <div className="shrink-0 overflow-hidden rounded-full border-2 border-[var(--bb-line)] bg-[var(--bb-surface-alt)]">
                <AvatarSvg
                  avatar={ag.avatar}
                  age={ag.age}
                  gender={ag.gender}
                  happiness={rel}
                  isEmployed
                  className="h-14 w-14"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-lg font-bold text-[var(--bb-ink)]">
                  {ag.name}
                </div>
                <div className="text-xs font-medium text-[var(--bb-soft)]">
                  Talent Agent · Age {ag.age} · {ag.experienceYears} yrs exp
                </div>
                <div className="mt-1 truncate text-[11px] text-[var(--bb-soft)]">
                  Clients: {ag.famousClients.join(', ')}
                </div>
              </div>
            </div>
            <div className="mt-3.5 space-y-2">
              <StatBar label="Relationship" value={rel} showPercent={false} />
              <StatBar label="Reputation" value={ag.reputation} showPercent={false} />
            </div>
            <div className="mt-3 rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-xs">
              <span className="text-[var(--bb-soft)]">Commission: </span>
              <span className="font-bold text-[var(--bb-ink)]">{ag.commissionPct.toFixed(1)}%</span>
            </div>
          </div>

          <SheetSection title="Relationship" />
          <SheetRow
            icon="💬"
            title="Conversation"
            subtitle={`Chat with ${ag.name} about your career`}
            onClick={() => {
              const delta = rel >= 25 ? rand(4, 9) : rand(2, 6);
              const line = pick([
                `You and ${ag.name} swapped gossip about upcoming awards season contenders.`,
                `You discussed your dream roles and ${ag.name} took detailed notes.`,
                `${ag.name} shared tips on winning over tough casting directors.`,
              ]);
              updateAgentRel('Good Chat', delta, line, (d) => {
                addLog(d, `I had a conversation with my agent ${ag.name}.`);
              });
            }}
          />
          <SheetRow
            icon="🌟"
            title="Compliment"
            subtitle={`Praise ${possPron} hustle`}
            onClick={() => {
              const delta = rand(6, 12);
              updateAgentRel(
                'Complimented',
                delta,
                `${ag.name} grinned and said you're one of ${possPron} favorite clients.`,
                (d) => {
                  d.happiness = clamp(d.happiness + 2);
                  addLog(d, `I complimented my agent ${ag.name}.`);
                },
              );
            }}
          />
          <SheetRow
            icon="☕"
            title="Spend Time"
            subtitle={`Grab lunch with ${objPron}`}
            onClick={() => {
              const cost = 60;
              if (s.cash < cost) {
                toastInfo('Not Enough Cash', `Lunch costs ${formatMoney(cost)}.`);
                return;
              }
              const delta = rand(9, 15);
              updateAgentRel(
                'Quality Time',
                delta,
                `You spent an afternoon catching up over lunch with ${ag.name}. Both of you left energized!`,
                (d) => {
                  d.cash -= cost;
                  d.happiness = clamp(d.happiness + 4);
                  addLog(d, `I grabbed lunch with my agent ${ag.name}.`);
                },
              );
            }}
          />
          <SheetRow
            icon="🎁"
            title="Give Gift"
            subtitle="Send a thank-you gift"
            onClick={doAgentGift}
          />
          <SheetRow
            icon="😠"
            title="Insult"
            subtitle={`Criticize ${possPron} representation`}
            danger
            onClick={() => {
              const loss = rand(14, 24);
              const nextRel = clamp(rel - loss);
              if (nextRel <= 12) {
                mutate((d) => {
                  d.agent = false;
                  d.agentProfile = null;
                  d.roleOffers = [];
                  d.roleOffersAge = -1;
                  d.reputation = clamp((d.reputation ?? 50) - 5);
                  addLog(d, `After an ugly argument, my agent ${ag.name} dropped me as a client!`, 'bad');
                });
                notify({
                  id: uid('pop'),
                  cardStyle: 'red',
                  title: 'Dropped by Agent!',
                  body: `${ag.name} had enough of your insults and terminated your representation contract.`,
                });
                ctx.pop();
                return;
              }
              updateAgentRel(
                'Heated Argument',
                -loss,
                `You accused ${ag.name} of slacking off. Things got very tense between you two.`,
                (d) => {
                  addLog(d, `I insulted my agent ${ag.name}.`, 'bad');
                },
              );
            }}
          />

          <SheetSection title="Representation" />
          <SheetRow
            icon="📜"
            title="Ask for Auditions"
            subtitle="Job inquiry for fresh casting leads"
            onClick={() => {
              if (rel < 25) {
                toastInfo('Low Relationship', `${ag.name} isn't eager to call in favors right now. Improve your relationship first.`, 'bad');
                return;
              }
              if (getYearlyCount(s, 'agentInquiry') >= 2) {
                toastInfo('Already Checked', `${ag.name} is already working the phones for you this year.`);
                return;
              }
              const comp = ag.competence ?? ag.reputation;
              const hitChance = clamp(0.4 + (ag.reputation * 0.35 + comp * 0.4 + rel * 0.25) / 180, 0.38, 0.94);
              mutate((d) => {
                bumpYearlyCount(d, 'agentInquiry');
              });
              if (Math.random() > hitChance) {
                mutate((d) => addLog(d, `My agent ${ag.name} pitched me to casting directors, but nothing opened up.`));
                toastInfo('No Leads', `${ag.name} made calls all day, but studios passed for now.`, 'bad');
                return;
              }
              mutate((d) => {
                d.roleOffers = [];
                d.roleOffersAge = -1;
                d.auditionedKeys = [];
                getOrGenerateMovieOffers(d);
                addLog(d, `My agent ${ag.name} pulled a fresh batch of audition leads.`);
              });
              toastInfo('Fresh Pitches', `${ag.name} rounded up new audition leads for you!`, 'good');
            }}
          />
          <SheetRow
            icon="📉"
            title="Negotiate Lower Commission"
            subtitle={`Currently ${ag.commissionPct.toFixed(1)}%`}
            onClick={() => {
              if (ag.commissionPct <= 6.5) {
                toastInfo('Rock Bottom', `${ag.name} is already charging the lowest possible rate (6.5%).`);
                return;
              }
              const odds = clamp(0.28 + rel / 190 + s.fame / 250, 0.25, 0.85);
              if (Math.random() < odds) {
                const drop = Number((0.6 + Math.random() * 0.9).toFixed(1));
                const nextPct = Number(Math.max(6.5, ag.commissionPct - drop).toFixed(1));
                updateAgentRel(
                  'Lower Cut!',
                  -2,
                  `${ag.name} agreed to lower ${possPron} commission from ${ag.commissionPct.toFixed(1)}% to ${nextPct.toFixed(1)}%!`,
                  (d) => {
                    if (d.agentProfile) d.agentProfile.commissionPct = nextPct;
                    addLog(d, `${ag.name} lowered their commission cut to ${nextPct.toFixed(1)}%.`, 'milestone');
                  },
                );
              } else {
                updateAgentRel(
                  'Declined',
                  -rand(5, 9),
                  `${ag.name} refused to lower ${possPron} commission right now and seemed annoyed you asked.`,
                  (d) => {
                    addLog(d, `${ag.name} declined to lower their commission.`);
                  },
                );
              }
            }}
          />
          <SheetRow
            icon="✂️"
            title="Fire Agent"
            subtitle={`End contract with ${ag.name}`}
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: `Fire ${ag.name}?`,
                body: 'Ending representation drops your access to studio films and major TV networks until you hire a new agent.',
                buttons: [
                  { label: 'Keep agent', variant: 'secondary' },
                  {
                    label: 'Fire agent',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        d.agent = false;
                        d.agentProfile = null;
                        d.roleOffers = [];
                        d.roleOffersAge = -1;
                        addLog(d, `I fired my talent agent ${ag.name}.`, 'bad');
                      });
                      ctx.pop();
                      toastInfo('Contract Ended', `You parted ways with ${ag.name}.`);
                    },
                  },
                ],
              })
            }
          />
        </div>
      ),
    };
  }

  if (route.type === 'movies') {
    const offers: RoleOffer[] = s.roleOffers;
    const auditionsLeft = Math.max(0, 2 - getYearlyCount(s, 'auditions'));

    const openRole = (offer: RoleOffer) => {
      const fr = offer.franchiseId != null ? FRANCHISES[offer.franchiseId] : undefined;
      const film = offer.filmId != null ? FILMS[offer.filmId] : undefined;
      const title = fr ? fr.name : film!.title;
      const director = fr ? fr.films[0].director : film!.director;
      const budgetM = fr ? fr.films[0].budgetM : film!.budgetM;
      const quality = fr ? 82 : film!.quality;
      const minAge = fr ? fr.minAge : film!.minAge;
      const maxAge = fr ? fr.maxAge : film!.maxAge;
      const meta = getProjectMeta(title, budgetM, minAge, fr ? 'Franchise' : 'Film');
      const ageLabel = `Ages ${minAge}–${maxAge}${maxAge < 18 ? ' · Youth' : minAge >= 18 ? ' · Adult' : ''}`;
      const fameNeed = fr ? fr.fameNeeded : film!.fameNeeded - (offer.role === 'Lead' ? 0 : offer.role === 'Bit' ? 25 : 12);
      const fit = auditionFit(s, fameNeed, {
        role: offer.role,
        budgetM,
        isFranchise: Boolean(fr),
        minAge,
        maxAge,
      });
      const franchiseRoster = fr ? FRANCHISE_FULL_CASTS[fr.name] : undefined;
      const filmRoster = !fr && film ? FILM_FULL_CASTS[film.title] : undefined;
      const replaceKey = offer.replacesActor?.toLowerCase();
      const costarName = fr
        ? (franchiseRoster?.find((m) => !replaceKey || m.name.toLowerCase() !== replaceKey)?.name ??
            franchiseRoster?.[0]?.name ??
            `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`)
        : replaceKey && film!.costar.toLowerCase() === replaceKey
          ? (filmRoster?.find((m) => m.name.toLowerCase() !== replaceKey)?.name ?? film!.costar)
          : film!.costar;
      const roleLabel = formatRoleLabel(offer.characterName, offer.role);
      const rolePhrase = offer.characterName
        ? offer.characterName
        : `a ${offer.role.toLowerCase()} role`;

      const showSignedCard = (fee: number, assignedCostar: string) => {
        notify({
          id: uid('pop'),
          kicker: 'You',
          headerAvatar: true,
          cardStyle: 'red',
          icon: '🎬',
          title: offer.characterName ?? `${offer.role} Role`,
          body: `You signed a contract to play ${rolePhrase} in the upcoming film, '${title}'.`,
          rows: [
            { label: 'Role', value: `${roleLabel}${fr ? ` (${fr.length}-film deal)` : ''}` },
            { label: 'Movie', value: `${title} (${meta.genre})` },
            { label: 'Director', value: director },
            { label: 'Co-star', value: assignedCostar },
            { label: 'Producer', value: meta.studio },
            { label: 'Compensation', value: formatMoney(fee) },
          ],
          buttons: [
            {
              label: 'OK',
              variant: 'primary',
              onClick: () => push({ type: 'myRole' }),
            },
          ],
        });
      };

      const showOfferCard = (payMult: number, canNegotiate: boolean) => {
        const fee = estimateRoleFee(s, budgetM, offer.role, payMult);
        const backendPts =
          !fr && offer.role === 'Lead' && budgetM >= 25
            ? Number((0.02 + Math.min(0.03, s.fame / 2500)).toFixed(2))
            : offer.role === 'Lead' && fr
              ? 0.03
              : 0;
        notify({
          id: uid('pop'),
          kicker: fr ? 'Franchise' : 'Movie',
          cardStyle: 'red',
          icon: '📝',
          title: 'Contract Offer',
          body: `${meta.studio} has offered you a contract to play ${rolePhrase} in the upcoming film, '${title}'.`,
          rows: [
            { label: 'Compensation', value: formatMoney(fee) },
            ...(backendPts > 0 ? [{ label: 'Backend Deal', value: 'Includes share of net profit' }] : []),
            { label: 'Role', value: `${roleLabel} (${ageLabel})` },
            { label: 'Movie', value: `${title} (${meta.genre})` },
            { label: 'Rating', value: meta.rating },
            { label: 'Director', value: director },
            { label: 'Co-star', value: costarName },
            { label: 'Producer', value: meta.studio },
            { label: 'Budget', value: formatMoney(budgetM * 1_000_000) },
          ],
          buttons: [
            {
              label: 'Accept it',
              variant: 'primary',
              onClick: () => {
                mutate((d) => {
                  // Starting chemistry sits around 50%, influenced by Fame & Reputation
                  const baseRel = Math.round(44 + d.fame * 0.12 + (getReputation(d) - 50) * 0.22);
                  const costarRel = clamp(baseRel + rand(-6, 6), 28, 76);
                  const directorRel = clamp(baseRel + rand(-5, 7), 28, 78);
                  if (fr) {
                    const first = fr.films[0];
                    d.contracts[fr.id] = {
                      franchiseId: fr.id,
                      nextIndex: 0,
                      payMult,
                      waitYears: 0,
                      role: offer.role,
                      characterName: offer.characterName,
                      replacesActor: offer.replacesActor,
                    };
                    d.activeFilm = {
                      title: first.title,
                      director: first.director,
                      costarName,
                      budgetM: first.budgetM,
                      quality: rand(72, 90),
                      role: offer.role,
                      characterName: offer.characterName,
                      replacesActor: offer.replacesActor,
                      roleAgeRange: `${fr.minAge}–${fr.maxAge}`,
                      payMult,
                      franchiseId: fr.id,
                      prep: 32,
                      hype: 22,
                      backendPoints: backendPts || undefined,
                      castRel: Math.round((costarRel + directorRel) / 2),
                      costarRel,
                      directorRel,
                      castMembers: buildFilmCast(
                        first.title,
                        first.director,
                        costarName,
                        offer.role,
                        directorRel,
                        costarRel,
                        fr.id,
                        offer.replacesActor,
                      ),
                      castVersion: REAL_CAST_VERSION,
                      used: {},
                      uses: {},
                    };
                    addLog(d, `📝 I signed a ${fr.length}-film contract to play ${rolePhrase} in ${fr.name}!`, 'film');
                  } else if (film) {
                    d.doneFilms[film.id] = true;
                    d.activeFilm = {
                      title: film.title,
                      director: film.director,
                      costarName,
                      budgetM: film.budgetM,
                      quality: film.quality,
                      role: offer.role,
                      characterName: offer.characterName,
                      replacesActor: offer.replacesActor,
                      roleAgeRange: `${film.minAge}–${film.maxAge}`,
                      payMult,
                      prep: 30,
                      hype: 15,
                      backendPoints: backendPts || undefined,
                      castRel: Math.round((costarRel + directorRel) / 2),
                      costarRel,
                      directorRel,
                      castMembers: buildFilmCast(
                        film.title,
                        film.director,
                        costarName,
                        offer.role,
                        directorRel,
                        costarRel,
                        undefined,
                        offer.replacesActor,
                      ),
                      castVersion: REAL_CAST_VERSION,
                      used: {},
                      uses: {},
                    };
                    addLog(d, `📝 I signed to play ${rolePhrase} in ${film.title}.`, 'film');
                  }
                  d.workedThisYear = true;
                });
                showSignedCard(fee, costarName);
              },
            },
            ...(canNegotiate
              ? [
                  {
                    label:
                      s.age < 18
                        ? 'Parents negotiate for more money'
                        : s.agent
                          ? 'Agent negotiates for more money'
                          : 'Negotiate for more money',
                    variant: 'secondary' as const,
                    onClick: () => {
                      const agentRep = s.agentProfile?.reputation ?? 60;
                      const agentComp = s.agentProfile?.competence ?? agentRep;
                      const agentScore = agentRep * 0.5 + agentComp * 0.5;
                      const baseTolerance = s.agent
                        ? clamp(12 + Math.round(agentScore * 0.34) + Math.round(s.fame * 0.14), 15, 58)
                        : clamp(10 + Math.round(s.fame * 0.22), 12, 35);
                      notify({
                        id: uid('pop'),
                        kicker: 'Negotiation',
                        cardStyle: 'red',
                        icon: '💼',
                        title: `Counter-Offer for ${title}`,
                        body: `Current offer: ${formatMoney(fee)}. Push for a higher payout — ask too much and the studio may pull the offer!`,
                        slider: {
                          label: 'Counter-Offer Raise',
                          min: 5,
                          max: 60,
                          step: 5,
                          defaultValue: 20,
                          formatValue: (pct) => formatMoney(Math.round(fee * (1 + pct / 100))),
                          actionLabel: 'Submit Counter-Offer',
                          onConfirm: (askPct) => {
                            const tolerance = baseTolerance + rand(-8, 10);
                            if (askPct <= tolerance) {
                              toastInfo(
                                'Raise Approved!',
                                `${s.agent ? s.agentProfile?.name ?? 'Your agent' : s.age < 18 ? 'Your parents' : 'You'} got the studio to raise the offer!`,
                                'good',
                              );
                              showOfferCard(Number((payMult * (1 + askPct / 100)).toFixed(2)), false);
                            } else if (askPct <= tolerance + 16) {
                              toastInfo('Firm Offer', 'The studio rejected your counter and reverted to the original offer.');
                              showOfferCard(payMult, false);
                            } else {
                              mutate((d) => {
                                d.reputation = clamp((d.reputation ?? 50) - 4);
                                d.happiness = clamp(d.happiness - 4);
                                addLog(d, `The studio withdrew my offer for ${title} after I pushed too hard in negotiations.`, 'bad');
                              });
                              toastInfo('Offer Withdrawn', 'Your counter-offer pushed the studio too far and they revoked the role.', 'bad');
                            }
                          },
                        },
                      });
                    },
                  },
                ]
              : []),
            {
              label: 'Turn it down',
              variant: 'danger',
              onClick: () => mutate((d) => addLog(d, `I turned down ${title}.`)),
            },
          ],
        });
      };

      const startCallback = () => {
        const cb = pick(CALLBACK_PROMPTS);
        notify({
          id: uid('pop'),
          kicker: fr ? 'Franchise' : 'Callback',
          cardStyle: 'red',
          title: cb.title,
          body: `${cb.prompt}\n\n('${title}' — ${meta.studio})`,
          buttons: cb.choices.map((choice) => ({
            label: choice.label,
            variant: 'primary' as const,
            onClick: () => {
              const res = rollAuditionOutcome(s, fit, offer.role, budgetM, Boolean(fr), choice.mod + 8);
              if (res.outcome === 'reject') {
                mutate((d) => {
                  d.happiness = clamp(d.happiness - rand(3, 6));
                  addLog(d, `Callback for ${title}: ${choice.note} I lost the part in the final round.`, 'bad');
                });
                notify({
                  id: uid('pop'),
                  cardStyle: 'blue',
                  dismissibleBackdrop: true,
                  title: pick(['There are more roles in the sea', 'Missed the mark', 'Not a right fit', "You can't get every role"]),
                  body: `You were not offered the role of ${rolePhrase} in '${title}'.\n\n${pickRejectionLine(title, costarName)}`,
                });
              } else {
                mutate((d) => {
                  d.reputation = clamp((d.reputation ?? 50) + 2);
                  addLog(d, `Callback for ${title} (${roleLabel}): ${choice.note} I got the offer!`, 'milestone');
                });
                showOfferCard(1, true);
              }
            },
          })),
        });
      };

      const runAuditionAttempt = () => {
        const key = `film:${title}`;
        if ((s.auditionedKeys ?? []).includes(key)) {
          toastInfo('Already Auditioned', `You already reached out about '${title}' this year.`);
          return;
        }
        if (getYearlyCount(s, 'auditions') >= 2) {
          toastInfo('All Auditions Used', 'Age up to audition again next year.');
          return;
        }
        mutate((d) => {
          bumpYearlyCount(d, 'auditions');
          d.auditionedKeys = [...(d.auditionedKeys ?? []), key];
        });
        const res = rollAuditionOutcome(s, fit, offer.role, budgetM, Boolean(fr));
        if (res.outcome === 'offer') {
          mutate((d) => {
            addLog(d, `I nailed my audition for ${rolePhrase} in ${title} and received a contract offer!`, 'milestone');
          });
          showOfferCard(1, true);
        } else if (res.outcome === 'callback') {
          startCallback();
        } else {
          mutate((d) => {
            d.happiness = clamp(d.happiness - rand(3, 6));
            addLog(d, `I requested an audition for ${rolePhrase} in ${title} but did not get a call back.`, 'bad');
          });
          notify({
            id: uid('pop'),
            cardStyle: 'blue',
            dismissibleBackdrop: true,
            title: pick(NO_CALLBACK_TITLES),
            body: `You reached out to ${meta.studio} to request an audition for a ${offer.role.toLowerCase()} role${offer.characterName ? ` of ${offer.characterName}` : ''} in the upcoming film '${title}'.\n\nYou didn't get a call back.`,
          });
        }
      };

      notify({
        id: uid('pop'),
        kicker: fr ? 'Franchise' : 'Movie',
        cardStyle: 'red',
        showCloseX: true,
        icon: meta.icon,
        title,
        body: `Audition for a ${offer.role.toLowerCase()} role${offer.characterName ? ` as ${offer.characterName}` : ''} in the upcoming ${meta.genre.toLowerCase()} film '${title}' today!${
          s.age < 18 && meta.rating === 'R' ? '\n\nParental consent is required for this R-rated role.' : ''
        }`,
        rows: [
          {
            label: 'Role',
            value: `${offer.characterName ?? offer.role} (${ageLabel})`,
          },
          {
            label: 'Role Type',
            value: `${offer.role}${film?.oneOffVillain ? ' (one-off villain)' : ''}`,
          },
          { label: 'Movie', value: title },
          { label: 'Genre', value: meta.genre },
          { label: 'Rating', value: meta.rating },
          { label: 'Director', value: director },
          { label: 'Co-star', value: costarName },
          { label: 'Producer', value: meta.studio },
          { label: 'Budget', value: formatMoney(budgetM * 1_000_000) },
        ],
        meters: [
          { label: 'Script Quality', value: quality },
          { label: 'Your Fit', value: fit },
        ],
        buttons: [
          {
            label: s.age < 18 && meta.rating === 'R' ? 'Ask parents for consent & audition' : 'Request an audition for this role',
            variant: 'primary',
            onClick: () => {
              if (s.age < 18 && meta.rating === 'R') {
                const parent = s.people.find((p) => (p.role === 'Mother' || p.role === 'Father') && !p.diedAt);
                const consentChance = parent ? clamp(0.3 + parent.rel / 180, 0.25, 0.85) : 0.7;
                if (Math.random() > consentChance) {
                  mutate((d) => addLog(d, `My parents refused to let me audition for R-rated '${title}'.`, 'bad'));
                  notify({
                    id: uid('pop'),
                    cardStyle: 'blue',
                    dismissibleBackdrop: true,
                    title: 'Parental Veto',
                    body: `${parent?.name ?? 'Your parents'} said you are too young for an R-rated role in '${title}'.`,
                  });
                  return;
                }
              }
              runAuditionAttempt();
            },
          },
        ],
      });
    };

    return {
      title: 'Movie Roles',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--bb-soft)]">
            {s.age < 18 ? 'Youth casting calls' : 'Open casting calls'}
            {!s.agent && ' · Independent films'}
            {(s.studioBlacklistYears ?? 0) > 0 && ' · Major studios are passing for now'}
          </div>
          {offers.length ? (
            offers.map((o, i) => {
              const fr = o.franchiseId != null ? FRANCHISES[o.franchiseId] : undefined;
              const film = o.filmId != null ? FILMS[o.filmId] : undefined;
              const name = fr ? fr.name : film!.title;
              const q = fr ? 82 : film!.quality;
              const bM = fr ? fr.films[0].budgetM : film!.budgetM;
              const minA = fr ? fr.minAge : film!.minAge;
              const maxA = fr ? fr.maxAge : film!.maxAge;
              const meta = getProjectMeta(name, bM, minA, fr ? 'Franchise' : 'Film');
              return (
                <SheetRow
                  key={`${name}-${i}`}
                  icon={fr ? '⭐' : meta.icon}
                  title={name}
                  subtitle={
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--bb-ink)]">
                        {o.characterName ? `${o.characterName} · ${o.role} Role` : `${o.role} Role`}
                      </div>
                      <StatBar label="Script Quality" value={q} showPercent={false} compact />
                      <div className="text-[11px] text-[var(--bb-soft)]">
                        {meta.genre} · {meta.rating} · Ages {minA}–{maxA}
                      </div>
                    </div>
                  }
                  onClick={() => openRole(o)}
                />
              );
            })
          ) : (
            <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
              No open auditions match my age, fame, and experience right now. Train up or sign an agent.
            </div>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'shows') {
    const pickStableTvRole = (showTitle: string) => {
      const defs = TV_CHARACTERS[showTitle];
      if (!defs) return null;
      const matching = defs.filter((d) => d.gender === s.gender);
      if (matching.length === 0) return null;
      const seedStr = `${s.id}|${showTitle}`;
      let h = 0;
      for (let i = 0; i < seedStr.length; i += 1) h = (h * 33 + seedStr.charCodeAt(i)) >>> 0;
      return matching[h % matching.length];
    };
    const list = TV_SHOWS.map((v) => ({ show: v, charRole: pickStableTvRole(v.title) })).filter(
      ({ show: v, charRole }) => {
        if (!charRole) return false;
        if (s.age < v.minAge || s.age > v.maxAge) return false;
        if (s.fame < v.fameNeeded - 10) return false;
        // Without an agent, restrict to lower-budget TV series (< $60M)
        if (!s.agent && v.budgetM >= 60) return false;
        return true;
      },
    );
    return {
      title: 'Television Roles',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--bb-soft)]">
            {s.age < 18 ? 'Youth TV casting' : 'Open TV casting'}
            {!s.agent && ' · Major networks require an agent'}
          </div>
          {list.length ? (
            list.map(({ show: v, charRole }) => {
              const roleDef = charRole!;
              const roleLabel = formatRoleLabel(roleDef.name, roleDef.role);
              const meta = getProjectMeta(v.title, v.budgetM, v.minAge, 'TV');
              const fit = auditionFit(s, v.fameNeeded, { role: roleDef.role, budgetM: v.budgetM, minAge: v.minAge, maxAge: v.maxAge });
              return (
                <SheetRow
                  key={v.id}
                  icon={meta.icon}
                  title={v.title}
                  subtitle={
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--bb-ink)]">
                        {roleDef.name} · {roleDef.role} Role
                      </div>
                      <StatBar label="Script Quality" value={v.quality} showPercent={false} compact />
                      <div className="text-[11px] text-[var(--bb-soft)]">
                        {meta.genre} · {meta.rating} · {meta.studio} · Ages {v.minAge}–{v.maxAge}
                      </div>
                    </div>
                  }
                  onClick={() => {
                    notify({
                      id: uid('pop'),
                      kicker: 'TV Series',
                      cardStyle: 'red',
                      showCloseX: true,
                      icon: meta.icon,
                      title: v.title,
                      body: `Audition to play ${roleDef.name} in '${v.title}' today!`,
                      rows: [
                        { label: 'Role', value: `${roleDef.name} (Ages ${v.minAge}–${v.maxAge})` },
                        { label: 'Role Type', value: `${roleDef.role} · Series Regular` },
                        { label: 'Series', value: v.title },
                        { label: 'Genre', value: meta.genre },
                        { label: 'Rating', value: meta.rating },
                        { label: 'Creator', value: v.creator },
                        { label: 'Network', value: meta.studio },
                        { label: 'Episode Budget', value: formatMoney(v.budgetM * 1_000_000) },
                      ],
                      meters: [
                        { label: 'Script Quality', value: v.quality },
                        { label: 'Your Fit', value: fit },
                      ],
                      buttons: [
                        {
                          label: 'Request an audition for this role',
                          variant: 'primary',
                          onClick: () => {
                            const tvKey = `tv:${v.title}`;
                            if ((s.auditionedKeys ?? []).includes(tvKey)) {
                              toastInfo('Already Auditioned', `You already reached out about '${v.title}' this year.`);
                              return;
                            }
                            if (getYearlyCount(s, 'auditions') >= 2) {
                              toastInfo('All Auditions Used', 'Age up to audition again next year.');
                              return;
                            }
                            mutate((d) => {
                              bumpYearlyCount(d, 'auditions');
                              d.auditionedKeys = [...(d.auditionedKeys ?? []), tvKey];
                            });
                            if (Math.random() * 100 > clamp(fit + 12, 10, 94)) {
                              mutate((d) => {
                                d.happiness = clamp(d.happiness - rand(3, 6));
                                addLog(d, `I requested an audition for ${roleDef.name} in ${v.title} (TV) but did not get a call back.`, 'bad');
                              });
                              notify({
                                id: uid('pop'),
                                cardStyle: 'blue',
                                dismissibleBackdrop: true,
                                title: pick(NO_CALLBACK_TITLES),
                                body: `You reached out to ${meta.studio} to request an audition for ${roleDef.name} in '${v.title}'.\n\nYou didn't get a call back.`,
                              });
                              return;
                            }
                            const cb = pick(CALLBACK_PROMPTS);
                            notify({
                              id: uid('pop'),
                              kicker: 'Callback',
                              cardStyle: 'red',
                              title: cb.title,
                              body: `${cb.prompt}\n\n(${roleDef.name} in '${v.title}' — ${meta.studio})`,
                              buttons: cb.choices.map((choice) => ({
                                label: choice.label,
                                variant: 'primary' as const,
                                onClick: () => {
                                  if (Math.random() * 100 > clamp(fit + choice.mod, 5, 95)) {
                                    mutate((d) => {
                                      d.happiness = clamp(d.happiness - rand(3, 6));
                                      addLog(d, `TV callback for ${roleDef.name} in ${v.title}: ${choice.note} Passed on me.`, 'bad');
                                    });
                                    notify({
                                      id: uid('pop'),
                                      cardStyle: 'blue',
                                      dismissibleBackdrop: true,
                                      title: pick(['There are more roles in the sea', 'Missed the mark', 'Not a right fit']),
                                      body: `You were not offered the role of ${roleDef.name} in '${v.title}'.\n\n${pickRejectionLine(v.title)}`,
                                    });
                                    return;
                                  }
                                  const score = clamp(v.quality * 0.65 + s.talent * 0.35 + rand(-7, 7));
                                  const viewers = Number((((score / 10) ** 2) * (0.06 + Math.random() * 0.2) + s.fame / 20).toFixed(1));
                                  const episodes = pick([8, 10, 12, 16, 22]);
                                  const roleTierMult = roleDef.role === 'Lead' ? 1.0 : roleDef.role === 'Supporting' ? 0.48 : 0.16;
                                  const fameMult = 1 + (s.fame / 45) ** 1.45;
                                  const skillMult = 0.75 + s.talent / 120;
                                  const grossPerEp = Math.round(
                                    v.budgetM * 2_400 * roleTierMult * fameMult * skillMult * (s.age < 18 ? 0.55 : 1),
                                  );
                                  const commCut = 1 - getAgentCommissionPct(s) / 100;
                                  const perEpFee = Math.max(500, Math.round(grossPerEp * commCut));
                                  const fee = perEpFee * episodes;
                                  const repDelta = score >= 80 ? 5 : score >= 60 ? 2 : -3;
                                  const fameGain = Math.round(score / 10);
                                  mutate((d) => {
                                    d.workedThisYear = true;
                                    d.cash += fee;
                                    d.currentActingEarnings += fee;
                                    d.fame = clamp(d.fame + fameGain);
                                    d.reputation = clamp((d.reputation ?? 50) + repDelta);
                                    d.talent = clamp(d.talent + scaleActingGain(d, 3));
                                    d.filmCredits.unshift({
                                      id: uid('cr'),
                                      title: v.title,
                                      kind: 'TV',
                                      role: roleLabel,
                                      director: v.creator,
                                      age: d.age,
                                      fee,
                                      episodes,
                                      perEpFee,
                                      critics: score,
                                      viewersM: viewers,
                                      verdict: score >= 82 ? 'Hit Series' : score >= 62 ? 'Solid Run' : 'Canceled Early',
                                      criticQuote:
                                        score >= 82
                                          ? '“Must-watch television anchored by a magnetic performance.”'
                                          : score >= 62
                                            ? '“Easy, engaging viewing with clear potential for season two.”'
                                            : '“Struggles to hold viewer attention beyond the pilot.”',
                                      awards: [],
                                    });
                                    addLog(d, `I played ${roleDef.name} in '${v.title}' (${episodes} eps at ${formatMoney(perEpFee)}/ep, ${viewers}m viewers) and earned ${formatMoney(fee)}.`, 'film');
                                  }, undefined, score >= 82);
                                  notify({
                                    id: uid('pop'),
                                    kicker: 'You',
                                    headerAvatar: true,
                                    cardStyle: 'red',
                                    icon: '📺',
                                    title: roleDef.name,
                                    body: `Your run as ${roleDef.name} on '${v.title}' premiered on ${meta.studio}!`,
                                    rows: [
                                      { label: 'Role', value: roleLabel },
                                      { label: 'Series', value: `${v.title} (${meta.genre})` },
                                      { label: 'Creator', value: v.creator },
                                      { label: 'Network', value: meta.studio },
                                      { label: 'Season Length', value: `${episodes} episodes` },
                                      { label: 'Pay Per Episode', value: formatMoney(perEpFee) },
                                      { label: 'Viewers', value: `${viewers}m` },
                                      { label: 'Season Total', value: formatMoney(fee) },
                                    ],
                                    meters: [{ label: 'Critics', value: score }],
                                    buttons: [{ label: 'OK', variant: 'primary' }],
                                  });
                                  closeAll();
                                },
                              })),
                            });
                          },
                        },
                      ],
                    });
                  }}
                />
              );
            })
          ) : (
            <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
              No TV roles open for my current age and fame.
            </div>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'myRole') {
    const job = s.activeFilm;
    if (!job) {
      return {
        title: 'Occupation',
        body: (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            No active filming project right now.
          </div>
        ),
      };
    }

    const castMembers = ensureFilmCast(job);
    const meta = getProjectMeta(job.title, job.budgetM, s.age, job.franchiseId != null ? 'Franchise' : 'Film');
    const budgetBar = clamp(Math.round((Math.log10(Math.max(1, job.budgetM)) / Math.log10(350)) * 100), 10, 100);
    const genderLabel = s.gender === 'F' ? 'Female' : 'Male';
    const castRel = Math.round(castMembers.reduce((sum, m) => sum + m.rel, 0) / castMembers.length);
    const hype = clamp(job.hype ?? 15);
    const linesUsed = job.uses?.lines ?? (job.used.lines ? 1 : 0);
    const devUsed = job.uses?.dev ?? (job.used.dev ? 1 : 0);
    const rehearseUsed = job.uses?.rehearse ?? (job.used.rehearse ? 1 : 0);
    const pubUsed = job.uses?.pub ?? (job.used.pub ? 1 : 0);
    const perfCap = getPerformanceCap(s);

    const agentRel = clamp(s.agentProfile?.relationship ?? 68);

    const maybeTriggerSetScene = () => {
      if (Math.random() > 0.38) return null;
      const temp = structuredClone(s);
      if (!temp.activeFilm) return null;
      const scene = pickSetScenePopup(temp, () => {});
      if (!scene) return null;
      const titleSnap = temp.activeFilm.title;
      return {
        ...scene,
        buttons: scene.buttons?.map((b) => ({
          ...b,
          onClick: () => {
            const found = pick(SET_SCENES.filter((sc) => sc.title === scene.title));
            const choice = found?.choices.find((c) => c.label === b.label);
            if (!choice) return;
            mutate((d) => {
              if (!d.activeFilm) return;
              const members = ensureFilmCast(d.activeFilm);
              d.activeFilm.prep = clamp(d.activeFilm.prep + choice.prep);
              members.forEach((m) => {
                m.rel = clamp(m.rel + choice.castRel);
              });
              syncFilmRelationships(d.activeFilm);
              addLog(d, `On set of ${titleSnap}: ${choice.outcome}`, 'film');
            });
            toastInfo(scene.title, choice.outcome, choice.prep >= 0 && choice.castRel >= 0 ? 'good' : 'bad');
          },
        })),
      };
    };

    return {
      title: 'Job',
      body: (
        <div>
          <SheetRow
            icon={
              <AvatarSvg
                avatar={s.avatar}
                age={s.age}
                gender={s.gender}
                happiness={s.happiness}
                sick={s.illnesses.length > 0}
                inJail={s.jailYears > 0}
                isStudent={Boolean(s.education)}
                isEmployed={Boolean(s.work)}
                className="h-9 w-9"
              />
            }
            title={job.characterName ? `${job.characterName} (${job.role} Role)` : `${job.role} (${job.role} Role)`}
            subtitle={`${s.age}-Year Old ${genderLabel}`}
            onClick={() =>
              notify({
                id: uid('pop'),
                kicker: 'You',
                headerAvatar: true,
                cardStyle: 'red',
                icon: meta.icon,
                title: job.characterName ?? `${job.role} Role`,
                body: `Playing ${job.characterName ? `${job.characterName} (${job.role})` : `a ${job.role.toLowerCase()} role`} in '${job.title}'. Releases when you age up.`,
                rows: [
                  { label: 'Role', value: formatRoleLabel(job.characterName, job.role) },
                  { label: 'Movie', value: `${job.title} (${meta.genre})` },
                  { label: 'Director', value: job.director },
                  { label: 'Co-star', value: job.costarName ?? 'Cast' },
                  { label: 'Studio', value: meta.studio },
                  { label: 'Rating', value: meta.rating },
                  ...(job.backendPoints ? [{ label: 'Backend Deal', value: 'Includes share of net profit' }] : []),
                ],
                meters: [
                  { label: 'Preparation', value: job.prep },
                  { label: 'Hype / Buzz', value: hype },
                  { label: 'Cast & Crew', value: castRel },
                ],
              })
            }
          />
          <SheetRow
            icon={meta.icon}
            title={`${job.title} (Movie)`}
            subtitle={
              <StatBar
                label="Budget"
                value={budgetBar}
                toneOverride={job.budgetM < 15 ? 'warn' : 'good'}
                showPercent={false}
                compact
              />
            }
            onClick={() =>
              notify({
                id: uid('pop'),
                kicker: 'Movie',
                cardStyle: 'red',
                icon: meta.icon,
                title: job.title,
                body: `Currently filming — releases when you age up.${castRel < 30 ? '\n\nTension on set is getting out of hand.' : ''}`,
                rows: [
                  { label: 'Genre', value: meta.genre },
                  { label: 'Rating', value: meta.rating },
                  { label: 'Director', value: job.director },
                  { label: 'Co-stars', value: castMembers.filter((m) => m.role !== 'Director').slice(0, 3).map((m) => m.name).join(', ') },
                  { label: 'Producer', value: meta.studio },
                  { label: 'Budget', value: formatMoney(job.budgetM * 1_000_000) },
                ],
                meters: [
                  { label: 'Script Quality', value: job.quality },
                  { label: 'Preparation', value: job.prep },
                  { label: 'Hype / Buzz', value: hype },
                ],
              })
            }
          />
          <SheetSection title="Activities" />
          <SheetRow
            icon="🥸"
            title={s.agent ? (s.agentProfile?.name ?? 'Agent') : 'Agent'}
            subtitle={
              s.agent ? (
                <StatBar label="Relationship" value={agentRel} showPercent={false} compact />
              ) : (
                'Look for a talent agent'
              )
            }
            onClick={openFindAgentFlow}
          />
          <SheetRow
            icon="👥"
            title="Cast & Crew"
            subtitle={<StatBar label="Relationship" value={castRel} showPercent={false} compact />}
            onClick={() => push({ type: 'castAndCrew' })}
          />
          <SheetRow
            icon="🧠"
            title="Develop Character"
            subtitle="Go out in character"
            onClick={() => {
              if (devUsed >= 2) {
                toastInfo('Already Practiced', 'You already pushed this method exercise twice this year.');
                return;
              }
              const roll = s.talent * 0.55 + s.happiness * 0.45 + rand(-18, 18);
              const success = roll >= 52;
              const rawGain = success ? rand(22, 32) : 0;
              const nextPrep = Math.min(perfCap, clamp(job.prep + rawGain));
              const nextRel = success ? castRel : clamp(castRel - 10);
              const hitCap = success && nextPrep >= perfCap && perfCap < 100;
              const afterPop = maybeTriggerSetScene();
              mutate((d) => {
                if (!d.activeFilm) return;
                d.activeFilm.uses = { ...(d.activeFilm.uses ?? {}), dev: devUsed + 1 };
                d.activeFilm.used.dev = true;
                if (success) {
                  d.activeFilm.prep = Math.min(getPerformanceCap(d), clamp(d.activeFilm.prep + rawGain));
                  addLog(d, `I spent time in character preparing for '${job.title}'.`, 'film');
                } else {
                  const members = ensureFilmCast(d.activeFilm);
                  members.forEach((m) => { m.rel = clamp(m.rel - 10); });
                  syncFilmRelationships(d.activeFilm);
                  d.fame = clamp(d.fame + 5);
                  d.reputation = clamp((d.reputation ?? 50) - 6);
                  addLog(d, `My method acting for '${job.title}' got bizarre and made the tabloids.`, 'bad');
                }
              });
              notify({
                id: uid('pop'),
                kicker: job.title,
                cardStyle: success ? 'blue' : 'red',
                title: success
                  ? pick(['Development phase', 'BE the character', 'Put in the work. Put in the hours.'])
                  : 'Method Acting Backfire',
                body: success
                  ? `${pick([
                      'You went to the beach with friends and stayed in character the entire time.',
                      'You voluntarily spent time shadowing someone just like your character.',
                      'You lived as your character all week and found something electric.',
                    ])}${hitCap ? '\n\nYou feel like you reached the limit of what you can pull off with your current acting skill.' : ''}`
                  : 'You stayed in character at a restaurant and freaked everyone out. The tabloids loved it, but the cast did not.',
                meters: [
                  { label: 'Your Performance', value: nextPrep },
                  ...(success ? [] : [{ label: 'Cast & Crew', value: nextRel }]),
                ],
                buttons: [
                  {
                    label: 'OK',
                    variant: 'primary',
                    onClick: () => { if (afterPop) notify(afterPop); },
                  },
                ],
              });
            }}
          />
          <SheetRow
            icon="🤝"
            title="Rehearse with Cast"
            subtitle="Run scenes with co-stars & director"
            onClick={() => {
              if (rehearseUsed >= 2) {
                toastInfo('Already Rehearsed', 'You already rehearsed with the cast twice this year.');
                return;
              }
              const roll = s.talent * 0.45 + castRel * 0.45 + rand(-14, 18);
              const success = roll >= 42;
              const rawGain = success ? rand(10, 18) : 0;
              const nextPrep = Math.min(perfCap, clamp(job.prep + rawGain));
              const relDelta = success ? rand(6, 12) : -rand(4, 8);
              const nextRel = clamp(castRel + relDelta);
              const afterPop = maybeTriggerSetScene();
              mutate((d) => {
                if (!d.activeFilm) return;
                d.activeFilm.uses = { ...(d.activeFilm.uses ?? {}), rehearse: rehearseUsed + 1 };
                d.activeFilm.used.rehearse = true;
                const members = ensureFilmCast(d.activeFilm);
                members.forEach((m) => {
                  m.rel = clamp(m.rel + relDelta + rand(-2, 2));
                });
                syncFilmRelationships(d.activeFilm);
                if (success) {
                  d.activeFilm.prep = Math.min(getPerformanceCap(d), clamp(d.activeFilm.prep + rawGain));
                  addLog(d, `I ran scenes with the cast and director of '${job.title}'.`, 'film');
                } else {
                  addLog(d, `My cast rehearsal for '${job.title}' turned awkward and strained set morale.`, 'bad');
                }
              });
              notify({
                id: uid('pop'),
                kicker: job.title,
                cardStyle: success ? 'blue' : 'red',
                title: success ? 'Electric Chemistry' : 'Awkward Rehearsal',
                body: success
                  ? 'You locked in with your co-stars and director, sharpening key scenes and winning everyone over.'
                  : 'You clashed over blocking and timing, leaving the cast tense.',
                meters: [
                  { label: 'Your Performance', value: nextPrep },
                  { label: 'Cast & Crew', value: nextRel },
                ],
                buttons: [
                  {
                    label: 'OK',
                    variant: 'primary',
                    onClick: () => { if (afterPop) notify(afterPop); },
                  },
                ],
              });
            }}
          />
          <SheetRow
            icon="🎥"
            title="Filmography"
            subtitle="View your filmography"
            onClick={() => push({ type: 'filmography' })}
          />
          <SheetRow
            icon="🎭"
            title="Practice Lines"
            subtitle="Solo rehearsal on your dialogue"
            onClick={() => {
              if (linesUsed >= 2) {
                toastInfo('Already Rehearsed', 'You already drilled your lines twice this year.');
                return;
              }
              const roll = s.talent * 0.8 + rand(-18, 22);
              const success = roll >= 40;
              // Diminishing returns as performance rises above 55
              const dimScale = job.prep >= 72 ? 0.55 : job.prep >= 55 ? 0.78 : 1;
              const rawGain = success ? Math.max(4, Math.round(rand(15, 24) * dimScale)) : 0;
              const nextPrep = Math.min(perfCap, clamp(job.prep + rawGain));
              const nextRel = success ? castRel : clamp(castRel - 5);
              const hitCap = success && nextPrep >= perfCap && perfCap < 100;
              const afterPop = maybeTriggerSetScene();
              mutate((d) => {
                if (!d.activeFilm) return;
                d.activeFilm.uses = { ...(d.activeFilm.uses ?? {}), lines: linesUsed + 1 };
                d.activeFilm.used.lines = true;
                if (success) {
                  d.activeFilm.prep = Math.min(getPerformanceCap(d), clamp(d.activeFilm.prep + rawGain));
                  d.talent = clamp(d.talent + scaleActingGain(d, 1));
                  addLog(d, `I rehearsed my lines for '${job.title}'.`, 'film');
                } else {
                  const members = ensureFilmCast(d.activeFilm);
                  members.forEach((m) => { m.rel = clamp(m.rel - 5); });
                  syncFilmRelationships(d.activeFilm);
                  addLog(d, `I stumbled badly over my lines at rehearsal for '${job.title}'.`, 'bad');
                }
              });
              notify({
                id: uid('pop'),
                kicker: job.title,
                cardStyle: success ? 'blue' : 'red',
                title: success
                  ? pick(['Working on my delivery', 'We talking about practice?', 'Lines Nailed'])
                  : 'Rough Rehearsal',
                body: success
                  ? `${pick([
                      'You video-recorded yourself saying your lines and reviewed the recording for things you could improve.',
                      'You ran every scene until the cadence felt effortless.',
                      'You practiced your lines on a stranger sitting next to you and nailed the emotion.',
                    ])}${hitCap ? '\n\nMore solo drills alone won’t push this further — build your acting skill or try developing your character.' : ''}`
                  : 'You froze on the big monologue during table read and annoyed the room.',
                meters: [
                  { label: 'Your Performance', value: nextPrep },
                  ...(success ? [] : [{ label: 'Cast & Crew', value: nextRel }]),
                ],
                buttons: [
                  {
                    label: 'OK',
                    variant: 'primary',
                    onClick: () => { if (afterPop) notify(afterPop); },
                  },
                ],
              });
            }}
          />
          <SheetRow
            icon="📸"
            title="Publicity Stunt"
            subtitle="Draw attention to your film"
            onClick={() => {
              if (pubUsed >= 1) {
                toastInfo('Already Done', 'You already pulled a publicity stunt for this film.');
                return;
              }
              const roll = s.looks * 0.35 + s.fame * 0.35 + getReputation(s) * 0.3 + rand(-20, 22);
              const success = roll >= 48;
              const hypeGain = success ? rand(20, 35) : -15;
              const fameGain = success ? rand(5, 10) : 0;
              const nextHype = clamp(hype + hypeGain);
              const afterPop = maybeTriggerSetScene();
              mutate((d) => {
                if (!d.activeFilm) return;
                d.activeFilm.uses = { ...(d.activeFilm.uses ?? {}), pub: pubUsed + 1 };
                d.activeFilm.used.pub = true;
                d.activeFilm.hype = clamp((d.activeFilm.hype ?? 15) + hypeGain);
                if (success) {
                  d.fame = clamp(d.fame + fameGain);
                  addLog(d, `My publicity stunt for '${job.title}' went viral!`, 'milestone');
                } else {
                  d.reputation = clamp((d.reputation ?? 50) - 15);
                  addLog(d, `My publicity stunt for '${job.title}' backfired into a PR scandal.`, 'bad');
                }
              });
              notify({
                id: uid('pop'),
                kicker: job.title,
                cardStyle: success ? 'blue' : 'red',
                title: success ? 'Viral Press!' : 'PR Scandal!',
                body: success
                  ? 'Your stunt dominated entertainment headlines all week!'
                  : 'The stunt backfired horribly and sparked a backlash online.',
                meters: [{ label: 'Buzz', value: nextHype }],
                buttons: [
                  {
                    label: 'OK',
                    variant: 'primary',
                    onClick: () => { if (afterPop) notify(afterPop); },
                  },
                ],
              });
            }}
          />
          <SheetRow
            icon="🌟"
            title="The Industry"
            subtitle="Network with stars & top 20 directors"
            onClick={() => push({ type: 'industry' })}
          />
          <SheetRow
            icon="👋"
            title="Quit"
            subtitle="Storm off the set"
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: `Quit ${job.title}?`,
                body: 'Walking away forfeits your backend deal and could seriously hurt your reputation with major studios.',
                buttons: [
                  { label: 'Stay on set', variant: 'secondary' },
                  {
                    label: 'Quit film',
                    variant: 'danger',
                    onClick: () => {
                      const repLoss = rand(25, 40);
                      const chillYears = rand(2, 3);
                      mutate((d) => {
                        if (d.activeFilm?.franchiseId != null) {
                          delete d.contracts[d.activeFilm.franchiseId];
                          d.doneFranchises[d.activeFilm.franchiseId] = true;
                        }
                        d.activeFilm = null;
                        d.fame = clamp(d.fame - 8);
                        d.reputation = clamp((d.reputation ?? 50) - repLoss);
                        d.studioBlacklistYears = chillYears;
                        addLog(d, `I stormed off the set of '${job.title}'!`, 'bad');
                      });
                      closeAll();
                    },
                  },
                ],
              })
            }
          />
        </div>
      ),
    };
  }

  if (route.type === 'castAndCrew') {
    const job = s.activeFilm;
    if (!job) {
      return {
        title: 'Cast & Crew',
        body: (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            No active filming project right now.
          </div>
        ),
      };
    }

    const castMembers = ensureFilmCast(job);
    const director = castMembers.find((m) => m.role === 'Director');
    const castOnly = castMembers.filter((m) => m.role !== 'Director');

    const avatarForCast = (m: CastMember) =>
      getPersonLikeness(m.name, m.role === 'Director' ? 'Director' : 'Cast', m.gender).avatar;

    const isAlreadyFriend = (m: CastMember) =>
      Boolean(m.isFriend) ||
      s.people.some((p) => p.role === 'Friend' && !p.diedAt && p.name.toLowerCase() === m.name.toLowerCase());

    return {
      title: 'Cast & Crew',
      body: (
        <div>
          {director && (
            <SheetRow
              icon={
                <AvatarSvg
                  avatar={avatarForCast(director)}
                  age={director.age}
                  gender={director.gender}
                  happiness={director.rel}
                  isEmployed
                  className="h-9 w-9"
                />
              }
              title={`${director.name} (${director.role})${isAlreadyFriend(director) ? ' · Friend' : ''}`}
              subtitle={<StatBar label="Relationship" value={director.rel} showPercent={false} compact />}
              onClick={() => push({ type: 'castMember', memberId: director.id })}
            />
          )}
          <SheetSection title="Cast Members" />
          {castOnly.map((m) => (
            <SheetRow
              key={m.id}
              icon={
                <AvatarSvg
                  avatar={avatarForCast(m)}
                  age={m.age}
                  gender={m.gender}
                  happiness={m.rel}
                  isEmployed={m.role !== 'Extra'}
                  className="h-9 w-9"
                />
              }
              title={`${m.name} (${m.role})${isAlreadyFriend(m) ? ' · Friend' : ''}`}
              subtitle={<StatBar label="Relationship" value={m.rel} showPercent={false} compact />}
              onClick={() => push({ type: 'castMember', memberId: m.id })}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'industry') {
    return {
      title: 'The Industry',
      body: <IndustryDirectoryView s={s} push={push} />,
    };
  }

  if (route.type === 'industryMember') {
    const person = getIndustryPerson(route.personId);
    if (!person) {
      return {
        title: 'The Industry',
        body: (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            Profile not found.
          </div>
        ),
      };
    }

    const isDir = person.category === 'director';
    const rel = getIndustryRelationship(s, person);
    const friend = isIndustryFriend(s, person);
    const objPron = person.gender === 'F' ? 'her' : 'him';
    const possPron = person.gender === 'F' ? 'her' : 'his';
    const avatar = getPersonLikeness(
      person.name,
      isDir ? 'Director' : 'Cast',
      person.gender,
    ).avatar;

    const updateRel = (
      title: string,
      relDelta: number,
      body: string,
      extra?: (d: CharacterState) => void,
      cardStyle: 'blue' | 'red' = relDelta >= 0 ? 'blue' : 'red',
    ) => {
      const nextRel = clamp(rel + relDelta);
      mutate((d) => {
        if (!d.industryRels) d.industryRels = {};
        d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) + relDelta);
        const linked = d.people.find(
          (p) =>
            p.role === 'Friend' &&
            p.diedAt === undefined &&
            p.name.toLowerCase() === person.name.toLowerCase(),
        );
        if (linked) linked.rel = clamp(linked.rel + Math.round(relDelta * 0.75));
        if (extra) extra(d);
      });
      notify({
        id: uid('pop'),
        cardStyle,
        dismissibleBackdrop: true,
        title,
        body,
        meters: [{ label: `${person.name}'s Relationship`, value: nextRel }],
      });
    };

    const doBefriend = () => {
      if (friend) {
        toastInfo('Already Friends', `You and ${person.name} are already friends in Relationships!`);
        return;
      }
      const odds = clamp(0.24 + rel / 140 + s.fame / 280 + (s.reputation ?? 50) / 420, 0.2, 0.92);
      if (Math.random() < odds) {
        const gain = rand(12, 18);
        const nextRel = clamp(rel + gain);
        mutate((d) => {
          if (!d.industryRels) d.industryRels = {};
          d.industryRels[person.id] = nextRel;
          const npc = createNpc({
            name: person.name,
            role: 'Friend',
            gender: person.gender,
            rel: nextRel,
            fixedAge: person.age,
            sinceAge: d.age,
            jobTitle: isDir ? 'Director' : 'Actor',
          });
          d.people.push(npc);
          addLog(d, `I befriended ${person.name} in the industry!`, 'milestone');
        });
        notify({
          id: uid('pop'),
          cardStyle: 'blue',
          dismissibleBackdrop: true,
          headerPerson: { name: person.name, age: person.age, gender: person.gender, avatar, isEmployed: true },
          title: 'New Friend!',
          body: `${person.name} swapped numbers with you! You can now hang out anytime in Relationships.`,
          meters: [{ label: `${person.name}'s Relationship`, value: nextRel }],
        });
      } else {
        updateRel(
          'Polite Brush-Off',
          -rand(2, 5),
          `${person.name} smiled warmly and blamed a packed press tour, saying maybe you can catch up another time.`,
          (d) => addLog(d, `I tried to befriend ${person.name}, but they stayed distant.`),
          'red',
        );
      }
    };

    const doGift = () => {
      const gifts = [
        { label: 'Artisanal coffee & pastries', cost: 60, gain: rand(6, 10) },
        { label: 'Vintage champagne', cost: 350, gain: rand(12, 18) },
        { label: 'Limited-edition vinyl box set', cost: 1_800, gain: rand(18, 26) },
        { label: 'Luxury Swiss watch', cost: 12_000, gain: rand(26, 36) },
      ];
      notify({
        id: uid('pop'),
        kicker: isDir ? 'Director' : 'Industry Star',
        headerPerson: { name: person.name, age: person.age, gender: person.gender, avatar, isEmployed: true },
        cardStyle: 'red',
        showCloseX: true,
        title: `Gift for ${person.name}`,
        body: `Choose a thoughtful gift to send ${objPron}.`,
        buttons: gifts.map((g) => ({
          label: `${g.label} (${formatMoney(g.cost)})`,
          variant: 'secondary' as const,
          onClick: () => {
            if (s.cash < g.cost) {
              toastInfo('Not Enough Cash', `You need ${formatMoney(g.cost)} for ${g.label.toLowerCase()}.`, 'bad');
              return;
            }
            updateRel(
              'Thoughtful Gift',
              g.gain,
              `You sent ${person.name} ${g.label.toLowerCase()}. They texted you right away to say thanks!`,
              (d) => {
                d.cash -= g.cost;
                addLog(d, `I sent ${person.name} ${g.label.toLowerCase()} (${formatMoney(g.cost)}).`);
              },
            );
          },
        })),
      });
    };

    const doPitchDuo = () => {
      if (s.activeFilm) {
        toastInfo(
          'Already Filming',
          `Finish "${s.activeFilm.title}" before pitching a new film.`,
        );
        return;
      }
      if (s.workedThisYear) {
        toastInfo('Booked This Year', 'Age up before pitching another project.');
        return;
      }
      const films = getPitchableFilms(s, person);
      if (films.length === 0) {
        toastInfo('No Eligible Films', 'No matching scripts are open for pitching right now.');
        return;
      }
      notify({
        id: uid('pop'),
        kicker: isDir ? `Pitch to ${person.name}` : `Duo Pitch with ${person.name}`,
        headerPerson: { name: person.name, age: person.age, gender: person.gender, avatar, isEmployed: true },
        showCloseX: true,
        title: isDir ? `Pitch Yourself to ${person.name}` : `Pitch You & ${person.name}`,
        body: isDir
          ? `Choose a project to pitch yourself for with ${person.name}:`
          : `Pick a movie to pitch the two of you together as a duo:`,
        buttons: films.slice(0, 6).map((film) => ({
          label: `${film.title} ($${film.budgetM}M)`,
          variant: 'secondary' as const,
          onClick: () => {
            const pitchKey = `duoPitch_${person.id}_${film.id}`;
            if (getYearlyCount(s, pitchKey) >= 1) {
              toastInfo('Already Pitched', `You already pitched "${film.title}" with ${person.name} this year.`);
              return;
            }
            const res = pitchDuoForFilm(s, person, film);
            if (res.approved) {
              const commPct = s.agent ? getAgentCommissionPct(s) : 0;
              const netFee = Math.round(res.fee * (1 - commPct / 100));
              const directorName = isDir ? person.name : film.director;
              const costarName = isDir ? film.costar : person.name;
              const directorRel = isDir ? rel : clamp(rand(45, 70));
              const costarRel = isDir ? clamp(rand(45, 70)) : rel;
              mutate((d) => {
                bumpYearlyCount(d, pitchKey);
                if (!d.industryRels) d.industryRels = {};
                d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) + rand(8, 14));
                d.cash += netFee;
                d.workedThisYear = true;
                d.doneFilms[film.id] = true;
                d.activeFilm = {
                  title: film.title,
                  director: directorName,
                  costarName,
                  budgetM: film.budgetM,
                  quality: clamp(film.quality + rand(-4, 6)),
                  role: res.role,
                  characterName: res.characterName,
                  replacesActor: res.replacesActor,
                  roleAgeRange: `${film.minAge}–${film.maxAge}`,
                  payMult: 1,
                  prep: 34,
                  hype: 30,
                  castRel: Math.round((costarRel + directorRel) / 2),
                  costarRel,
                  directorRel,
                  castMembers: buildFilmCast(
                    film.title,
                    directorName,
                    costarName,
                    res.role,
                    directorRel,
                    costarRel,
                    undefined,
                    res.replacesActor,
                  ),
                  castVersion: REAL_CAST_VERSION,
                  used: {},
                };
                addLog(
                  d,
                  isDir
                    ? `${person.name} cast me as ${res.characterName} in "${film.title}" (${formatMoney(netFee)}).`
                    : `I pitched "${film.title}" with ${person.name} as a duo and we got greenlit (${formatMoney(netFee)})!`,
                  'film',
                );
              });
              notify({
                id: uid('pop'),
                kicker: 'Greenlit!',
                cardStyle: 'blue',
                title: res.title,
                body: `${res.body} Signed for ${formatMoney(netFee)}${commPct > 0 ? ` (after ${commPct}% agent commission)` : ''}.`,
              });
              push({ type: 'myRole' });
            } else {
              mutate((d) => {
                bumpYearlyCount(d, pitchKey);
                if (!d.industryRels) d.industryRels = {};
                d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) - rand(2, 5));
                addLog(d, `My pitch for "${film.title}" with ${person.name} was passed on.`);
              });
              notify({
                id: uid('pop'),
                kicker: 'Pitch Passed',
                cardStyle: 'red',
                dismissibleBackdrop: true,
                title: res.title,
                body: res.body,
              });
            }
          },
        })),
      });
    };

    return {
      title: person.name,
      body: (
        <div>
          <div className="flex items-center gap-3 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <AvatarSvg
              avatar={avatar}
              age={person.age}
              gender={person.gender}
              happiness={Math.max(40, rel)}
              isEmployed
              className="h-14 w-14 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-display truncate text-base font-extrabold">
                {person.name}
                {friend && (
                  <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Friend
                  </span>
                )}
              </h3>
              <div className="text-xs text-[var(--bb-soft)]">
                {isDir ? 'Director' : 'Actor'} · {person.tag} · Age {person.age}
              </div>
              <div className="mt-2">
                <StatBar label="Relationship" value={rel} showPercent={false} compact />
              </div>
            </div>
          </div>

          <SheetSection title="Collaboration" />
          <SheetRow
            icon="🎬"
            title={isDir ? 'Pitch Yourself for a Film' : 'Pitch Us as a Duo'}
            subtitle={
              s.activeFilm
                ? `Finish "${s.activeFilm.title}" first`
                : isDir
                  ? `Pitch to star in a film directed by ${person.name}`
                  : `Pitch you & ${person.name} together for a film`
            }
            locked={Boolean(s.activeFilm) || s.workedThisYear}
            onClick={doPitchDuo}
          />

          <SheetSection title="Interact" />
          <SheetRow
            icon={friend ? '💛' : '🤝'}
            title={friend ? 'Already Friends' : 'Befriend'}
            subtitle={
              friend
                ? 'Added to your Relationships tab'
                : `Try to become real friends with ${objPron}`
            }
            onClick={doBefriend}
          />
          <SheetRow
            icon="💬"
            title="Conversation"
            subtitle={`Chat with ${person.name} about movies`}
            onClick={() =>
              guardOnce(`indTalk_${person.id}`, (d) => {
                const line = pick([
                  `You and ${person.name} traded wild stories from past film sets.`,
                  `You talked favorite movies and dream scripts with ${person.name}.`,
                  `${person.name} laughed at your audition horror story and offered great advice.`,
                ]);
                if (!d.industryRels) d.industryRels = {};
                d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) + rand(5, 11));
                addLog(d, `I had a great conversation with ${person.name}.`);
                toastInfo('Conversation', line, 'good');
              })
            }
          />
          <SheetRow
            icon="🌟"
            title="Compliment"
            subtitle={`Praise ${possPron} iconic work`}
            onClick={() =>
              guardOnce(`indComp_${person.id}`, (d) => {
                const hit = Math.random() < 0.85;
                if (!d.industryRels) d.industryRels = {};
                const delta = hit ? rand(7, 13) : -rand(3, 7);
                d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) + delta);
                addLog(
                  d,
                  hit
                    ? `I complimented ${person.name} and made ${objPron} smile.`
                    : `My compliment to ${person.name} came off a bit awkward.`,
                  hit ? 'normal' : 'bad',
                );
                toastInfo(
                  hit ? 'Warm Reaction' : 'Awkward Moment',
                  hit
                    ? `${person.name} genuinely appreciated the compliment.`
                    : `${person.name} thought you were laying it on a little thick.`,
                  hit ? 'good' : 'bad',
                );
              })
            }
          />
          <SheetRow
            icon="☕"
            title="Hang Out"
            subtitle="Grab coffee or hit a private screening"
            onClick={() =>
              guardOnce(`indHang_${person.id}`, (d) => {
                const delta = rand(9, 16);
                if (!d.industryRels) d.industryRels = {};
                d.industryRels[person.id] = clamp((d.industryRels[person.id] ?? rel) + delta);
                d.happiness = clamp(d.happiness + 4);
                addLog(d, `I hung out with ${person.name} at a private screening.`);
                toastInfo('Great Time', `You and ${person.name} hit it off over coffee after the screening!`, 'good');
              })
            }
          />
          <SheetRow
            icon="🎁"
            title="Give Gift"
            subtitle="Send something thoughtful"
            onClick={doGift}
          />
          <SheetRow
            icon="😤"
            title="Argue"
            subtitle="Start industry drama"
            danger
            onClick={() =>
              updateRel(
                'Heated Words',
                -rand(12, 22),
                `You got into a sharp argument with ${person.name}. Word spread around town fast.`,
                (d) => {
                  d.reputation = clamp((d.reputation ?? 50) - rand(2, 5));
                  addLog(d, `I got into an argument with ${person.name}.`, 'bad');
                },
                'red',
              )
            }
          />
        </div>
      ),
    };
  }

  if (route.type === 'castMember') {
    const job = s.activeFilm;
    const castMembers = job ? ensureFilmCast(job) : [];
    const m = castMembers.find((x) => x.id === route.memberId);
    if (!job || !m) {
      return {
        title: 'Cast & Crew',
        body: (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            This person is no longer on set.
          </div>
        ),
      };
    }

    const isDir = m.role === 'Director';
    const rel = clamp(m.rel);
    const objPron = m.gender === 'F' ? 'her' : 'him';
    const possPron = m.gender === 'F' ? 'her' : 'his';
    const memberAvatar = getPersonLikeness(m.name, isDir ? 'Director' : 'Cast', m.gender).avatar;
    const existingFriend = s.people.find(
      (p) => p.role === 'Friend' && !p.diedAt && p.name.toLowerCase() === m.name.toLowerCase(),
    );
    const isFriend = Boolean(m.isFriend || existingFriend);

    const updateMemberRel = (
      title: string,
      relDelta: number,
      prepDelta: number,
      body: string,
      extra?: (d: CharacterState) => void,
      cardStyle: 'blue' | 'red' = relDelta >= 0 ? 'blue' : 'red',
    ) => {
      const nextRel = clamp(rel + relDelta);
      mutate((d) => {
        if (!d.activeFilm) return;
        const members = ensureFilmCast(d.activeFilm);
        const target = members.find((x) => x.id === m.id);
        if (!target) return;
        target.rel = clamp(target.rel + relDelta);
        if (prepDelta !== 0) {
          d.activeFilm.prep = clamp(d.activeFilm.prep + prepDelta);
        }
        syncFilmRelationships(d.activeFilm);
        // Keep synced if already in Relationships as a friend
        const linked = d.people.find(
          (p) => p.role === 'Friend' && !p.diedAt && p.name.toLowerCase() === m.name.toLowerCase(),
        );
        if (linked) linked.rel = clamp(linked.rel + Math.round(relDelta * 0.6));
        if (extra) extra(d);
      });
      notify({
        id: uid('pop'),
        cardStyle,
        dismissibleBackdrop: true,
        title,
        body,
        meters: [
          { label: `${m.name}'s Relationship`, value: nextRel },
          ...(prepDelta !== 0 ? [{ label: 'Preparation', value: clamp(job.prep + prepDelta) }] : []),
        ],
      });
    };

    const doMemberGift = () => {
      const gifts = [
        { label: 'Espresso & pastries', cost: 45, gain: rand(6, 11) },
        { label: 'Vintage wine bottle', cost: 250, gain: rand(12, 18) },
        { label: 'Designer leather bag', cost: 1500, gain: rand(18, 26) },
        { label: 'Luxury watch', cost: 8500, gain: rand(28, 38) },
      ];
      notify({
        id: uid('pop'),
        kicker: m.role,
        headerPerson: { name: m.name, age: m.age, gender: m.gender, avatar: memberAvatar, isEmployed: true },
        cardStyle: 'red',
        showCloseX: true,
        title: `Gift for ${m.name}`,
        body: `Pick a thoughtful gift for your ${isDir ? 'director' : 'co-star'}.`,
        buttons: gifts.map((g) => ({
          label: `${g.label} (${formatMoney(g.cost)})`,
          variant: 'secondary' as const,
          onClick: () => {
            if (s.cash < g.cost) {
              toastInfo('Not Enough Cash', `You need ${formatMoney(g.cost)} for ${g.label.toLowerCase()}.`, 'bad');
              return;
            }
            updateMemberRel(
              'Thoughtful Gift',
              g.gain,
              0,
              `You gifted ${m.name} ${g.label.toLowerCase()}. They loved the gesture!`,
              (d) => {
                d.cash -= g.cost;
                addLog(d, `On set of ${job.title}, I gave ${m.name} ${g.label.toLowerCase()} (${formatMoney(g.cost)}).`, 'film');
              },
            );
          },
        })),
      });
    };

    const doBefriend = () => {
      if (isFriend) {
        toastInfo('Already Friends', `You and ${m.name} are already friends. You can visit them in Relationships!`);
        return;
      }
      const odds = clamp(0.28 + rel / 145 + s.fame / 300 + s.looks / 450, 0.22, 0.94);
      if (Math.random() < odds) {
        mutate((d) => {
          if (d.activeFilm) {
            const members = ensureFilmCast(d.activeFilm);
            const target = members.find((x) => x.id === m.id);
            if (target) {
              target.isFriend = true;
              target.rel = clamp(target.rel + rand(10, 16));
              syncFilmRelationships(d.activeFilm);
            }
          }
          const already = d.people.some(
            (p) => p.role === 'Friend' && !p.diedAt && p.name.toLowerCase() === m.name.toLowerCase(),
          );
          if (!already) {
            d.people.push(
              createNpc({
                name: m.name,
                role: 'Friend',
                gender: m.gender,
                fixedAge: m.age,
                sinceAge: d.age,
                rel: clamp(rel + 12, 55, 92),
                jobTitle: isDir ? 'Film Director' : 'Actor',
              }),
            );
          }
          d.happiness = clamp(d.happiness + 6);
          addLog(d, `I befriended ${m.name} while filming '${job.title}'!`, 'milestone');
        });
        notify({
          id: uid('pop'),
          cardStyle: 'blue',
          dismissibleBackdrop: true,
          title: 'New Friend!',
          body: `${m.name} happily agreed to be your friend! They've been added to your Relationships so you can stay in touch even after '${job.title}' wraps.`,
          meters: [{ label: `${m.name}'s Relationship`, value: clamp(rel + 12) }],
        });
      } else {
        updateMemberRel(
          'Kept It Professional',
          -rand(5, 9),
          0,
          `${m.name} politely said they prefer keeping things professional on set for now.`,
          (d) => {
            addLog(d, `${m.name} turned down my offer to be friends on the set of '${job.title}'.`);
          },
          'red',
        );
      }
    };

    return {
      title: isDir ? 'Director' : 'Cast Member',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <div className="flex items-center gap-3.5">
              <div className="shrink-0 overflow-hidden rounded-full border-2 border-[var(--bb-line)] bg-[var(--bb-surface-alt)]">
                <AvatarSvg
                  avatar={memberAvatar}
                  age={m.age}
                  gender={m.gender}
                  happiness={rel}
                  isEmployed={m.role !== 'Extra'}
                  className="h-14 w-14"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <div className="truncate font-display text-lg font-bold text-[var(--bb-ink)]">
                    {m.name}
                  </div>
                  {isFriend && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Friend
                    </span>
                  )}
                </div>
                <div className="text-xs font-medium text-[var(--bb-soft)]">
                  {m.role} · Age {m.age} · {m.gender === 'F' ? 'Female' : 'Male'}
                </div>
                <div className="mt-1 truncate text-[11px] text-[var(--bb-soft)]">
                  Working together on {job.title}
                </div>
              </div>
            </div>
            <div className="mt-3.5">
              <StatBar label="Relationship" value={rel} showPercent={false} />
            </div>
          </div>

          <SheetSection title="Relationship" />
          <SheetRow
            icon="🤝"
            title="Befriend"
            subtitle={
              isFriend
                ? `Already friends with ${m.name}`
                : `Ask ${m.name} to be your friend`
            }
            locked={isFriend}
            onClick={doBefriend}
          />
          <SheetRow
            icon="💬"
            title="Conversation"
            subtitle={`Chat with ${m.name} between takes`}
            onClick={() => {
              const delta = rand(5, 11);
              const line = pick(
                isDir
                  ? [
                      `You and ${m.name} bonded over your favorite classic films.`,
                      `${m.name} opened up about how the script came together.`,
                      `You shared a good laugh with ${m.name} near the monitor.`,
                    ]
                  : [
                      `You and ${m.name} swapped stories about past auditions.`,
                      `You laughed about a bloopers take with ${m.name}.`,
                      `You and ${m.name} talked about life off camera.`,
                    ],
              );
              updateMemberRel('Good Chat', delta, 0, line, (d) => {
                addLog(d, `I chatted with ${m.name} on the set of '${job.title}'.`, 'film');
              });
            }}
          />
          <SheetRow
            icon="🌟"
            title="Compliment"
            subtitle={isDir ? `Praise ${possPron} vision` : `Praise ${possPron} performance`}
            onClick={() => {
              const delta = rand(6, 13);
              const line = isDir
                ? `${m.name} beamed and thanked you for trusting ${possPron} direction.`
                : `${m.name} grinned and returned the praise right away.`;
              updateMemberRel('Compliment', delta, 0, line, (d) => {
                d.happiness = clamp(d.happiness + 2);
                addLog(d, `I complimented ${m.name} on the set of '${job.title}'.`, 'film');
              });
            }}
          />
          <SheetRow
            icon="☕"
            title="Spend Time"
            subtitle={isDir ? `Grab coffee with ${objPron}` : `Hang out at craft services with ${objPron}`}
            onClick={() => {
              const delta = rand(7, 14);
              const line = isDir
                ? `You grabbed coffee with ${m.name} and swapped candid notes about the film.`
                : `You hung out at craft services with ${m.name} between setups.`;
              updateMemberRel('Quality Time', delta, isDir ? rand(2, 5) : 0, line, (d) => {
                d.happiness = clamp(d.happiness + 4);
                addLog(d, `I spent time with ${m.name} on the set of '${job.title}'.`, 'film');
              });
            }}
          />
          <SheetRow
            icon="🎁"
            title="Give Gift"
            subtitle={`Send ${m.name} a gift`}
            onClick={doMemberGift}
          />
          <SheetRow
            icon="😠"
            title={isDir ? 'Argue Creative Direction' : 'Argue on Set'}
            subtitle={`Pick a fight with ${m.name}`}
            danger
            onClick={() => {
              const loss = rand(9, 17);
              const line = isDir
                ? `Voices rose near the monitor, cooling things between you and ${m.name}.`
                : `Things got frosty between you and ${m.name} in front of the crew.`;
              updateMemberRel(
                'On-Set Tension',
                -loss,
                -3,
                line,
                (d) => {
                  addLog(d, `I argued with ${m.name} on the set of '${job.title}'.`, 'bad');
                },
                'red',
              );
            }}
          />

          <SheetSection title="On Set" />
          <SheetRow
            icon="🎬"
            title={isDir ? 'Rehearse Scene Notes' : 'Run Lines Together'}
            subtitle={isDir ? 'Work through your scenes together' : 'Sharpen your delivery together'}
            onClick={() => {
              const relGain = rand(8, 14);
              const prepGain = isDir ? rand(5, 10) : rand(4, 8);
              const line = isDir
                ? `${m.name} loved your fresh take on the scene.`
                : `You and ${m.name} nailed the timing between takes.`;
              updateMemberRel('Great Rehearsal', relGain, prepGain, line, (d) => {
                addLog(d, `I rehearsed with ${m.name} on the set of '${job.title}'.`, 'film');
              });
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'filmography') {
    const totalBox = s.filmCredits.reduce((acc, c) => acc + (c.boxOffice ?? 0), 0);
    return {
      title: 'Filmography',
      body: (
        <div>
          <div className="grid grid-cols-2 gap-2 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4 text-center">
            <div>
              <div className="font-display text-xl font-bold tabular-nums">{s.oscars}</div>
              <div className="text-[11px] text-[var(--bb-soft)]">Oscars</div>
            </div>
            <div>
              <div className="font-display text-xl font-bold tabular-nums">{formatMoney(totalBox)}</div>
              <div className="text-[11px] text-[var(--bb-soft)]">Box Office</div>
            </div>
          </div>
          {Object.keys(s.contracts).length > 0 && (
            <>
              <SheetSection title="Active Contracts" />
              {Object.values(s.contracts).map((c) => {
                const fr = FRANCHISES[c.franchiseId];
                const left = fr.length - c.nextIndex;
                return (
                  <SheetRow
                    key={c.franchiseId}
                    icon="⭐"
                    title={fr.name}
                    subtitle={`${left} film${left === 1 ? '' : 's'} remaining · tap to exit`}
                    danger
                    onClick={() =>
                      notify({
                        id: uid('pop'),
                        title: `Quit ${fr.name}?`,
                        body: 'Breaking a franchise contract could hurt your fame and reputation.',
                        buttons: [
                          { label: 'Keep contract', variant: 'secondary' },
                          {
                            label: 'Quit franchise',
                            variant: 'danger',
                            onClick: () =>
                              mutate((d) => {
                                delete d.contracts[fr.id];
                                d.doneFranchises[fr.id] = true;
                                d.fame = clamp(d.fame - 12);
                                d.reputation = clamp((d.reputation ?? 50) - 10);
                                addLog(d, `I walked away from the ${fr.name} franchise.`, 'bad');
                              }),
                          },
                        ],
                      })
                    }
                  />
                );
              })}
            </>
          )}
          <SheetSection title="Credits (Tap for Review)" />
          {s.filmCredits.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
              No screen credits yet. Open Movie or TV Roles to audition.
            </div>
          ) : (
            <div className="divide-y divide-[var(--bb-line)] bg-[var(--bb-surface)]">
              {s.filmCredits.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    const roi = c.budget ? `${((c.boxOffice ?? 0) / Math.max(1, c.budget)).toFixed(1)}× budget` : null;
                    const lines = [
                      c.criticQuote ? c.criticQuote + '\n' : '',
                      `Role: ${c.role} · Age ${c.age}`,
                      `Director: ${c.director}${c.costarName ? ` · Co-star: ${c.costarName}` : ''}`,
                      c.boxOffice != null ? `Box office: ${formatMoney(c.boxOffice)}${roi ? ` (${roi})` : ''} · ${c.verdict}` : `Result: ${c.verdict}`,
                      c.viewersM != null ? `Viewers: ${c.viewersM}m` : '',
                      `My fee: ${formatMoney(c.fee)}`,
                      c.nominatedAwards?.length ? `Nominated: ${c.nominatedAwards.join(', ')}` : '',
                      c.awards.length ? `Won: 🏆 ${c.awards.join(', ')}` : '',
                    ]
                      .filter(Boolean)
                      .join('\n');
                    notify({
                      id: uid('pop'),
                      kicker: `${c.kind} Review`,
                      title: c.title,
                      tone: c.awards.length ? 'award' : c.critics >= 75 ? 'good' : c.critics < 50 ? 'bad' : 'default',
                      body: lines,
                      meters: [
                        { label: 'Critics', value: c.critics },
                        ...(c.performance != null ? [{ label: 'Performance', value: c.performance }] : []),
                      ],
                    });
                  }}
                  className="block w-full px-4 py-3.5 text-left transition-colors hover:bg-[var(--bb-surface-alt)] active:bg-[var(--bb-surface-alt)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--bb-ink)]">{c.title}</div>
                      <div className="text-xs text-[var(--bb-soft)]">
                        {c.kind} · {c.role} · Age {c.age} · {c.director}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-xs font-semibold tabular-nums">
                      <div className={c.critics >= 80 ? 'text-emerald-600 dark:text-emerald-400' : c.critics < 50 ? 'text-red-600 dark:text-red-400' : 'text-[var(--bb-ink)]'}>
                        {c.critics}% Critics
                      </div>
                      <div className="text-[var(--bb-soft)]">{formatMoney(c.fee)}</div>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--bb-soft)]">
                    <span>{c.verdict}</span>
                    {c.boxOffice != null && <span>· {formatMoney(c.boxOffice)} gross</span>}
                    {c.viewersM != null && <span>· {c.viewersM}m viewers</span>}
                    {c.awards.length > 0 ? (
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        · 🏆 {c.awards.join(', ')}
                      </span>
                    ) : c.nominatedAwards && c.nominatedAwards.length > 0 ? (
                      <span className="font-semibold text-[var(--bb-brand)]">
                        · Nom: {c.nominatedAwards.join(', ')}
                      </span>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'train') {
    const minor = s.age < 18;
    const livingParents = getLivingParents(s);
    const hasParents = livingParents.length > 0;
    const canAskParents = minor && hasParents;
    const mustAskParents = s.age <= 12 && hasParents;

    const lessonFee = getActingLessonCost(s.country);
    const classFee = scaleActingCourseCost(s.country, 4_000);
    const sceneStudyFee = scaleActingCourseCost(s.country, 8_000);
    const dialectFee = scaleActingCourseCost(s.country, 6_000);
    const methodFee = scaleActingCourseCost(s.country, 18_000);
    const dramaSchoolFee = scaleActingCourseCost(s.country, 50_000);

    const openCoursePopup = (opts: {
      key: string;
      refuseKey: string;
      icon: string;
      title: string;
      fee: number;
      minGain: number;
      maxGain: number;
      repGain?: number;
      logLabel: string;
      toastBody: string;
    }) => {
      const alreadyAsked = getYearlyCount(s, opts.refuseKey) >= 1;
      const runPaid = () => {
        if (s.cash < opts.fee) {
          toastInfo('Not enough cash', `${opts.title} costs ${formatMoney(opts.fee)} in ${s.country}.`, 'bad');
          return;
        }
        guardOnce(opts.key, (d) => {
          d.cash -= opts.fee;
          const gain = scaleActingGain(d, rand(opts.minGain, opts.maxGain));
          d.talent = clamp(d.talent + gain);
          if (opts.repGain) d.reputation = clamp((d.reputation ?? 50) + opts.repGain);
          addLog(d, opts.logLabel);
          toastInfo(opts.title, opts.toastBody, 'good');
        });
      };
      const runAskParents = () => {
        if (alreadyAsked) {
          toastInfo('Already Asked', 'Your parents already refused this year.');
          return;
        }
        const { approved, parentLabel } = rollParentActingLessonsApproval(s);
        if (approved) {
          guardOnce(opts.key, (d) => {
            const gain = scaleActingGain(d, rand(opts.minGain, opts.maxGain));
            d.talent = clamp(d.talent + gain);
            if (opts.repGain) d.reputation = clamp((d.reputation ?? 50) + opts.repGain);
            addLog(d, `My ${parentLabel} paid for my ${opts.title.toLowerCase()}!`);
            toastInfo('They Agreed!', `My ${parentLabel} paid for ${opts.title}!`, 'good');
          });
        } else {
          mutate((d) => {
            bumpYearlyCount(d, opts.refuseKey);
            d.happiness = clamp(d.happiness - 3);
            addLog(d, `My ${parentLabel} refused to pay for ${opts.title.toLowerCase()}.`);
          });
          toastInfo('Refused', `My ${parentLabel} said no to paying ${formatMoney(opts.fee)}.`, 'bad');
        }
      };

      const buttons: NonNullable<PopupRequest['buttons']> = [];
      if (canAskParents) {
        buttons.push({ label: 'Ask parents to pay', variant: 'primary', onClick: runAskParents });
      }
      if (!mustAskParents) {
        buttons.push({
          label: `Pay ${formatMoney(opts.fee)} yourself`,
          variant: canAskParents ? 'secondary' : 'primary',
          onClick: runPaid,
        });
      }
      notify({
        id: uid('pop'),
        kicker: 'Acting Training',
        showCloseX: true,
        icon: opts.icon,
        title: opts.title,
        body: mustAskParents
          ? `${opts.title} costs ${formatMoney(opts.fee)} in ${s.country}. Ask your parents to pay!`
          : canAskParents
            ? `${opts.title} costs ${formatMoney(opts.fee)} in ${s.country}. Ask your parents to pay, or pay yourself!`
            : `${opts.title} costs ${formatMoney(opts.fee)} in ${s.country}.`,
        buttons,
      });
    };

    const courseSubtitle = (fee: number, desc: string) =>
      mustAskParents
        ? `Ask parents to pay · ${desc}`
        : canAskParents
          ? `${formatMoney(fee)} (${s.country}) · or ask parents`
          : `${formatMoney(fee)} (${s.country}) · ${desc}`;

    return {
      title: 'Acting Classes & Workshops',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <div className="space-y-2">
              <StatBar label="Acting Skill" value={s.talent} showPercent={false} />
              <StatBar label="Reputation" value={getReputation(s)} showPercent={false} />
            </div>
          </div>
          <SheetSection title="Classes & Coaching" />
          <SheetRow
            icon="🎭"
            title="Acting Lessons"
            subtitle={courseSubtitle(lessonFee, 'improve your craft')}
            onClick={() =>
              openCoursePopup({
                key: 'actingLessons',
                refuseKey: 'actingLessonsRefused',
                icon: '🎭',
                title: 'Acting Lessons',
                fee: lessonFee,
                minGain: 3,
                maxGain: 6,
                logLabel: `I took acting lessons in ${s.country}.`,
                toastBody: 'My craft improved noticeably.',
              })
            }
          />
          <SheetRow
            icon="🎬"
            title="Acting Classes"
            subtitle={courseSubtitle(classFee, 'group scene exercises')}
            onClick={() =>
              openCoursePopup({
                key: 'actingClasses',
                refuseKey: 'actingClassesRefused',
                icon: '🎬',
                title: 'Acting Classes',
                fee: classFee,
                minGain: 3,
                maxGain: 6,
                logLabel: `I took acting classes in ${s.country}.`,
                toastBody: 'My craft improved noticeably.',
              })
            }
          />
          <SheetRow
            icon="🎥"
            title="Scene Study Workshop"
            subtitle={courseSubtitle(sceneStudyFee, 'train with working actors')}
            onClick={() =>
              openCoursePopup({
                key: 'sceneStudy',
                refuseKey: 'sceneStudyRefused',
                icon: '🎥',
                title: 'Scene Study Workshop',
                fee: sceneStudyFee,
                minGain: 4,
                maxGain: 8,
                repGain: 2,
                logLabel: 'I attended a scene study workshop.',
                toastBody: 'I got sharp feedback from working actors!',
              })
            }
          />
          <SheetRow
            icon="🗣️"
            title="Dialect & Accent Coaching"
            subtitle={courseSubtitle(dialectFee, 'sharpen accents & delivery')}
            onClick={() =>
              openCoursePopup({
                key: 'dialectCoach',
                refuseKey: 'dialectCoachRefused',
                icon: '🗣️',
                title: 'Dialect & Accent Coaching',
                fee: dialectFee,
                minGain: 3,
                maxGain: 6,
                repGain: 1,
                logLabel: 'I practiced accents with a dialect coach.',
                toastBody: 'My ear for regional accents sharpened.',
              })
            }
          />
          {minor ? (
            <SheetRow
              icon="🎪"
              title="Youth Drama Club"
              subtitle="Free after school · boosts acting ability"
              onClick={() => {
                guardOnce('youthDrama', (d) => {
                  const gain = scaleActingGain(d, rand(2, 5));
                  d.talent = clamp(d.talent + gain);
                  d.happiness = clamp(d.happiness + 4);
                  addLog(d, 'I threw myself into drama club.');
                  toastInfo('Drama Club', 'It was a great rehearsal!', 'good');
                });
              }}
            />
          ) : (
            <>
              <SheetRow
                icon="🔥"
                title="Method Acting Intensive"
                subtitle={`${formatMoney(methodFee)} (${s.country}) · intense month-long program`}
                onClick={() => {
                  if (s.cash < methodFee) {
                    toastInfo(
                      'Not enough cash',
                      `Method acting intensive costs ${formatMoney(methodFee)} in ${s.country}.`,
                      'bad',
                    );
                    return;
                  }
                  const ok = guardOnce('methodIntensive', (d) => {
                    d.cash -= methodFee;
                    const gain = scaleActingGain(d, rand(6, 11));
                    d.talent = clamp(d.talent + gain);
                    d.reputation = clamp((d.reputation ?? 50) + 3);
                    d.happiness = clamp(d.happiness - 3);
                    addLog(d, 'I stayed in character for a month at a method intensive.', 'milestone');
                    toastInfo('Method Intensive', 'Emotionally intense and unforgettable.', 'good');
                  });
                  if (!ok) toastInfo('Already Completed', 'I already completed a method intensive this year.');
                }}
              />
              <SheetRow
                icon="🏛️"
                title="Drama School Intensive"
                subtitle={`${formatMoney(dramaSchoolFee)} (${s.country}) · intensive conservatory year`}
                onClick={() => {
                  if (s.cash < dramaSchoolFee) {
                    toastInfo(
                      'Not enough cash',
                      `Drama school costs ${formatMoney(dramaSchoolFee)} in ${s.country}.`,
                      'bad',
                    );
                    return;
                  }
                  const ok = guardOnce('dramaSchool', (d) => {
                    d.cash -= dramaSchoolFee;
                    const gain = scaleActingGain(d, rand(9, 15));
                    d.talent = clamp(d.talent + gain);
                    d.reputation = clamp((d.reputation ?? 50) + 5);
                    addLog(d, 'I completed a tough, brilliant year of drama school.', 'milestone');
                    toastInfo('Drama School', 'It was a breakthrough year!', 'good');
                  });
                  if (!ok) toastInfo('Already Completed', 'I already completed Drama School Intensive this year.');
                }}
              />
            </>
          )}
          <SheetSection title="More Skills" />
          <SheetRow
            icon="🎤"
            title="Voice & Instrument Lessons"
            subtitle="Open Activities → Mind & Body"
            onClick={() => push({ type: 'mind' })}
          />
        </div>
      ),
    };
  }

  if (route.type === 'school') {
    const edu = s.education;
    if (!edu) {
      return {
        title: 'Education',
        body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Not currently enrolled.</div>,
      };
    }
    const isHigher =
      edu.stage === 'community' || edu.stage === 'university' || edu.stage === 'grad';
    const classmates = s.people.filter((p) => p.role === 'Classmate');
    const faculty = s.people.filter((p) => p.role === 'Faculty');
    const inDramaClub = edu.clubs.includes('Drama Club');

    return {
      title: isHigher ? edu.major ?? 'University' : edu.isPrivate ? 'Private School' : 'Public School',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <StatBar label="Grades" value={s.grades} />
            <div className="mt-2 text-xs text-[var(--bb-soft)]">
              {edu.yearsLeft} year{edu.yearsLeft === 1 ? '' : 's'} remaining
              {edu.clubs.length > 0 && ` · Clubs: ${edu.clubs.join(', ')}`}
            </div>
          </div>
          <SheetSection title="Academics" />
          <SheetRow
            icon="📚"
            title="Study Harder"
            subtitle="Boost smarts and grades"
            onClick={() =>
              guardOnce('study', (d) => {
                const sm = rand(3, 6);
                const gr = rand(6, 11);
                d.smarts = clamp(d.smarts + sm);
                d.grades = clamp(d.grades + gr);
                addLog(d, 'I studied hard.');
                toastInfo('Study', 'I hit the books and improved my grades.', 'good');
              })
            }
          />
          <SheetRow
            icon="🏃"
            title="Skip Class"
            subtitle="Fun today, risky for grades"
            onClick={() =>
              guardOnce('skip', (d) => {
                d.happiness = clamp(d.happiness + 8);
                d.grades = clamp(d.grades - 12);
                const caught = Math.random() < 0.35;
                if (caught) {
                  d.people.filter((p) => p.role === 'Mother' || p.role === 'Father').forEach((p) => {
                    p.rel = clamp(p.rel - 10);
                  });
                }
                addLog(d, caught ? 'I skipped class and got caught. My parents were furious.' : 'I skipped class and got away with it.', caught ? 'bad' : 'normal');
                toastInfo(caught ? 'Caught!' : 'Skipped', caught ? 'My parents found out.' : 'Nobody noticed.', caught ? 'bad' : 'default');
              })
            }
          />
          {!isHigher && !edu.isPrivate && (
            <SheetRow
              icon="📒"
              title="Ask for Private School"
              subtitle="Stronger academics if parents agree"
              onClick={() =>
                guardOnce('privateReq', (d) => {
                  if (Math.random() < 0.35 && d.education) {
                    d.education.isPrivate = true;
                    d.smarts = clamp(d.smarts + 5);
                    addLog(d, 'My parents moved me to a private school.', 'milestone');
                    toastInfo('Accepted!', 'I transferred to a private school.', 'good');
                  } else {
                    addLog(d, 'My parents said private school costs too much.');
                    toastInfo('Not This Year', 'They said it is too expensive.');
                  }
                })
              }
            />
          )}
          <SheetSection title="Activities" />
          <SheetRow
            icon="🎭"
            title={inDramaClub ? 'Drama Club (Joined)' : 'Drama Club'}
            subtitle={
              inDramaClub
                ? 'Free · Rehearse to boost your acting ability'
                : 'Free · Join to boost your acting ability'
            }
            onClick={() => {
              if (!inDramaClub) {
                mutate((d) => {
                  if (!d.education) return;
                  d.education.clubs.push('Drama Club');
                  d.talent = clamp(d.talent + scaleActingGain(d, 5));
                  d.happiness = clamp(d.happiness + 6);
                  addLog(d, 'I joined Drama Club!');
                });
                toastInfo('Drama Club', 'I joined Drama Club and sharpened my acting!', 'good');
                return;
              }
              guardOnce('youthDrama', (d) => {
                const gain = scaleActingGain(d, rand(2, 5));
                d.talent = clamp(d.talent + gain);
                d.happiness = clamp(d.happiness + 4);
                addLog(d, 'I threw myself into Drama Club rehearsal.');
                toastInfo('Drama Club', 'It was a great rehearsal!', 'good');
              });
            }}
          />
          <SheetRow
            icon="🏅"
            title="More Extracurricular Clubs"
            subtitle="Debate, Track, Student Council, Jazz & more"
            onClick={() =>
              notify({
                id: uid('pop'),
                title: 'Choose a Club',
                body: 'Pick an extracurricular activity.',
                select: {
                  label: 'Club',
                  options: SCHOOL_CLUBS.map((c) => ({ label: c, value: c })),
                  defaultValue: SCHOOL_CLUBS[0],
                  actionLabel: 'Join',
                  onConfirm: (club) => {
                    mutate((d) => {
                      if (!d.education) return;
                      if (!d.education.clubs.includes(club)) {
                        d.education.clubs.push(club);
                        if (club === 'Drama Club') d.talent = clamp(d.talent + scaleActingGain(d, 5));
                        else if (club === 'Track & Field') d.health = clamp(d.health + 5);
                        else d.smarts = clamp(d.smarts + 4);
                        d.happiness = clamp(d.happiness + 6);
                        addLog(d, `I joined ${club}!`);
                      }
                    });
                    toastInfo('Joined!', `I am now part of ${club}.`, 'good');
                  },
                },
              })
            }
          />
          {!isHigher && (
            <SheetRow
              icon="🩹"
              title="School Nurse"
              subtitle="Treat minor illnesses for free"
              onClick={() =>
                guardOnce('nurse', (d) => {
                  const had = d.illnesses.length > 0;
                  d.illnesses = [];
                  d.health = clamp(d.health + 5);
                  addLog(d, had ? 'The school nurse patched me up.' : 'The nurse gave me a bandage and a sticker.');
                  toastInfo('School Nurse', had ? 'Feeling much better already.' : 'Clean bill of health!', 'good');
                })
              }
            />
          )}
          <SheetSection title="People at School" />
          <SheetRow
            icon="🧑‍🤝‍🧑"
            title="Classmates"
            subtitle={`${classmates.length} peers`}
            onClick={() => {
              if (classmates.length === 0) mutate((d) => ensurePeers(d, 'Classmate', 4));
              push({ type: 'relationships' });
            }}
          />
          {!isHigher && (
            <SheetRow
              icon="🧑‍🏫"
              title="Faculty"
              subtitle={`${faculty.length} teachers`}
              onClick={() => {
                if (faculty.length === 0) mutate((d) => ensurePeers(d, 'Faculty', 4));
                push({ type: 'relationships' });
              }}
            />
          )}
          <SheetSection title="Leave" />
          <SheetRow
            icon="👋"
            title="Drop Out"
            subtitle={s.age < 16 && !isHigher ? 'From age 16' : 'Leave school now'}
            danger
            locked={s.age < 16 && !isHigher}
            onClick={() => {
              if (s.age < 16 && !isHigher) {
                toastInfo('Too young', 'I cannot drop out before age 16.');
                return;
              }
              notify({
                id: uid('pop'),
                title: 'Drop out?',
                body: 'Leaving early may limit future career options.',
                buttons: [
                  { label: 'Stay enrolled', variant: 'secondary' },
                  {
                    label: 'Drop out',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        d.education = null;
                        if (!isHigher) d.droppedOut = true;
                        d.people = d.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
                        addLog(d, 'I dropped out of school.', 'bad');
                      });
                      closeAll();
                    },
                  },
                ],
              });
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'uni') {
    const enroll = (name: string, stage: 'university' | 'grad', years: number, cost: number) => {
      const parent = s.people.find(
        (p) => (p.role === 'Mother' || p.role === 'Father') && p.stats.Generosity >= 50 && p.money >= cost * 0.7,
      );
      notify({
        id: uid('pop'),
        kicker: stage === 'grad' ? 'Graduate Program' : 'University',
        title: `Pay Tuition · ${formatMoney(cost)}`,
        body: `How should I fund ${years} years of ${name}?`,
        buttons: [
          ...(s.smarts >= 78 && s.grades >= 80
            ? [
                {
                  label: 'Scholarship (Free)',
                  variant: 'primary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I won a scholarship and enrolled in ${name}!`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(parent
            ? [
                {
                  label: `Parents pay (${parent.name})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      const p = d.people.find((x) => x.id === parent.id);
                      if (p) p.money = Math.max(0, p.money - cost);
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `My parents paid my tuition for ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(s.cash >= cost
            ? [
                {
                  label: `Pay cash (${formatMoney(cost)})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.cash -= cost;
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I paid cash and enrolled in ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          {
            label: 'Student Loan (repaid from salary)',
            variant: 'secondary',
            onClick: () => {
              mutate((d) => {
                d.studentLoan += cost;
                d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                d.work = null;
                ensurePeers(d, 'Classmate', 4);
                addLog(d, `I took out a ${formatMoney(cost)} student loan to study ${name}.`, 'milestone');
              });
              closeAll();
            },
          },
          { label: 'Cancel', variant: 'danger' },
        ],
      });
    };

    return {
      title: 'University',
      body: (
        <div>
          {s.degrees.length > 0 && (
            <>
              <SheetSection title="Completed Degrees" />
              <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-3 text-xs text-[var(--bb-soft)]">
                {s.degrees.join(' · ')}
              </div>
            </>
          )}
          <SheetSection title="Choose a Major (4 years · $40,000)" />
          {UNI_MAJORS.map((m) => (
            <SheetRow
              key={m}
              icon="🎓"
              title={m}
              subtitle="4-year bachelor’s degree"
              rightText="$40,000"
              onClick={() => enroll(m, 'university', 4, 40_000)}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'communityCollege') {
    const enrollCC = (major: string) => {
      const name = `${major} (Associate)`;
      const cost = 14_000;
      const parent = s.people.find(
        (p) => (p.role === 'Mother' || p.role === 'Father') && p.stats.Generosity >= 50 && p.money >= cost * 0.7,
      );
      notify({
        id: uid('pop'),
        kicker: 'Community College',
        title: `Pay Tuition · ${formatMoney(cost)}`,
        body: `How should I fund 2 years of ${major}?`,
        buttons: [
          ...(s.smarts >= 75 && s.grades >= 78
            ? [
                {
                  label: 'Scholarship (Free)',
                  variant: 'primary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.education = { stage: 'community', major: name, yearsLeft: 2, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I won a scholarship to Community College for ${major}!`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(parent
            ? [
                {
                  label: `Parents pay (${parent.name})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      const p = d.people.find((x) => x.id === parent.id);
                      if (p) p.money = Math.max(0, p.money - cost);
                      d.education = { stage: 'community', major: name, yearsLeft: 2, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `My parents paid for Community College (${major}).`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(s.cash >= cost
            ? [
                {
                  label: `Pay cash (${formatMoney(cost)})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.cash -= cost;
                      d.education = { stage: 'community', major: name, yearsLeft: 2, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I enrolled in Community College for ${major}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          {
            label: 'Student Loan (repaid from salary)',
            variant: 'secondary',
            onClick: () => {
              mutate((d) => {
                d.studentLoan += cost;
                d.education = { stage: 'community', major: name, yearsLeft: 2, clubs: [] };
                d.work = null;
                ensurePeers(d, 'Classmate', 4);
                addLog(d, `I took out a ${formatMoney(cost)} loan for Community College (${major}).`, 'milestone');
              });
              closeAll();
            },
          },
          { label: 'Cancel', variant: 'danger' },
        ],
      });
    };

    return {
      title: 'Community College',
      body: (
        <div>
          <SheetSection title="Choose a Program (2 years · $14,000)" />
          {COMMUNITY_COLLEGE_MAJORS.map((m) => (
            <SheetRow
              key={m}
              icon="🏫"
              title={m}
              subtitle="2-year associate degree"
              rightText="$14,000"
              onClick={() => enrollCC(m)}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'military') {
    const hasDegree = s.degrees.length > 0;
    return {
      title: 'Military',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4 text-xs text-[var(--bb-soft)]">
            {hasDegree
              ? 'With your degree, you can apply to enlist OR commission as an Officer.'
              : 'Enlist straight away, or earn a university degree first to join as an Officer.'}
          </div>
          <SheetSection title="Choose a Branch" />
          {MILITARY_BRANCHES.map((b) => (
            <SheetRow
              key={b.name}
              icon={b.icon}
              title={b.name}
              subtitle={`Enlisted: ${formatMoney(b.enlistedPay)}/yr${hasDegree ? ` · Officer: ${formatMoney(b.officerPay)}/yr` : ''}`}
              onClick={() => {
                if (s.criminalRecord > 0) {
                  toastInfo('Disqualified', `The ${b.name} rejected your application due to your criminal record.`, 'bad');
                  return;
                }
                if (s.health < 40) {
                  toastInfo('Medical Rejection', 'My health is too low to pass basic physical screening.', 'bad');
                  return;
                }
                const enlist = (asOfficer: boolean) => {
                  const title = asOfficer ? b.officerTitle : b.enlistedTitle;
                  const salary = asOfficer ? b.officerPay : b.enlistedPay;
                  mutate((d) => {
                    d.work = {
                      title,
                      company: `${b.name}`,
                      salary,
                      performance: 60,
                      level: asOfficer ? 2 : 1,
                      yearsWorked: 0,
                      hours: 45,
                      isMilitary: true,
                      militaryBranch: b.name,
                    };
                    d.retired = false;
                    if (!d.peakJob || salary > d.peakJob.salary) {
                      d.peakJob = { title, salary };
                    }
                    d.people = d.people.filter((p) => p.role !== 'Coworker');
                    ensurePeers(d, 'Coworker', 3);
                    addLog(
                      d,
                      `I joined the ${b.name} as a ${title} (${formatMoney(salary)}/yr)!`,
                      'milestone',
                    );
                  }, undefined, true);
                  toastInfo('Enlisted!', `Welcome to the ${b.name} as a ${title}.`, 'good');
                  closeAll();
                };

                notify({
                  id: uid('pop'),
                  kicker: `${b.icon} ${b.name}`,
                  title: `Join the ${b.name}?`,
                  body: hasDegree
                    ? 'Choose whether to enlist or commission as an officer.'
                    : `Start your service as a ${b.enlistedTitle} earning ${formatMoney(b.enlistedPay)}/yr?`,
                  buttons: [
                    { label: `Enlist (${b.enlistedTitle})`, variant: 'primary', onClick: () => enlist(false) },
                    ...(hasDegree
                      ? [
                          {
                            label: `Officer (${b.officerTitle})`,
                            variant: 'secondary' as const,
                            onClick: () => enlist(true),
                          },
                        ]
                      : []),
                    { label: 'Cancel', variant: 'danger' },
                  ],
                });
              }}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'board') {
    const listings = s.jobListings;

    return {
      title: 'Full-Time Jobs',
      body: (
        <div>
          {listings.map((item, idx) => {
            const reqDegLabel = item.reqDegreeNames?.length
              ? `Requires ${item.reqDegreeNames.join(' or ')}`
              : item.reqDegree
                ? 'Requires university degree'
                : 'No degree required';
            const reqText = item.reqSmarts > 0 ? `${reqDegLabel} · Smarts ${item.reqSmarts}+` : reqDegLabel;
            const hasReqDegree =
              !item.reqDegree ||
              (item.reqDegreeNames?.length
                ? item.reqDegreeNames.some((deg) => s.degrees.includes(deg))
                : s.degrees.length > 0);
            const meetsSmarts = s.smarts >= item.reqSmarts;
            const qualified = hasReqDegree && meetsSmarts;

            return (
              <SheetRow
                key={`${item.title}-${item.company}-${idx}`}
                icon="💼"
                title={item.title}
                subtitle={`${item.company} · ${reqText}`}
                rightText={`${formatMoney(item.salary)}/yr`}
                locked={!qualified}
                onClick={() => {
                  if (!hasReqDegree) {
                    toastInfo(
                      'Not Qualified',
                      item.reqDegreeNames?.length
                        ? `This role requires a degree in: ${item.reqDegreeNames.join(' or ')}.`
                        : 'This role requires a university degree.',
                      'bad',
                    );
                    return;
                  }
                  if (!meetsSmarts) {
                    toastInfo('Not Qualified', `I need at least ${item.reqSmarts}% Smarts for this role.`, 'bad');
                    return;
                  }
                  const q = pick(INTERVIEW_QUESTIONS);
                  const opts = [
                    { text: q.good, good: true },
                    ...q.bad.map((t) => ({ text: t, good: false })),
                  ].sort(() => Math.random() - 0.5);

                  notify({
                    id: uid('pop'),
                    kicker: `Job Interview · ${item.company}`,
                    title: item.title,
                    body: q.q,
                    buttons: opts.map((o) => ({
                      label: o.text,
                      variant: 'primary' as const,
                      onClick: () => {
                        if (!o.good) {
                          mutate((d) => addLog(d, `I bombed the interview for ${item.title} at ${item.company}.`, 'bad'));
                          toastInfo('No Offer', `${item.company} passed on my application.`, 'bad');
                          return;
                        }
                        mutate((d) => {
                          d.work = {
                            title: item.title,
                            company: item.company,
                            salary: item.salary,
                            performance: 55,
                            level: 1,
                            yearsWorked: 0,
                            hours: 40,
                          };
                          d.retired = false;
                          if (!d.peakJob || item.salary > d.peakJob.salary) {
                            d.peakJob = { title: item.title, salary: item.salary };
                          }
                          d.people = d.people.filter((p) => p.role !== 'Coworker');
                          ensurePeers(d, 'Coworker', 3);
                          addLog(d, `I was hired as a ${item.title} at ${item.company} (${formatMoney(item.salary)}/yr)!`, 'milestone');
                        }, undefined, true);
                        toastInfo('Hired!', `Welcome aboard as ${item.title} at ${item.company}.`, 'good');
                        closeAll();
                      },
                    })),
                  });
                }}
              />
            );
          })}
        </div>
      ),
    };
  }

  if (route.type === 'jobCoworkers') {
    const coworkers = s.people.filter((p) => p.role === 'Coworker' && !p.isSupervisor);
    const supervisor = s.people.find((p) => p.role === 'Coworker' && p.isSupervisor);
    return {
      title: 'Co-workers',
      body: (
        <div>
          {supervisor && (
            <>
              <SheetSection title="Supervisor" />
              <SheetRow
                icon="👔"
                title={supervisor.name}
                subtitle={<StatBar label="Relationship" value={supervisor.rel} compact />}
                onClick={() => push({ type: 'npc', npcId: supervisor.id })}
              />
            </>
          )}
          <SheetSection title="Team" />
          {coworkers.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--bb-soft)]">No co-workers listed yet.</div>
          ) : (
            coworkers.map((cw) => (
              <SheetRow
                key={cw.id}
                icon="🧑‍💼"
                title={cw.name}
                subtitle={<StatBar label="Relationship" value={cw.rel} compact />}
                onClick={() => push({ type: 'npc', npcId: cw.id })}
              />
            ))
          )}
        </div>
      ),
    };
  }

  if (route.type === 'myJob') {
    const w = s.work;
    if (!w) return { title: 'My Job', body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Unemployed.</div> };
    const hours = w.hours ?? 40;
    const supervisor = s.people.find((p) => p.role === 'Coworker' && p.isSupervisor);
    return {
      title: w.isMilitary ? w.militaryBranch ?? 'Military' : w.title,
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <h3 className="font-display text-lg font-bold">{w.title}</h3>
            <p className="mb-3 text-xs text-[var(--bb-soft)]">
              {w.company} · {formatMoney(w.salary)}/yr · {hours} hrs/wk · {w.yearsWorked} yr{w.yearsWorked === 1 ? '' : 's'}
            </p>
            <StatBar label="Performance" value={w.performance} />
          </div>
          <SheetSection title="Manage Job" />
          <SheetRow
            icon="💪"
            title="Work Harder"
            subtitle="Put in extra effort at work"
            onClick={() =>
              guardOnce('workHard', (d) => {
                if (!d.work) return;
                d.work.performance = clamp(d.work.performance + rand(10, 18));
                d.happiness = clamp(d.happiness - 3);
                addLog(d, `I worked extra hard at ${d.work.company}. (Performance ${d.work.performance}%)`);
                toastInfo('Hard Work', `Performance is now ${d.work.performance}%.`, 'good');
              })
            }
          />
          <SheetRow
            icon="⏰"
            title="Hours"
            subtitle={`Currently ${hours} hrs/week · Adjust schedule`}
            rightText={`${hours}h/wk`}
            onClick={() =>
              notify({
                id: uid('pop'),
                kicker: w.company,
                title: 'Weekly Work Hours',
                body: 'More hours boost performance and risk stress. Fewer hours free up happiness.',
                slider: {
                  label: 'Hours per week',
                  min: 20,
                  max: 60,
                  step: 2,
                  defaultValue: hours,
                  formatValue: (v) => `${v} hrs/wk`,
                  actionLabel: 'Set Hours',
                  onConfirm: (nextHours) => {
                    mutate((d) => {
                      if (!d.work) return;
                      d.work.hours = nextHours;
                      addLog(d, `I set my work schedule at ${d.work.company} to ${nextHours} hours per week.`);
                    });
                    toastInfo('Hours Updated', `Schedule set to ${nextHours} hrs/week.`, 'good');
                  },
                },
              })
            }
          />
          <SheetRow
            icon="🧑‍🤝‍🧑"
            title="Co-workers"
            subtitle="Interact with my team"
            onClick={() => {
              if (!s.people.some((p) => p.role === 'Coworker')) {
                mutate((d) => ensurePeers(d, 'Coworker', 3));
              }
              push({ type: 'jobCoworkers' });
            }}
          />
          <SheetRow
            icon="👔"
            title={supervisor ? `Supervisor (${supervisor.name})` : 'Supervisor'}
            subtitle={supervisor ? <StatBar label="Relationship" value={supervisor.rel} compact /> : 'Meet my supervisor'}
            onClick={() => {
              if (supervisor) {
                push({ type: 'npc', npcId: supervisor.id });
                return;
              }
              mutate((d) => {
                ensurePeers(d, 'Coworker', 3);
              });
              push({ type: 'jobCoworkers' });
            }}
          />
          <SheetRow
            icon="💰"
            title="Ask for a Raise"
            subtitle="Better odds with high performance & good boss relationship"
            onClick={() =>
              guardOnce('raise', (d) => {
                if (!d.work) return;
                const supRel = d.people.find((p) => p.role === 'Coworker' && p.isSupervisor)?.rel ?? 50;
                const score = d.work.performance * 0.75 + supRel * 0.25;
                if (Math.random() * 115 < score) {
                  d.work.salary = Math.round(d.work.salary * 1.1);
                  if (!d.peakJob || d.work.salary > d.peakJob.salary) {
                    d.peakJob = { title: d.work.title, salary: d.work.salary };
                  }
                  addLog(d, `I got a 10% raise to ${formatMoney(d.work.salary)}/yr!`, 'milestone');
                  toastInfo('Raise Approved!', `New salary: ${formatMoney(d.work.salary)}/yr.`, 'good');
                } else {
                  addLog(d, 'My boss turned down my raise request.');
                  toastInfo('No Raise', 'My boss said maybe next year.', 'bad');
                }
              })
            }
          />
          <SheetSection title="Leave" />
          {s.age >= 60 && (
            <SheetRow
              icon="🌴"
              title="Retire with Pension"
              subtitle={`Est. ${formatMoney(Math.round(w.salary * 0.45))}/yr pension`}
              onClick={() => {
                mutate((d) => {
                  if (!d.work) return;
                  d.pension = Math.round(d.work.salary * 0.45);
                  addLog(d, `I retired from ${d.work.title} with a ${formatMoney(d.pension)}/yr pension.`, 'milestone');
                  d.work = null;
                  d.retired = true;
                  d.people = d.people.filter((p) => p.role !== 'Coworker');
                });
                closeAll();
              }}
            />
          )}
          <SheetRow
            icon="🚪"
            title={w.isMilitary ? 'Discharge / Resign' : 'Resign'}
            subtitle="Leave this job"
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: w.isMilitary ? 'Leave the military?' : 'Resign?',
                body: `Quit my position as ${w.title}?`,
                buttons: [
                  { label: 'Stay', variant: 'secondary' },
                  {
                    label: 'Resign',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        addLog(d, `I resigned as ${d.work?.title}.`);
                        d.work = null;
                        d.people = d.people.filter((p) => p.role !== 'Coworker');
                      });
                      closeAll();
                    },
                  },
                ],
              })
            }
          />
        </div>
      ),
    };
  }

  if (route.type === 'gigs') {
    return {
      title: 'Freelance Gigs',
      body: (
        <div>
          {FREELANCE_GIGS.map((g) => (
            <SheetRow
              key={g.label}
              icon={g.icon}
              title={g.label}
              rightText={`${formatMoney(g.min)}–${formatMoney(g.max)}`}
              onClick={() =>
                guardOnce(`gig_${g.label}`, (d) => {
                  const earned = rand(g.min, g.max);
                  d.cash += earned;
                  addLog(d, `I did a freelance gig (${g.label.toLowerCase()}) and earned ${formatMoney(earned)}.`);
                  toastInfo(g.label, `I earned ${formatMoney(earned)}.`, 'good');
                })
              }
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'parts') {
    return {
      title: 'Part-Time Jobs',
      body: (
        <div>
          {PART_TIME_JOBS.map((pt) => (
            <SheetRow
              key={pt.title}
              icon={pt.icon}
              title={pt.title}
              rightText={`${formatMoney(pt.salary)}/yr`}
              onClick={() => {
                mutate((d) => {
                  d.partTime = pt;
                  addLog(d, `I started a part-time job as a ${pt.title}.`, 'milestone');
                });
                toastInfo('Hired!', `I am now working part-time as a ${pt.title}.`, 'good');
                closeAll();
              }}
            />
          ))}
        </div>
      ),
    };
  }

  return null;
}
