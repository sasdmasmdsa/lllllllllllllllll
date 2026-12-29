import {
  CHILD_DILEMMAS,
  CRITIC_QUOTES,
  FIRST_NAMES,
  FRANCHISES,
  LAST_NAMES,
  LIFE_SCENARIOS,
} from './data';
import { rollBullyPopup } from './bullyEvents';
import { formatRoleLabel, getOscarCategory, pickOscarNominees } from './roles';
import { checkOrphanageTrigger, rollChildhoodPopup } from './childEvents';
import { rollClassmateActingUpPopup } from './classmateEvents';
import {
  rollClassClownPopup,
  rollFamilyPetOfferPopup,
  rollInstructorConductPopup,
} from './schoolAndPetEvents';
import {
  rollCarGiftOfferPopup,
  rollSchoolDancePopup,
  rollSwearClubPopup,
} from './milestoneAndSchoolEvents';
import {
  rollClubOrTryoutPopup,
  rollFirstKissPopup,
  rollNeighborsMoviePopup,
} from './teenAndClubEvents';
import {
  rollDaredevilPopup,
  rollPlaygroundPopup,
  rollSchoolPeerPressurePopup,
  rollSubstanceOfferPopup,
} from './peerPressureAndPlayEvents';
import {
  rollFamilyEmigrationPopup,
  rollFamilyTripPopup,
  rollPickingTeamsPopup,
} from './tripsTeamsEmigrationEvents';
import {
  rollAutoDrivingLicensePopup,
  rollVaccinationPopup,
} from './vaccinationAndLicenseEvents';
import {
  rollAnswerKeyPopup,
  rollBleacherBullyPopup,
  rollCastingCallPopup,
  rollClubPromotionPopup,
  rollDistractionPopup,
  rollInstrumentsPopup,
  rollLockerRoomTalkPopup,
  rollPepRallyPopup,
  rollPottyFlavorsPopup,
  rollPrankstersPopup,
  rollSneezePopup,
} from './schoolScenarioPack';
import { tickActiveAddictions } from './addictionSystem';
import { rollBoostEventPopup, rollChildhoodBoostPopup } from './boostEvents';
import { rollChristmasEventPopup } from './christmasEvents';
import { rollDailyHolidayPopup } from './dailyHolidayEvents';
import { rollYearlyDiseases, tickExistingIllnesses } from './diseaseSystem';
import { rollYearlyEncounterPopup } from './encounterEvents';
import { checkFamousUnlockPopup, rollYearlyFameEventPopup } from './fameEvents';
import { pickNpcDeathCause, pickPetDeathCause, tickAnnualFamilyExpansion } from './familyTree';
import { rollYearlyFriendEnemyPopup } from './friendEvents';
import { rollHalloweenEventPopup } from './halloweenEvents';
import {
  rollAnnualPregnancyPopup,
  rollBootyCallPopup,
  rollPremaritalRelationsPopup,
  rollTxxxtPopup,
} from './loveEvents';
import { rollVehicleMaintenancePopup, rollYearlyMiscEventPopup } from './miscEvents';
import { rollOrphanageEventPopup } from './orphanageEvents';
import { rollYearlyPetEventPopup } from './petEvents';
import { rollYearlyPassiveEvents } from './randomEvents';
import { rollYearlyRelationshipEventPopup } from './relationshipEvents';
import { evaluateRelationshipEvents } from './relationshipEventEngine';
import { rollIncomingInsultPopup, rollRelativeInsultedPopup } from './insultSystem';
import { rollHangoutInvitationPopup } from './spendTimeSystem';
import { tickAnnualRelationshipDecay } from './relationshipSystem';
import { buildNewbornChoicesPopup, rollChildCriticalEventPopup } from './romanceAndParenting';
import { rollYearlySubstancePopup } from './substanceEvents';
import { rollYearlyWorkEventPopup } from './workEvents';
import {
  addLog,
  buildFilmCast,
  calcAnnualExpenses,
  calcAnnualIncome,
  calcNetWorth,
  createNpc,
  ensurePeers,
  estimateRoleFee,
  getAgentCommissionPct,
  REAL_CAST_VERSION,
  scaleActingGain,
} from './engine';
import { FRANCHISE_FULL_CASTS } from './realCasts';
import { CharacterState, FilmCredit, FilmRoleType, Gender, PopupRequest } from './types';
import { clamp, formatMoney, npcAgeOf, npcLabel, pick, rand, uid } from './utils';

export interface YearTickResult {
  popups: PopupRequest[];
  confetti: boolean;
  sound: 'age' | 'win' | 'bad';
  died: boolean;
}

export function runYearTick(
  s: CharacterState,
  onMutate: (mutator: (draft: CharacterState) => void, nextPopups?: PopupRequest[], triggerConfetti?: boolean) => void,
): YearTickResult {
  const popups: PopupRequest[] = [];
  let confetti = false;
  let sound: 'age' | 'win' | 'bad' = 'age';

  // Snapshot previous relationships for bar change indicators
  s.people.forEach((p) => {
    p.prevRel = p.rel;
  });

  // 1. Resolve any active filming job before advancing the year
  if (s.activeFilm) {
    const job = s.activeFilm;
    s.activeFilm = null;
    const costarRel = job.costarRel ?? job.castRel;
    const directorRel = job.directorRel ?? job.castRel;
    const avgRel = job.castMembers?.length
      ? Math.round(job.castMembers.reduce((sum, m) => sum + m.rel, 0) / job.castMembers.length)
      : Math.round((costarRel + directorRel) / 2);

    // High director & co-star rapport lowers firing risk; low rapport risks termination
    const fireRisk = directorRel >= 70 ? 0.1 : avgRel < 22 ? 0.45 : avgRel < 30 ? 0.28 : 0;
    if (fireRisk > 0 && avgRel < 35 && Math.random() < fireRisk) {
      const repLoss = 12;
      const fameLoss = 5;
      s.reputation = clamp((s.reputation ?? 50) - repLoss);
      s.fame = clamp(s.fame - fameLoss);
      s.happiness = clamp(s.happiness - 10);
      sound = 'bad';
      addLog(
        s,
        `I was fired from '${job.title}' mid-production after constant clashes with the cast and crew.`,
        'bad',
      );
      popups.push({
        id: uid('pop'),
        kicker: 'Production Crisis',
        title: `Fired from ${job.title}`,
        tone: 'bad',
        body: 'Your clashes with the cast and director became unbearable. The studio terminated your contract and recast the role.',
        meters: [{ label: 'Cast & Crew', value: avgRel }],
      });
    } else {
      // Step 1: Final Rating = (Script Quality * 0.4) + (Preparation * 0.3) + (Acting Skill * 0.2) + (Cast Relationship * 0.1)
      const finalRating = clamp(
        Math.round(
          job.quality * 0.4 +
            job.prep * 0.3 +
            s.talent * 0.2 +
            avgRel * 0.1,
        ),
      );
      const perf = clamp(Math.round(s.talent * 0.5 + job.prep * 0.5 + rand(-6, 6)));

      // Step 2: Box Office = Budget * (Final Rating / 50) * (1 + Hype Bonus + Fame Bonus)
      const hypeVal = job.hype ?? 15;
      const hypeBonus = (hypeVal / 100) * 0.8;
      const fameBonus = s.fame / 120;
      const budget = Math.round(job.budgetM * 1_000_000);
      const franchiseMult = job.franchiseId != null ? 1.15 : 1;
      const gross = Math.round(budget * (finalRating / 50) * (1 + hypeBonus + fameBonus) * franchiseMult);
      const mult = gross / Math.max(1, budget);
      const roi = mult.toFixed(1);

      const isBlockbuster = mult > 2;
      const isBomb = mult < 1;
      const verdict = isBlockbuster
        ? 'Blockbuster Hit'
        : mult >= 1.3
          ? 'Success'
          : isBomb
            ? 'Box Office Bomb'
            : 'Break Even';
      const quoteTier =
        finalRating >= 84
          ? 'masterpiece'
          : finalRating >= 68
            ? 'great'
            : finalRating >= 50
              ? 'mixed'
              : 'pan';
      const criticQuote = pick(CRITIC_QUOTES[quoteTier]);
      const share = job.role === 'Lead' ? 1 : job.role === 'Supporting' ? 0.45 : 0.15;

      const fameDelta = isBlockbuster
        ? Math.round((10 + Math.sqrt(job.budgetM) * 0.7) * (share + 0.3))
        : isBomb
          ? -Math.round((4 + (job.role === 'Lead' ? 4 : 1)))
          : Math.round((3 + Math.sqrt(job.budgetM) * 0.25) * (share + 0.2));
      const repDelta =
        (isBlockbuster ? 10 : finalRating >= 80 ? 7 : finalRating >= 65 ? 3 : isBomb ? -8 : 0) +
        (avgRel >= 75 ? 3 : avgRel < 30 ? -6 : 0);

      // Step 3: Financial Settlement (base salary + backend points, minus Agent commission)
      const commPct = getAgentCommissionPct(s);
      const grossBaseFee = estimateRoleFee(s, job.budgetM, job.role, job.payMult, false);
      const baseFee = estimateRoleFee(s, job.budgetM, job.role, job.payMult, true);
      const netProfit = Math.max(0, gross - budget);
      const backendPct = job.backendPoints ?? 0;
      const grossBackend = backendPct > 0 && netProfit > 0 ? Math.round(netProfit * backendPct) : 0;
      const backendPay =
        grossBackend > 0 ? Math.round(grossBackend * (1 - commPct / 100)) : 0;
      const totalFee = baseFee + backendPay;
      const totalAgentCut = Math.max(0, grossBaseFee + grossBackend - totalFee);

      s.cash += totalFee;
      s.currentActingEarnings += totalFee;
      s.fame = clamp(s.fame + fameDelta);
      s.reputation = clamp((s.reputation ?? 50) + repDelta);
      const permGain = scaleActingGain(s, Math.max(1, Math.round(2 + (job.prep - 50) / 25)));
      s.talent = clamp(s.talent + permGain);
      s.happiness = clamp(s.happiness + (isBlockbuster ? 12 : mult >= 1.3 ? 6 : isBomb ? -10 : 1));

      if (mult >= 1.3) {
        confetti = true;
        sound = 'win';
      } else if (isBomb) {
        sound = 'bad';
      }

      // Step 4: Academy Awards (Oscar) Check weighted by real-life acclaim
      // Popcorn blockbusters (Avengers, Mario, Minions, Spider-Man, etc.) rarely earn acting Oscars,
      // whereas prestige dramas & acclaimed classics dominate nominations.
      const scriptQuality = job.quality ?? 70;
      const isPopcorn =
        /avengers|spider-man|mario|minions|resident evil|pegasus|transformers|jurassic|despicable|toy story|deadpool|guardians|iron man|thor|captain america|ant-man|aquaman|venom|fast & furious|john wick|mission: impossible/i.test(
          job.title,
        );
      const acclaimMult =
        scriptQuality >= 94
          ? 1.35
          : scriptQuality >= 90
            ? 1.15
            : scriptQuality >= 85
              ? 0.9
              : scriptQuality >= 78
                ? 0.42
                : 0.12;
      const franchisePenalty = isPopcorn ? 0.1 : job.franchiseId != null ? 0.38 : 1.0;

      const nominatedAwards: string[] = [];
      const eligibleForAwards =
        job.role !== 'Bit' &&
        s.age >= 10 &&
        finalRating >= (isPopcorn ? 88 : 83) &&
        job.prep >= 78;
      let oscarNom = false;
      if (eligibleForAwards) {
        const nomPower = s.talent * 0.48 + s.fame * 0.32 + (finalRating - 83) * 2.2;
        const nomChance = clamp(
          (0.18 + nomPower / 235) * acclaimMult * franchisePenalty,
          0.01,
          0.88,
        );
        oscarNom = Math.random() < nomChance;
        if (oscarNom) nominatedAwards.push('Oscar');
      }

      const roleLabel = formatRoleLabel(job.characterName, job.role);
      const credit: FilmCredit = {
        id: uid('cr'),
        title: job.title,
        kind: job.franchiseId != null ? 'Franchise' : 'Film',
        role: roleLabel,
        director: job.director,
        costarName: job.costarName,
        age: s.age,
        budget,
        boxOffice: gross,
        fee: totalFee,
        critics: finalRating,
        performance: perf,
        verdict,
        criticQuote,
        nominatedAwards,
        awards: [],
      };
      s.filmCredits.unshift(credit);

      const pressNote =
        avgRel < 30
          ? '\nRumors of your difficult behavior on set leaked to the press.'
          : '';
      const backendLine =
        backendPay > 0
          ? '\nYour backend deal paid out a bonus from the box office profits.'
          : '';
      const agentLine =
        commPct > 0 && s.agentProfile
          ? `\n${s.agentProfile.name} collected their agency commission before payout.`
          : '';
      const buzzLine = nominatedAwards.length
        ? `\nAwards Buzz: Nominated for ${nominatedAwards.join(' & ')}!`
        : eligibleForAwards
          ? '\nAwards Buzz: Critics are praising your work this season.'
          : '';

      addLog(
        s,
        `My movie '${job.title}' was a ${verdict.toLowerCase()}! It grossed ${formatMoney(gross)} at the box office against a budget of ${formatMoney(budget)}.${nominatedAwards.length ? ` Nominated for ${nominatedAwards.join(' & ')}!` : ''}`,
        'film',
      );

      popups.push({
        id: uid('pop'),
        kicker: 'Movie',
        cardStyle: mult >= 1.3 ? 'green' : isBomb ? 'red' : 'blue',
        title: job.title,
        body: `Your movie '${job.title}' was a ${verdict.toLowerCase()}.\n\n${criticQuote}${pressNote}${backendLine}${agentLine}${buzzLine}`,
        rows: [
          { label: 'Movie', value: job.title },
          { label: 'Your Role', value: roleLabel },
          { label: 'Director', value: job.director },
          ...(job.costarName ? [{ label: 'Co-star', value: job.costarName }] : []),
          { label: 'Budget', value: formatMoney(budget) },
          { label: 'Box Office', value: formatMoney(gross) },
        ],
        meters: [
          { label: 'Box Office', value: clamp(mult * 35) },
          { label: 'Critical Acclaim', value: finalRating },
          { label: 'Your Performance', value: perf },
        ],
      });

      if (totalFee > 0) {
        popups.push({
          id: uid('pop'),
          cardStyle: 'blue',
          dismissibleBackdrop: true,
          title: '$$$',
          body: `${job.title} has issued payment for your work as ${job.characterName ? `${job.characterName} (${job.role})` : `a ${job.role.toLowerCase()} role`}.${
            backendPay > 0 ? '\n\nIncludes your share of the profits.' : ''
          }${commPct > 0 && s.agentProfile ? `\nYour agent ${s.agentProfile.name} deducted their cut.` : ''}`,
          rows: [{ label: 'Compensation', value: formatMoney(totalFee) }],
        });
      }

      // Franchise contract follow-up
      if (job.franchiseId != null && s.contracts[job.franchiseId]) {
        const fr = FRANCHISES[job.franchiseId];
        const con = s.contracts[job.franchiseId];
        con.nextIndex += 1;
        con.waitYears = s.age < 18 ? 1 : 2;
        if (con.nextIndex >= fr.length) {
          delete s.contracts[job.franchiseId];
          s.doneFranchises[job.franchiseId] = true;
          addLog(s, `I completed the entire ${fr.name} saga!`, 'award');
        } else if (isBomb) {
          delete s.contracts[job.franchiseId];
          addLog(s, `The studio canceled the rest of the ${fr.name} franchise.`, 'bad');
        } else if (isBlockbuster) {
          con.payMult = Number((con.payMult * 1.5).toFixed(2));
          addLog(
            s,
            `It was a blockbuster! ${s.agentProfile ? s.agentProfile.name : 'The studio'} secured a 50% raise for the next ${fr.name} film.`,
            'milestone',
          );
        }
      }

      // Academy Awards (Oscar) Mini Ceremony with real competing nominees
      if (oscarNom) {
        const category = getOscarCategory(s.gender, job.role);
        const rivals = pickOscarNominees(s.gender, job.role, job.title, job.replacesActor);
        const winPower = (s.talent * 0.55 + s.fame * 0.45) / 250;
        const acclaimWinMod =
          scriptQuality >= 94 ? 0.14 : scriptQuality >= 90 ? 0.06 : scriptQuality >= 84 ? 0 : -0.08;
        const popcornWinMult = isPopcorn ? 0.35 : job.franchiseId != null ? 0.65 : 1.0;
        const baseOdds = clamp((0.18 + winPower + acclaimWinMod) * popcornWinMult, 0.03, 0.68);
        const playerName = s.name;
        const filmTitle = job.title;
        const charLabel = job.characterName ? `${job.characterName} in '${filmTitle}'` : `'${filmTitle}'`;
        const creditId = credit.id;

        const nomineeRows = [
          { label: playerName, value: `${filmTitle} (You)` },
          ...rivals.map((r) => ({ label: r.actor, value: r.film })),
        ];

        const revealEnvelope = (attendMod: number, skipped = false) => {
          const won = Math.random() < clamp(baseOdds + attendMod, 0.08, 0.9);
          if (won) {
            const audienceMood = pick([
              { key: 'humility', hint: 'The room is hushed and reverent — they want grace and gratitude.', target: { humility: 80, passion: 45, humor: 25 } },
              { key: 'passion', hint: 'The crowd is electric and deeply moved — they want raw heart.', target: { humility: 45, passion: 85, humor: 25 } },
              { key: 'humor', hint: 'It’s been a long, loose night — the crowd is ready to laugh.', target: { humility: 35, passion: 40, humor: 80 } },
            ]);
            onMutate(
              (d) => {
                d.oscars += 1;
                d.fame = clamp(d.fame + 10);
                d.reputation = clamp((d.reputation ?? 50) + 12);
                const target = d.filmCredits.find((c) => c.id === creditId);
                if (target) target.awards.push(`Oscar (${category})`);
                addLog(d, `🏆 I won the Oscar for ${category} for '${filmTitle}'!`, 'award');
              },
              [
                {
                  id: uid('pop'),
                  kicker: 'Academy Awards',
                  cardStyle: 'award',
                  icon: '🏆',
                  title: 'And the Oscar goes to… YOU!',
                  tone: 'award',
                  body: skipped
                    ? `Your name is read live on air! You won ${category} for ${charLabel}. Your co-star accepted the statuette on your behalf.`
                    : `The Dolby Theatre erupts as your name is read! You walk onstage to accept the Oscar for ${category} for ${charLabel}.\n\n${audienceMood.hint}`,
                  rows: [{ label: 'Category', value: category }, { label: 'Winner', value: `${playerName} — ${filmTitle}` }],
                  ...(skipped
                    ? { buttons: [{ label: 'Celebrate at home', variant: 'primary' as const }] }
                    : {
                        multiSlider: {
                          sliders: [
                            { id: 'humility', label: 'Humility', min: 0, max: 100, step: 5, defaultValue: 50, lowLabel: 'Reserved', highLabel: 'Gracious' },
                            { id: 'passion', label: 'Passion', min: 0, max: 100, step: 5, defaultValue: 50, lowLabel: 'Composed', highLabel: 'Tearful' },
                            { id: 'humor', label: 'Humor', min: 0, max: 100, step: 5, defaultValue: 35, lowLabel: 'Serious', highLabel: 'Bold' },
                          ],
                          actionLabel: 'Deliver Acceptance Speech',
                          onConfirm: (vals) => {
                            const err =
                              (Math.abs((vals.humility ?? 50) - audienceMood.target.humility) +
                                Math.abs((vals.passion ?? 50) - audienceMood.target.passion) +
                                Math.abs((vals.humor ?? 35) - audienceMood.target.humor)) /
                              3;
                            const aligned = err <= 22;
                            const misaligned = err >= 40;
                            onMutate(
                              (d) => {
                                if (aligned) {
                                  d.fame = clamp(d.fame + 10);
                                  d.reputation = clamp((d.reputation ?? 50) + 10);
                                  d.happiness = clamp(d.happiness + 12);
                                  addLog(d, `My Oscar speech for '${filmTitle}' brought the Dolby Theatre to its feet and went viral!`, 'milestone');
                                } else if (misaligned) {
                                  d.fame = clamp(d.fame - 3);
                                  d.reputation = clamp((d.reputation ?? 50) - 6);
                                  d.happiness = clamp(d.happiness - 3);
                                  addLog(d, `My Oscar speech for '${filmTitle}' misread the room and drew backlash.`, 'bad');
                                } else {
                                  d.fame = clamp(d.fame + 4);
                                  d.reputation = clamp((d.reputation ?? 50) + 4);
                                  d.happiness = clamp(d.happiness + 7);
                                  addLog(d, `I gave a solid, well-received Oscar acceptance speech for '${filmTitle}'.`);
                                }
                              },
                              [
                                {
                                  id: uid('pop'),
                                  kicker: 'Oscar Speech',
                                  cardStyle: misaligned ? 'red' : 'award',
                                  dismissibleBackdrop: true,
                                  title: aligned ? 'Standing Ovation!' : misaligned ? 'Awkward Silence…' : 'Warm Applause',
                                  body: aligned
                                    ? 'You read the room perfectly! Every camera caught the standing ovation and your speech dominated headlines worldwide.'
                                    : misaligned
                                      ? 'Your tone clashed with the mood in the room. Critics called the speech tone-deaf on the morning shows.'
                                      : 'The audience applauded politely as the orchestra gently played you offstage.',
                                },
                              ],
                              aligned,
                            );
                          },
                        },
                      }),
                },
              ],
              true,
            );
          } else {
            const winner = rivals.length > 0 ? pick(rivals) : { actor: 'another nominee', film: 'their film' };
            onMutate(
              (d) => {
                addLog(d, `I lost the Oscar for ${category} to ${winner.actor} ('${winner.film}').`);
              },
              [
                {
                  id: uid('pop'),
                  kicker: 'Academy Awards',
                  cardStyle: 'blue',
                  icon: '✉️',
                  title: `Winner: ${winner.actor}`,
                  body: skipped
                    ? `Watching from home, ${winner.actor} takes home the Oscar for ${category} for '${winner.film}'.`
                    : `The presenter opens the envelope: "${winner.actor}, '${winner.film}'!"\n\nThe cameras cut straight to your face.`,
                  rows: [
                    { label: 'Category', value: category },
                    { label: 'Winner', value: `${winner.actor} — ${winner.film}` },
                    { label: 'Your Nomination', value: `${playerName} — ${filmTitle}` },
                  ],
                  buttons: skipped
                    ? [
                        {
                          label: 'Congratulate them online',
                          variant: 'primary' as const,
                          onClick: () =>
                            onMutate((d) => {
                              d.reputation = clamp((d.reputation ?? 50) + 2);
                              addLog(d, `I posted congratulations to ${winner.actor}.`);
                            }),
                        },
                        { label: 'Turn off the TV', variant: 'secondary' as const },
                      ]
                    : [
                        {
                          label: 'Clap graciously',
                          variant: 'primary' as const,
                          onClick: () =>
                            onMutate((d) => {
                              d.fame = clamp(d.fame + 3);
                              d.reputation = clamp((d.reputation ?? 50) + 2);
                              addLog(d, `I stood and applauded warmly for ${winner.actor}.`);
                            }),
                        },
                        {
                          label: 'Scowl spitefully',
                          variant: 'danger' as const,
                          onClick: () =>
                            onMutate((d) => {
                              d.fame = clamp(d.fame - 5);
                              addLog(d, 'My bitter reaction at the Oscars went viral overnight.', 'bad');
                            }),
                        },
                        {
                          label: 'Slip out to the afterparty',
                          variant: 'secondary' as const,
                          onClick: () =>
                            onMutate((d) => {
                              d.happiness = clamp(d.happiness + 4);
                              addLog(d, 'I shrugged off the loss and hit the afterparty early.');
                            }),
                        },
                      ],
                },
              ],
            );
          }
        };

        const openStageCeremony = () => {
          onMutate(() => {}, [
            {
              id: uid('pop'),
              kicker: 'Academy Awards',
              cardStyle: 'award',
              icon: '🎭',
              title: category,
              tone: 'award',
              body: `The lights dim at the Dolby Theatre as the presenter reads the nominees for ${category}...`,
              rows: nomineeRows,
              buttons: [
                {
                  label: 'Open the envelope',
                  variant: 'primary',
                  onClick: () => revealEnvelope(0.05, false),
                },
              ],
            },
          ]);
        };

        popups.push({
          id: uid('pop'),
          kicker: 'The Oscars',
          cardStyle: 'award',
          icon: '🏆',
          title: 'Oscar Nomination!',
          tone: 'award',
          body: `You've been nominated for ${category} for playing ${charLabel}!`,
          rows: [
            { label: 'Category', value: category },
            ...nomineeRows,
          ],
          buttons: [
            {
              label: 'Attend the ceremony',
              variant: 'primary',
              onClick: openStageCeremony,
            },
            {
              label: 'Skip the ceremony',
              variant: 'danger',
              onClick: () => {
                onMutate((d) => {
                  d.fame = clamp(d.fame - 3);
                  addLog(d, 'I skipped the Oscars ceremony.', 'bad');
                });
                revealEnvelope(-0.1, true);
              },
            },
          ],
        });
      }
    }
  }

  // 2. Advance age & reset yearly flags
  const workedThisYearSnap = s.workedThisYear;
  s.age += 1;
  s.workedThisYear = false;
  s.roleOffers = [];
  s.roleOffersAge = -1;
  s.auditionedKeys = [];
  if (s.agentProfile) {
    s.agentProfile.age += 1;
    s.agentProfile.experienceYears += 1;
    s.agentProfile.interactedThisYear = false;
    s.agentProfile.relationship = clamp((s.agentProfile.relationship ?? 65) + rand(-3, 2));
    if ((s.agentProfile.relationship ?? 65) < 25 && Math.random() < 0.35) {
      const droppedName = s.agentProfile.name;
      s.agent = false;
      s.agentProfile = null;
      s.roleOffers = [];
      s.roleOffersAge = -1;
      addLog(s, `My talent agent ${droppedName} dropped me as a client due to our strained relationship.`, 'bad');
      popups.push({
        id: uid('pop'),
        kicker: 'Representation',
        cardStyle: 'red',
        title: 'Dropped by Agent',
        tone: 'bad',
        body: `${droppedName} terminated your representation contract after your relationship fell apart.`,
      });
    }
  }
  if (s.studioBlacklistYears && s.studioBlacklistYears > 0) {
    s.studioBlacklistYears = Math.max(0, s.studioBlacklistYears - 1);
  }
  if (!s.heirloomReady && Math.random() < 0.28) {
    s.heirloomReady = true;
  }
  s.prayReady = true;
  if (s.heirlooms) {
    s.heirlooms.forEach((h) => {
      h.ageYears += 1;
      h.playedThisYear = false;
      const mult = h.rarity === 'Super Rare' ? 1.04 : h.rarity === 'Rare' ? 1.025 : 1.01;
      h.value = Math.max(10, Math.round(h.value * mult));
      h.condition = clamp(h.condition - (Math.random() < 0.35 ? 1 : 0));
    });
  }
  s.socials.forEach((acc) => {
    acc.postsThisYear = 0;
    const growth = Math.max(5, Math.round(acc.followers * (0.04 + Math.random() * 0.08) + s.fame * 80));
    acc.followers += growth;
    if (acc.monetized) {
      const adPay = Math.round(acc.followers * 0.02);
      s.cash += adPay;
      if (adPay >= 500) {
        addLog(s, `My ${acc.platform} account earned ${formatMoney(adPay)} in ad revenue.`);
      }
    }
  });

  // 3. Natural stat drift & adult transition (with Fame decay tied to inactivity, aging, and Looks)
  if (s.fame > 10) {
    const inactiveDecay = workedThisYearSnap ? 1 : rand(3, 5);
    const ageDecay = s.age > 55 ? 2 : s.age > 40 ? 1 : 0;
    const looksDecay = s.looks < 45 ? 1 : 0;
    const totalDecay = inactiveDecay + ageDecay + looksDecay;
    s.fame = clamp(s.fame - totalDecay);
  }
  if (s.age > 30) s.looks = clamp(s.looks - (s.age > 55 ? 2 : 1));
  if (s.age > 35) s.health = clamp(s.health - (s.age > 65 ? 4 : s.age > 50 ? 2 : 1));
  if (s.age < 22) s.smarts = clamp(s.smarts + 2);
  s.happiness = clamp(s.happiness + 2);

  if (s.age === 18) {
    s.fame = clamp(s.fame * 0.8);
    if (s.inOrphanage) {
      s.inOrphanage = false;
      addLog(s, 'I turned 18 and aged out of the orphanage.', 'milestone');
    }
    addLog(s, 'I turned 18. Adult casting directors need convincing all over again.', 'milestone');
  }

  // Automatic one-time 🌟 Famous unlock banner
  const famousBanner = checkFamousUnlockPopup(s, onMutate);
  if (famousBanner) {
    popups.push(famousBanner);
    confetti = true;
    sound = 'win';
  }

  // 4. Jail / Juvie countdown & transfer at age 18 + Death sentence countdown
  if (s.jailYears > 0) {
    s.jailYears -= 1;
    if ((s.juvieYears ?? 0) > 0) s.juvieYears = Math.max(0, (s.juvieYears ?? 0) - 1);
    s.prisonBehavior = clamp((s.prisonBehavior ?? 65) + rand(-4, 6));
    s.prisonRespect = clamp((s.prisonRespect ?? 45) + rand(-3, 5));
    s.prisonRelations = clamp((s.prisonRelations ?? 50) + rand(-3, 4));
    if (s.deathSentenceYearsLeft != null) {
      s.deathSentenceYearsLeft -= 1;
      if (s.deathSentenceYearsLeft <= 0) {
        s.health = 0;
        s.dead = true;
        s.deathCause = `Executed by ${s.deathSentenceMethod ?? 'lethal injection'}`;
        addLog(s, `I was executed by ${s.deathSentenceMethod ?? 'lethal injection'} at age ${s.age}.`, 'bad');
      }
    } else if (s.age >= 18 && (s.pendingAdultPrisonYears ?? 0) > 0 && s.jailYears === 0) {
      const rem = s.pendingAdultPrisonYears ?? 0;
      s.pendingAdultPrisonYears = 0;
      s.jailYears = rem;
      addLog(s, `Having turned 18, I was transferred from juvenile detention to adult prison for the remaining ${rem} year${rem === 1 ? '' : 's'} of my sentence.`, 'bad');
      popups.push({
        id: uid('juv_xfer'),
        kicker: 'Transfer',
        title: '🔒 Adult Prison Transfer',
        tone: 'bad',
        body: `Now that you've turned 18, you've been transferred from juvenile detention to adult prison to serve the remaining ${rem} year${rem === 1 ? '' : 's'} of your sentence.`,
      });
    } else if (s.jailYears === 0) {
      addLog(s, 'I was released from prison and stepped back into the world.', 'milestone');
    }
  }

  // 5. Finances (REAL integer-dollar cashflow & real debt!)
  s.lastActingEarnings = s.currentActingEarnings;
  s.currentActingEarnings = 0;
  const income = calcAnnualIncome(s);
  const expenses = calcAnnualExpenses(s);

  s.cash += income.salaryGross - income.tax + income.partTime + income.rental + income.pension;
  s.cash -= expenses.living + expenses.kids + expenses.maintenance;

  // Apply mortgage principal reductions
  s.assets.forEach((a) => {
    a.age += 1;
    if (a.category === 'property') {
      a.currentValue = Math.round(a.currentValue * (1 + rand(2, 5) / 100));
      a.condition = clamp(a.condition - rand(1, 3));
      if (a.mortgageRemaining && a.mortgageRemaining > 0) {
        const pay = Math.min(a.mortgageRemaining, a.mortgagePayment ?? 0);
        s.cash -= pay;
        a.mortgageRemaining -= pay;
        if (a.mortgageRemaining === 0) {
          addLog(s, `I finally paid off the mortgage on my ${a.name}!`, 'milestone');
        }
      }
    } else if (a.category === 'vehicle') {
      a.currentValue = Math.max(200, Math.round(a.currentValue * (1 - rand(6, 11) / 100)));
      a.condition = clamp(a.condition - rand(3, 6));
    } else {
      a.currentValue = Math.round(a.currentValue * (1 + rand(-2, 7) / 100));
    }
  });

  // Apply loan repayments
  if (s.studentLoan > 0) {
    const pay = Math.min(s.studentLoan, Math.max(1_200, Math.round((s.work?.salary ?? 0) * 0.05)));
    s.cash -= pay;
    s.studentLoan -= pay;
  }
  if (s.bankLoan > 0) {
    const interest = Math.round(s.bankLoan * 0.07);
    s.bankLoan += interest;
    const pay = Math.min(s.bankLoan, Math.round(s.bankLoan * 0.1 + 1_000));
    s.cash -= pay;
    s.bankLoan -= pay;
  }
  // Overdraft interest if cash is negative
  if (s.cash < 0) {
    const fee = Math.max(150, Math.round(Math.abs(s.cash) * 0.05));
    s.cash -= fee;
    if (s.age >= 18) {
      addLog(s, `I am in debt (${formatMoney(s.cash)}). Overdraft interest cost ${formatMoney(fee)}.`, 'bad');
    }
  }

  // Regular job performance & promotion
  if (s.work && !s.jailYears) {
    s.work.yearsWorked += 1;
    const hrs = s.work.hours ?? 40;
    const hrPerfDelta = hrs >= 52 ? 7 : hrs >= 46 ? 3 : hrs <= 32 ? -8 : hrs <= 36 ? -4 : 0;
    const hrHappyDelta = hrs >= 52 ? -6 : hrs >= 46 ? -3 : hrs <= 34 ? 4 : 0;
    s.work.performance = clamp(s.work.performance - 4 + hrPerfDelta);
    if (hrHappyDelta !== 0) s.happiness = clamp(s.happiness + hrHappyDelta);
    if (s.work.performance >= 78 && Math.random() < 0.3 && s.work.level < 4) {
      s.work.level += 1;
      const prefix = s.work.level === 2 ? '' : s.work.level === 3 ? 'Senior ' : 'Lead ';
      const cleanTitle = s.work.title.replace(/^(Senior |Lead )/, '');
      s.work.title = `${prefix}${cleanTitle}`;
      s.work.salary = Math.round(s.work.salary * 1.18);
      if (!s.peakJob || s.work.salary > s.peakJob.salary) {
        s.peakJob = { title: s.work.title, salary: s.work.salary };
      }
      addLog(s, `I was promoted to ${s.work.title} (${formatMoney(s.work.salary)}/yr)!`, 'milestone');
      popups.push({
        id: uid('pop'),
        kicker: 'Career Promotion',
        title: 'Promoted!',
        tone: 'good',
        body: `Congratulations! I was promoted to ${s.work.title} at ${s.work.company} earning ${formatMoney(s.work.salary)} a year.`,
      });
    }
  }

  // 6. Education progression
  if (s.age === 5 && !s.droppedOut) {
    s.education = { stage: 'primary', yearsLeft: 6, clubs: [] };
    ensurePeers(s, 'Classmate', 4);
    ensurePeers(s, 'Faculty', 4);
    addLog(s, 'I started primary school.', 'milestone');
    popups.push({
      id: uid('pop'),
      kicker: 'Education',
      title: 'Primary School',
      body: 'I am starting primary school this year.',
    });
  } else if (s.age === 11 && !s.droppedOut && s.education?.stage === 'primary') {
    s.education = { stage: 'secondary', yearsLeft: 7, isPrivate: s.education.isPrivate, clubs: [] };
    s.people = s.people.filter((p) => p.role !== 'Classmate');
    ensurePeers(s, 'Classmate', 4);
    addLog(s, 'I moved up to secondary school.', 'milestone');
    popups.push({
      id: uid('pop'),
      kicker: 'Education',
      title: 'Secondary School',
      body: 'Time for secondary school. New classmates and tougher exams await.',
    });
  } else if (s.age === 18 && s.education?.stage === 'secondary') {
    s.education = null;
    s.people = s.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
    addLog(s, 'I graduated from secondary school!', 'milestone');
  } else if (
    s.education &&
    (s.education.stage === 'community' || s.education.stage === 'university' || s.education.stage === 'grad')
  ) {
    s.education.yearsLeft -= 1;
    if (s.education.yearsLeft <= 0) {
      const deg = s.education.major ?? 'General Studies';
      if (!s.degrees.includes(deg)) s.degrees.push(deg);
      s.education = null;
      s.people = s.people.filter((p) => p.role !== 'Classmate');
      addLog(s, `I graduated with a degree in ${deg}!`, 'award');
      confetti = true;
      popups.push({
        id: uid('pop'),
        kicker: 'Graduation',
        title: `Graduated in ${deg}!`,
        tone: 'good',
        body: `All those late nights paid off. I now hold a degree in ${deg}.`,
      });
    }
  }

  // 6.5 Drama Club annual acting boost (free)
  if (s.education && s.education.clubs.includes('Drama Club')) {
    const gain = scaleActingGain(s, rand(2, 5));
    s.talent = clamp(s.talent + gain);
    s.happiness = clamp(s.happiness + 2);
    addLog(s, 'I honed my acting skills in Drama Club this year.');
  }

  // 7. Franchise callback (if not already filming & not in jail)
  if (!s.jailYears && !s.activeFilm) {
    for (const key of Object.keys(s.contracts)) {
      const con = s.contracts[Number(key)];
      if (!con) continue;
      con.waitYears -= 1;
      if (con.waitYears <= 0) {
        const fr = FRANCHISES[con.franchiseId];
        const nextFilm = fr.films[con.nextIndex];
        const realRoster = FRANCHISE_FULL_CASTS[fr.name];
        const filteredRoster = realRoster?.filter(
          (m) => !con.replacesActor || m.name.toLowerCase() !== con.replacesActor.toLowerCase(),
        );
        const costarName =
          filteredRoster?.[0]?.name ??
          realRoster?.[0]?.name ??
          `${pick(FIRST_NAMES[Math.random() < 0.5 ? 'F' : 'M'])} ${pick(LAST_NAMES)}`;
        const costarRel = rand(46, 66);
        const directorRel = rand(48, 66);
        const seqRole: FilmRoleType = con.role ?? 'Lead';
        s.activeFilm = {
          title: nextFilm.title,
          director: nextFilm.director,
          costarName,
          budgetM: nextFilm.budgetM,
          quality: rand(70, 92),
          role: seqRole,
          characterName: con.characterName,
          replacesActor: con.replacesActor,
          roleAgeRange: `${fr.minAge}–${fr.maxAge}`,
          payMult: con.payMult,
          franchiseId: fr.id,
          prep: 32,
          castRel: Math.round((costarRel + directorRel) / 2),
          costarRel,
          directorRel,
          castMembers: buildFilmCast(
            nextFilm.title,
            nextFilm.director,
            costarName,
            seqRole,
            directorRel,
            costarRel,
            fr.id,
            con.replacesActor,
          ),
          castVersion: REAL_CAST_VERSION,
          used: {},
        };
        s.workedThisYear = true;
        addLog(
          s,
          `My ${fr.name} contract called me back to return${con.characterName ? ` as ${con.characterName}` : ''} in ${nextFilm.title}!`,
          'film',
        );
        popups.push({
          id: uid('pop'),
          kicker: 'Franchise Callback',
          title: nextFilm.title,
          tone: 'default',
          body: `The studio called me back${con.characterName ? ` to play ${con.characterName}` : ''} in the next chapter of ${fr.name} (directed by ${nextFilm.director}, starring ${costarName}). Open Occupation → Actor to prepare before aging up.`,
        });
        break;
      }
    }
  }

  // 8. Disease & Illness 3-stage lifecycle (Persistence / Recovery -> New Diagnoses)
  popups.push(...tickExistingIllnesses(s));
  if (s.age >= 3 && s.age <= 9 && !s.caughtChickenPox && Math.random() < 0.12) {
    s.caughtChickenPox = true;
    s.illnesses.push({ name: 'Chicken Pox', severity: 5, yearsActive: 0 });
    addLog(s, 'I have been diagnosed with Chicken Pox.', 'bad');
    popups.push({
      id: uid('pop'),
      kicker: 'Diagnosis',
      title: '🤒 Chicken Pox',
      tone: 'bad',
      body: 'You have been diagnosed with Chicken Pox.',
      dismissLabel: 'OK',
    });
  } else {
    popups.push(...rollYearlyDiseases(s));
  }

  // Active addiction annual drains, cravings, interventions, firing & overdose
  if (!s.dead && s.health > 0) {
    popups.push(...tickActiveAddictions(s, onMutate));
  }

  // 9. Relationships: babies, drift, autonomy, deaths & inheritances
  s.people.forEach((p) => {
    if (p.role === 'Late' || p.role === 'Ex') return;
    if (p.role === 'Partner' && p.fixedAge != null) p.fixedAge += 1;
    if (p.role === 'Coworker' && p.fixedAge != null) p.fixedAge += 1;

    // Expecting baby delivery
    if (p.expecting) {
      p.expecting = false;
      const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
      const child = createNpc({
        name: `${pick(FIRST_NAMES[g])} ${s.lastName}`,
        role: 'Child',
        gender: g,
        rel: 100,
        bornAt: s.age,
        withPartner: p.name,
        named: false,
      });
      s.people.push(child);
      s.biologicalChildrenCount = (s.biologicalChildrenCount ?? 0) + 1;
      addLog(s, `👶 ${p.name} and I welcomed a baby ${g === 'F' ? 'girl' : 'boy'}: ${child.name}!`, 'love');
      confetti = true;
      popups.push({
        id: uid('pop'),
        kicker: 'New Arrival',
        title: `Meet ${child.name}!`,
        tone: 'good',
        body: `I welcomed a healthy baby ${g === 'F' ? 'daughter' : 'son'} with ${p.name}. I can rename them from their profile anytime.`,
        input: {
          label: 'First name',
          defaultValue: child.name.split(' ')[0],
          onSubmit: (val) => {
            onMutate(
              (d) => {
                const target = d.people.find((x) => x.id === child.id);
                const cleaned = val.replace(/[<>&"'`]/g, '').trim();
                if (target && cleaned) {
                  target.name = `${cleaned} ${d.lastName}`;
                  addLog(d, `I named my child ${target.name}.`);
                }
                if (target) target.named = true;
              },
              [buildNewbornChoicesPopup(s, child, onMutate)],
            );
          },
        },
      });
    }

    // Annual relationship decay is applied cleanly via tickAnnualRelationshipDecay below.

    // Partner autonomy (higher breakup odds for childhood school romances)
    if (p.role === 'Partner') {
      const teenSplit = s.age < 18 && !p.married && Math.random() < 0.22;
      if (p.rel < 14 || teenSplit) {
        p.role = 'Ex';
        p.married = false;
        p.engaged = false;
        s.happiness = clamp(s.happiness - 14);
        addLog(s, `💔 ${p.name} left me because our relationship fell apart.`, 'bad');
        popups.push({
          id: uid('pop'),
          kicker: 'Breakup',
          title: `${p.name} left me`,
          tone: 'bad',
          body: 'Things grew too distant and they ended the relationship.',
        });
      } else if (!p.engaged && !p.married && p.rel >= 85 && s.age - (p.sinceAge ?? s.age) >= 2 && Math.random() < 0.14) {
        popups.push({
          id: uid('pop'),
          kicker: 'Big Question',
          title: `${p.name} proposed!`,
          tone: 'award',
          body: `${p.name} got down on one knee and asked me to marry them.`,
          buttons: [
            {
              label: 'Say yes!',
              variant: 'primary',
              onClick: () =>
                onMutate(
                  (d) => {
                    const target = d.people.find((x) => x.id === p.id);
                    if (target) {
                      target.engaged = true;
                      target.rel = clamp(target.rel + 20);
                    }
                    d.happiness = clamp(d.happiness + 18);
                    addLog(d, `💍 I said yes to ${p.name}’s proposal!`, 'love');
                  },
                  undefined,
                  true,
                ),
            },
            {
              label: 'Not ready yet',
              variant: 'secondary',
              onClick: () =>
                onMutate((d) => {
                  const target = d.people.find((x) => x.id === p.id);
                  if (target) target.rel = clamp(target.rel - 14);
                  addLog(d, `I turned down ${p.name}’s proposal for now.`, 'bad');
                }),
            },
          ],
        });
      }
    }

    // Death of elderly NPCs + inheritance (with Silent Death Rule for estranged/abandoned kin)
    const npcAge = npcAgeOf(p, s.age);
    if (npcAge > 72 && Math.random() < (npcAge - 70) * 0.025) {
      const wasLabel = npcLabel(p);
      const cause = pickNpcDeathCause(p, npcAge);
      const isExOrFling = p.role === 'Ex' || p.role === 'Fling';
      const isSilent = isExOrFling || Boolean(p.abandoned && (p.role === 'Child' || p.role === 'Grandchild'));
      p.formerRole = p.role;
      if (isExOrFling) {
        if (p.role === 'Fling') p.isFlingEx = true;
        p.role = 'Ex';
      } else {
        p.role = 'Late';
      }
      p.diedAt = s.age;
      p.diedAge = npcAge;
      p.deathCause = cause;
      const inherits =
        !isSilent &&
        (p.formerRole === 'Mother' || p.formerRole === 'Father' || p.married) &&
        p.money > 2_000
          ? Math.round(p.money * (p.married ? 0.85 : 0.45))
          : 0;
      if (inherits > 0) s.cash += inherits;
      if (!isSilent) {
        addLog(
          s,
          `🕯️ My ${wasLabel.toLowerCase()}, ${p.name}, passed away aged ${npcAge} (${cause}).${inherits > 0 ? ` I inherited ${formatMoney(inherits)}.` : ''}`,
          'bad',
        );
        popups.push({
          id: uid('pop'),
          kicker: 'In Mourning',
          title: `${p.name} died`,
          tone: 'bad',
          body: `My ${wasLabel.toLowerCase()}, ${p.name}, passed away aged ${npcAge}.\nCause of death: ${cause}${inherits > 0 ? `\n\nTheir will left me ${formatMoney(inherits)}.` : ''}`,
        });
      }
    }
  });

  // Annual decay (1–5 pts on un-interacted living NPCs) + Devoted Family Man counter
  tickAnnualRelationshipDecay(s);

  // Extended family growth (new siblings/half-siblings, step-parents, nieces/nephews, grandchildren)
  tickAnnualFamilyExpansion(s, popups);

  // 10. Pet aging, relationship decay, illness & health
  const PET_ILLNESSES = ['Fleas', 'Ear Infection', 'Kennel Cough', 'Stomach Bug', 'Arthritis', 'Ringworm'];
  s.pets.forEach((pet) => {
    if (pet.diedAt != null) return;
    pet.age += 1;
    pet.happiness = clamp(pet.happiness - rand(3, 7));
    pet.rel = clamp((pet.rel ?? 75) - rand(1, 4));
    const hasCondition = Boolean(pet.illness);
    pet.health = clamp(
      pet.health - (hasCondition ? rand(6, 12) : pet.age > 8 ? rand(6, 12) : rand(1, 3)),
    );
    if (!pet.illness && Math.random() < (pet.age > 8 || pet.health < 45 ? 0.14 : 0.04)) {
      pet.illness = pick(PET_ILLNESSES);
      addLog(s, `🤒 ${pet.name} (${pet.kind}) came down with ${pet.illness}.`, 'bad');
    }
    const lifespan =
      pet.kind === 'Hamster'
        ? 3
        : pet.kind === 'Rabbit'
          ? 8
          : pet.kind === 'Horse'
            ? 25
            : pet.kind === 'Exotic'
              ? 14
              : 13;
    if (pet.health <= 0 || (pet.age > lifespan && Math.random() < 0.35)) {
      pet.diedAt = s.age;
      pet.deathCause = pickPetDeathCause(pet.illness);
      s.happiness = clamp(s.happiness - 10);
      const deathLine =
        pet.ownership === 'Family'
          ? `The family ${pet.kind.toLowerCase()}, ${pet.name}, died at the age of ${pet.age}.`
          : `Your ${pet.kind.toLowerCase()}, ${pet.name}, died at the age of ${pet.age}.`;
      addLog(s, `🕯️ ${deathLine}`, 'bad');
      popups.push({
        id: uid('pop'),
        kicker: 'In Mourning',
        title: `${pet.name} passed away`,
        tone: 'bad',
        body: `${deathLine} (${pet.deathCause})`,
      });
    }
  });

  // 11. BitLife-paced passive random events & world news (~2–3 lines/yr, no same-year duplicates)
  const passiveLines = rollYearlyPassiveEvents(s);
  for (const line of passiveLines) {
    addLog(s, line.text, line.kind === 'normal' ? 'normal' : line.kind);
  }

  const tryShuffled = (rollers: Array<() => PopupRequest | null>): PopupRequest | null => {
    const order = [...rollers].sort(() => Math.random() - 0.5);
    for (const r of order) {
      const pop = r();
      if (pop) return pop;
    }
    return null;
  };

  // Urgent/milestone triggers always bypass the annual pacing gate.
  const orphanPop = checkOrphanageTrigger(s, onMutate);
  const orphanEventPop = !orphanPop && s.inOrphanage && s.age >= 1 && s.age <= 17 ? rollOrphanageEventPopup(s, onMutate) : null;
  const emigPop = !orphanPop && !orphanEventPop ? rollFamilyEmigrationPopup(s, onMutate) : null;
  const autoDrivePop = !orphanPop && !orphanEventPop && !emigPop ? rollAutoDrivingLicensePopup(s, onMutate) : null;
  const pregPop = !orphanPop && !orphanEventPop && !emigPop && !autoDrivePop && s.age >= 16 && !s.jailYears
    ? rollAnnualPregnancyPopup(s, onMutate)
    : null;

  // Global pacing gate: ~50% of normal years stay popup-free for brisk progression.
  const allowOptionalPopup = popups.length === 0 && Math.random() < (s.age <= 15 ? 0.45 : 0.48);

  if (orphanPop) {
    popups.push(orphanPop);
  } else if (orphanEventPop) {
    popups.push(orphanEventPop);
  } else if (emigPop) {
    popups.push(emigPop);
  } else if (autoDrivePop) {
    popups.push(autoDrivePop);
  } else if (pregPop) {
    popups.push(pregPop);
  } else if (!allowOptionalPopup) {
    // Intentionally quiet year — let passive diary lines & stats advance cleanly.
  } else if (s.age >= 1 && s.age <= 15) {
    const childPop =
      rollDailyHolidayPopup(s, onMutate) ??
      tryShuffled([
        () => rollChildhoodPopup(s, onMutate),
        () => rollChildhoodBoostPopup(s, onMutate),
        () => rollVaccinationPopup(s, onMutate),
        () => rollClubPromotionPopup(s, onMutate),
        () => rollCastingCallPopup(s, onMutate),
        () => rollSneezePopup(s, onMutate),
        () => rollInstrumentsPopup(s, onMutate),
        () => rollDistractionPopup(s, onMutate),
        () => rollPottyFlavorsPopup(s, onMutate),
        () => rollPrankstersPopup(s, onMutate),
        () => rollBleacherBullyPopup(s, onMutate),
        () => rollLockerRoomTalkPopup(s, onMutate),
        () => rollAnswerKeyPopup(s, onMutate),
        () => rollPepRallyPopup(s, onMutate),
        () => rollPickingTeamsPopup(s, onMutate),
        () => rollFamilyTripPopup(s, onMutate),
        () => rollSubstanceOfferPopup(s, onMutate),
        () => rollPlaygroundPopup(s, onMutate),
        () => rollDaredevilPopup(s, onMutate),
        () => rollSchoolPeerPressurePopup(s, onMutate),
        () => rollFirstKissPopup(s, onMutate),
        () => rollNeighborsMoviePopup(s, onMutate),
        () => rollClubOrTryoutPopup(s, onMutate),
        () => rollClassmateActingUpPopup(s, onMutate),
        () => rollBullyPopup(s, onMutate),
        () => rollClassClownPopup(s, onMutate),
        () => rollSchoolDancePopup(s, onMutate),
        () => rollSwearClubPopup(s, onMutate),
        () => rollFamilyPetOfferPopup(s, onMutate),
        () => rollIncomingInsultPopup(s, onMutate),
        () => rollRelativeInsultedPopup(s, onMutate),
        () => rollHangoutInvitationPopup(s, onMutate),
        () => evaluateRelationshipEvents(s, onMutate)[0] ?? null,
      ]);
    if (childPop) {
      popups.push(childPop);
    } else if (s.age >= 3 && s.age <= 7 && Math.random() < 0.25) {
      const d = pick(CHILD_DILEMMAS);
      popups.push({
        id: uid('pop'),
        kicker: 'Childhood Moment',
        title: 'What will I do?',
        body: d.q,
        buttons: d.choices.map((c) => ({
          label: c.label,
          variant: 'primary' as const,
          onClick: () =>
            onMutate((draft) => {
              Object.entries(c.changes).forEach(([k, v]) => {
                const key = k as 'karma' | 'happiness' | 'smarts';
                draft[key] = clamp(draft[key] + (v ?? 0));
              });
              addLog(draft, c.msg);
            }),
        })),
      });
    }
  } else if (s.age >= 16 && !s.jailYears) {
    const carOfferPop = s.age <= 19 ? rollCarGiftOfferPopup(s, onMutate) : null;
    const seasonalPop =
      carOfferPop ??
      rollDailyHolidayPopup(s, onMutate) ??
      rollChristmasEventPopup(s, onMutate) ??
      rollHalloweenEventPopup(s, onMutate);
    if (seasonalPop) {
      popups.push(seasonalPop);
    } else {
      const lifePop = tryShuffled([
        ...(s.age <= 18
          ? [
              () => rollClubPromotionPopup(s, onMutate),
              () => rollAnswerKeyPopup(s, onMutate),
              () => rollSneezePopup(s, onMutate),
              () => rollDistractionPopup(s, onMutate),
              () => rollPottyFlavorsPopup(s, onMutate),
              () => rollPrankstersPopup(s, onMutate),
              () => rollBleacherBullyPopup(s, onMutate),
              () => rollLockerRoomTalkPopup(s, onMutate),
              () => rollPepRallyPopup(s, onMutate),
              () => rollSubstanceOfferPopup(s, onMutate),
              () => rollDaredevilPopup(s, onMutate),
              () => rollSchoolPeerPressurePopup(s, onMutate),
              () => rollFirstKissPopup(s, onMutate),
              () => rollClubOrTryoutPopup(s, onMutate),
              () => rollClassmateActingUpPopup(s, onMutate),
              () => rollBullyPopup(s, onMutate),
              () => rollClassClownPopup(s, onMutate),
              () => rollSchoolDancePopup(s, onMutate),
            ]
          : []),
        ...(s.age <= 17
          ? [
              () => rollFamilyTripPopup(s, onMutate),
              () => rollFamilyPetOfferPopup(s, onMutate),
            ]
          : []),
        ...(s.age >= 18 ? [() => rollInstructorConductPopup(s, onMutate)] : []),
        () => rollYearlyFameEventPopup(s, onMutate),
        () => rollVehicleMaintenancePopup(s, onMutate),
        () => rollPremaritalRelationsPopup(s, onMutate),
        () => rollTxxxtPopup(s, onMutate),
        () => rollBootyCallPopup(s, onMutate),
        () => rollYearlyPetEventPopup(s, onMutate),
        () => rollYearlyWorkEventPopup(s, onMutate),
        () => rollYearlyFriendEnemyPopup(s, onMutate),
        () => rollYearlyRelationshipEventPopup(s, onMutate),
        () => evaluateRelationshipEvents(s, onMutate)[0] ?? null,
        () => rollIncomingInsultPopup(s, onMutate),
        () => rollRelativeInsultedPopup(s, onMutate),
        () => rollHangoutInvitationPopup(s, onMutate),
        () => rollChildCriticalEventPopup(s, onMutate),
        () => rollYearlyEncounterPopup(s, onMutate),
        () => rollYearlySubstancePopup(s, onMutate),
        () => rollYearlyMiscEventPopup(s, onMutate),
        () => (s.age <= 17 ? rollChildhoodBoostPopup(s, onMutate) : rollBoostEventPopup(s, onMutate)),
      ]);
      if (lifePop) {
        popups.push(lifePop);
      } else if (Math.random() < 0.35) {
        const eligibleScenarios = LIFE_SCENARIOS.filter(
          (item) =>
            (item.minAge == null || s.age >= item.minAge) &&
            (item.maxAge == null || s.age <= item.maxAge),
        );
        if (eligibleScenarios.length > 0) {
          const sc = pick(eligibleScenarios);
          popups.push({
            id: uid('pop'),
            kicker: 'Life Scenario',
            title: 'What will I do?',
            body: sc.q,
            buttons: sc.choices.map((c) => ({
              label: c.label,
              variant: 'primary' as const,
              onClick: () =>
                onMutate((draft) => {
                  Object.entries(c.changes).forEach(([k, v]) => {
                    if (k === 'cash') draft.cash += v ?? 0;
                    else {
                      const key = k as 'happiness' | 'health' | 'smarts' | 'karma' | 'talent' | 'fame';
                      draft[key] = clamp(draft[key] + (v ?? 0));
                    }
                  });
                  addLog(draft, c.msg);
                }),
            })),
          });
        }
      }
    }
  } else if (s.jailYears > 0 && allowOptionalPopup) {
    const prisonPop = tryShuffled([
      () => evaluateRelationshipEvents(s, onMutate)[0] ?? null,
      () => rollYearlySubstancePopup(s, onMutate),
    ]);
    if (prisonPop) popups.push(prisonPop);
  }

  // Warn low happiness or deep debt
  if (s.happiness < 22) {
    addLog(s, 'I am feeling burnt out and miserable. I should take a break or see a therapist.', 'bad');
  }

  // 12. Check death
  let died = false;
  if (s.health <= 0) {
    s.dead = true;
    if (!s.deathCause) {
      s.deathCause = s.illnesses[0]?.name ? `Complications from ${s.illnesses[0].name.toLowerCase()}` : 'Poor health';
    }
    died = true;
  } else if (s.age >= s.maxAge) {
    s.dead = true;
    s.deathCause = 'Natural causes';
    died = true;
  }

  if (died) {
    sound = 'bad';
    addLog(s, `I passed away at age ${s.age} (${s.deathCause}). Final net worth: ${formatMoney(calcNetWorth(s))}.`, 'bad');
  }

  return { popups, confetti, sound, died };
}
