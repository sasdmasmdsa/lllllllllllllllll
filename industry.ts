import { FILMS } from './data';
import { FILM_FULL_CASTS } from './realCasts';
import { pickFilmCharacterRole } from './roles';
import { CharacterState, FilmDef, FilmRoleType, Gender } from './types';
import { clamp, rand } from './utils';

export type IndustryCategory = 'male' | 'female' | 'director';

export interface IndustryPerson {
  id: string;
  name: string;
  gender: Gender;
  category: IndustryCategory;
  age: number;
  tag: string;
  prestige: number; // hidden 50-99 industry stature
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

type RawEntry = [string, number, string, number];

const RAW_MALE: RawEntry[] = [
  ['Leonardo DiCaprio', 51, 'Modern Icon', 99],
  ['Timothée Chalamet', 30, 'Modern Star', 95],
  ['Tom Cruise', 63, 'Action Legend', 98],
  ['Brad Pitt', 62, 'All-Time Star', 97],
  ['Denzel Washington', 71, 'All-Time Legend', 99],
  ['Robert De Niro', 82, 'All-Time Legend', 99],
  ['Al Pacino', 85, 'All-Time Legend', 99],
  ['Marlon Brando', 50, 'All-Time Legend', 99],
  ['Jack Nicholson', 88, 'All-Time Legend', 98],
  ['Morgan Freeman', 88, 'All-Time Legend', 96],
  ['Tom Hanks', 69, 'All-Time Legend', 98],
  ['Daniel Day-Lewis', 68, 'Method Legend', 99],
  ['Robert Downey Jr.', 61, 'Blockbuster Star', 97],
  ['Ryan Gosling', 45, 'Modern Star', 94],
  ['Cillian Murphy', 49, 'Prestige Star', 93],
  ['Christian Bale', 52, 'Method Icon', 96],
  ['Matthew McConaughey', 56, 'Prestige Star', 92],
  ['Joaquin Phoenix', 51, 'Prestige Icon', 95],
  ['Matt Damon', 55, 'Blockbuster Star', 94],
  ['Jake Gyllenhaal', 45, 'Prestige Star', 91],
  ['Hugh Jackman', 57, 'Action & Stage', 93],
  ['Keanu Reeves', 61, 'Action Icon', 94],
  ['Harrison Ford', 83, 'All-Time Legend', 97],
  ['Samuel L. Jackson', 77, 'All-Time Legend', 95],
  ['Clint Eastwood', 95, 'All-Time Legend', 97],
  ['Anthony Hopkins', 88, 'All-Time Legend', 98],
  ['Gary Oldman', 68, 'Prestige Legend', 95],
  ['Michael B. Jordan', 39, 'Modern Star', 92],
  ['Paul Mescal', 30, 'Breakout Star', 89],
  ['Austin Butler', 34, 'Modern Star', 89],
  ['Tom Holland', 30, 'Blockbuster Star', 92],
  ['Robert Pattinson', 40, 'Modern Icon', 93],
  ['Pedro Pascal', 51, 'Modern Star', 93],
  ['Oscar Isaac', 47, 'Prestige Star', 90],
  ['Adam Driver', 42, 'Prestige Star', 91],
  ['Andrew Garfield', 42, 'Prestige Star', 89],
  ['Ryan Reynolds', 49, 'Comedy & Action', 92],
  ['Dwayne Johnson', 54, 'Blockbuster Star', 93],
  ['Chris Hemsworth', 42, 'Blockbuster Star', 90],
  ['Chris Evans', 45, 'Blockbuster Star', 90],
  ['Chris Pratt', 47, 'Blockbuster Star', 89],
  ['Ben Affleck', 53, 'Modern Icon', 90],
  ['George Clooney', 64, 'All-Time Star', 95],
  ['Will Smith', 57, 'Blockbuster Star', 94],
  ['Johnny Depp', 62, 'All-Time Star', 93],
  ['Heath Ledger', 28, 'All-Time Legend', 98],
  ['River Phoenix', 23, 'Cult Legend', 90],
  ['James Dean', 24, 'All-Time Legend', 96],
  ['Paul Newman', 55, 'All-Time Legend', 98],
  ['Cary Grant', 52, 'Classic Legend', 97],
  ['James Stewart', 50, 'Classic Legend', 97],
  ['Humphrey Bogart', 48, 'Classic Legend', 98],
  ['Sidney Poitier', 50, 'Classic Legend', 97],
  ['Gene Hackman', 65, 'All-Time Legend', 95],
  ['Dustin Hoffman', 88, 'All-Time Legend', 96],
  ['Robin Williams', 55, 'All-Time Legend', 97],
  ['Jim Carrey', 64, 'Comedy Icon', 94],
  ['Eddie Murphy', 65, 'Comedy Legend', 93],
  ['Bill Murray', 75, 'Cult Legend', 92],
  ['Willem Dafoe', 70, 'Prestige Icon', 93],
  ['Ralph Fiennes', 63, 'Prestige Legend', 93],
  ['Liam Neeson', 74, 'Action Legend', 90],
  ['Russell Crowe', 62, 'All-Time Star', 92],
  ['Daniel Craig', 58, 'Action Icon', 92],
  ['Javier Bardem', 57, 'Prestige Star', 92],
  ['Benicio del Toro', 59, 'Prestige Star', 90],
  ['Mads Mikkelsen', 60, 'Prestige Star', 90],
  ['Song Kang-ho', 59, 'Global Legend', 94],
  ['Tony Leung', 64, 'Global Legend', 95],
  ['Shah Rukh Khan', 60, 'Global Icon', 96],
  ['Jackie Chan', 72, 'Action Legend', 95],
  ['Arnold Schwarzenegger', 78, 'Action Legend', 94],
  ['Sylvester Stallone', 79, 'Action Legend', 93],
  ['Bruce Willis', 71, 'Action Legend', 92],
  ['Mel Gibson', 70, 'All-Time Star', 90],
  ['Kevin Costner', 71, 'All-Time Star', 89],
  ['Ethan Hawke', 55, 'Prestige Icon', 89],
  ['Edward Norton', 56, 'Prestige Star', 91],
  ['Mark Ruffalo', 58, 'Prestige Star', 89],
  ['Michael Fassbender', 49, 'Prestige Star', 90],
  ['Colin Farrell', 50, 'Prestige Star', 90],
  ['Brendan Fraser', 57, 'Comeback Star', 88],
  ['Mahershala Ali', 52, 'Prestige Icon', 92],
  ['Daniel Kaluuya', 37, 'Prestige Star', 91],
  ['Lakeith Stanfield', 34, 'Prestige Star', 86],
  ['Dev Patel', 36, 'Modern Star', 87],
  ['Barry Keoghan', 33, 'Breakout Star', 87],
  ['Jacob Elordi', 29, 'Breakout Star', 85],
  ['Glen Powell', 37, 'Modern Star', 88],
  ['Jeremy Allen White', 35, 'Modern Star', 87],
  ['Harris Dickinson', 30, 'Breakout Star', 84],
  ['Kieran Culkin', 43, 'Prestige Star', 88],
  ['Jesse Plemons', 38, 'Prestige Star', 89],
  ['Colman Domingo', 56, 'Prestige Star', 90],
  ['Adrien Brody', 53, 'Prestige Icon', 92],
  ['Ian McKellen', 86, 'All-Time Legend', 96],
  ['Patrick Stewart', 85, 'All-Time Legend', 95],
  ['Viggo Mortensen', 67, 'Prestige Icon', 92],
  ['Philip Seymour Hoffman', 46, 'All-Time Legend', 98],
  ['John Travolta', 72, 'All-Time Star', 91],
];

const RAW_FEMALE: RawEntry[] = [
  ['Meryl Streep', 76, 'All-Time Legend', 99],
  ['Emma Stone', 37, 'Modern Icon', 97],
  ['Zendaya', 30, 'Modern Star', 96],
  ['Margot Robbie', 36, 'Blockbuster Star', 96],
  ['Scarlett Johansson', 41, 'Blockbuster Star', 96],
  ['Cate Blanchett', 57, 'All-Time Legend', 98],
  ['Nicole Kidman', 59, 'All-Time Legend', 96],
  ['Viola Davis', 60, 'All-Time Legend', 98],
  ['Natalie Portman', 45, 'Prestige Icon', 95],
  ['Anne Hathaway', 43, 'Modern Icon', 95],
  ['Florence Pugh', 30, 'Modern Star', 93],
  ['Saoirse Ronan', 32, 'Prestige Star', 93],
  ['Jennifer Lawrence', 35, 'Blockbuster Star', 94],
  ['Charlize Theron', 50, 'Action & Drama', 94],
  ['Kate Winslet', 50, 'All-Time Legend', 96],
  ['Julianne Moore', 65, 'Prestige Legend', 95],
  ['Frances McDormand', 69, 'All-Time Legend', 97],
  ['Tilda Swinton', 65, 'Prestige Icon', 94],
  ['Sandra Bullock', 61, 'Blockbuster Star', 93],
  ['Julia Roberts', 58, 'All-Time Star', 96],
  ['Angelina Jolie', 51, 'All-Time Star', 95],
  ['Reese Witherspoon', 50, 'All-Time Star', 92],
  ['Amy Adams', 51, 'Prestige Icon', 93],
  ['Emily Blunt', 43, 'Modern Star', 93],
  ['Jessica Chastain', 49, 'Prestige Star', 92],
  ['Michelle Yeoh', 63, 'Global Legend', 95],
  ['Jodie Foster', 63, 'All-Time Legend', 96],
  ['Sigourney Weaver', 76, 'Sci-Fi Legend', 95],
  ['Helen Mirren', 80, 'All-Time Legend', 96],
  ['Judi Dench', 91, 'All-Time Legend', 96],
  ['Maggie Smith', 89, 'All-Time Legend', 96],
  ['Katharine Hepburn', 60, 'Classic Legend', 99],
  ['Audrey Hepburn', 35, 'Classic Legend', 99],
  ['Marilyn Monroe', 36, 'Classic Legend', 99],
  ['Ingrid Bergman', 40, 'Classic Legend', 98],
  ['Elizabeth Taylor', 42, 'Classic Legend', 98],
  ['Bette Davis', 45, 'Classic Legend', 98],
  ['Grace Kelly', 30, 'Classic Legend', 96],
  ['Sophia Loren', 50, 'Classic Legend', 97],
  ['Glenn Close', 79, 'All-Time Legend', 95],
  ['Susan Sarandon', 79, 'All-Time Legend', 93],
  ['Diane Keaton', 80, 'All-Time Legend', 94],
  ['Salma Hayek', 59, 'Global Star', 92],
  ['Penélope Cruz', 52, 'Global Icon', 93],
  ['Lupita Nyong’o', 43, 'Prestige Star', 93],
  ['Brie Larson', 36, 'Modern Star', 90],
  ['Anya Taylor-Joy', 30, 'Modern Star', 92],
  ['Jenna Ortega', 23, 'Breakout Star', 91],
  ['Sydney Sweeney', 28, 'Modern Star', 89],
  ['Sadie Sink', 24, 'Breakout Star', 87],
  ['Hailee Steinfeld', 29, 'Modern Star', 88],
  ['Ana de Armas', 38, 'Modern Star', 90],
  ['Rebecca Ferguson', 42, 'Blockbuster Star', 89],
  ['Jodie Comer', 33, 'Prestige Star', 89],
  ['Vanessa Kirby', 38, 'Prestige Star', 90],
  ['Carey Mulligan', 41, 'Prestige Star', 90],
  ['Keira Knightley', 41, 'All-Time Star', 90],
  ['Emma Watson', 36, 'Blockbuster Star', 91],
  ['Kristen Stewart', 36, 'Prestige Icon', 90],
  ['Mia Goth', 32, 'Genre Icon', 86],
  ['Lily-Rose Depp', 27, 'Breakout Star', 83],
  ['Mikela Madison', 27, 'Breakout Star', 87],
  ['Jessie Buckley', 36, 'Prestige Star', 89],
  ['Sandra Hüller', 48, 'Prestige Icon', 92],
  ['Greta Lee', 43, 'Modern Star', 87],
  ['Rachel McAdams', 47, 'Modern Star', 89],
  ['Kirsten Dunst', 44, 'Prestige Star', 89],
  ['Rooney Mara', 41, 'Prestige Star', 88],
  ['Alicia Vikander', 37, 'Prestige Star', 87],
  ['Marion Cotillard', 50, 'Global Icon', 92],
  ['Isabelle Huppert', 73, 'Global Legend', 95],
  ['Léa Seydoux', 41, 'Global Star', 88],
  ['Priyanka Chopra', 43, 'Global Star', 89],
  ['Deepika Padukone', 40, 'Global Icon', 91],
  ['Gong Li', 60, 'Global Legend', 94],
  ['Youn Yuh-jung', 79, 'Global Legend', 93],
  ['Halle Berry', 59, 'All-Time Star', 93],
  ['Angela Bassett', 67, 'All-Time Legend', 95],
  ['Whoopi Goldberg', 70, 'All-Time Legend', 93],
  ['Octavia Spencer', 56, 'Prestige Icon', 92],
  ['Regina King', 55, 'Prestige Icon', 93],
  ['Taraji P. Henson', 55, 'Modern Icon', 90],
  ['Kerry Washington', 49, 'Modern Star', 89],
  ['Tessa Thompson', 42, 'Modern Star', 88],
  ['Zoe Saldaña', 48, 'Blockbuster Star', 93],
  ['Gal Gadot', 41, 'Blockbuster Star', 89],
  ['Elizabeth Olsen', 37, 'Blockbuster Star', 90],
  ['Dakota Johnson', 36, 'Modern Star', 86],
  ['Elle Fanning', 28, 'Modern Star', 88],
  ['Dakota Fanning', 32, 'Modern Star', 87],
  ['Chloë Grace Moretz', 29, 'Modern Star', 84],
  ['Millie Bobby Brown', 22, 'Breakout Star', 89],
  ['Daisy Edgar-Jones', 28, 'Breakout Star', 85],
  ['Ayo Edebiri', 30, 'Breakout Star', 88],
  ['Olivia Colman', 52, 'Prestige Legend', 94],
  ['Helena Bonham Carter', 60, 'All-Time Star', 92],
  ['Emma Thompson', 67, 'All-Time Legend', 95],
  ['Kathy Bates', 78, 'All-Time Legend', 94],
  ['Toni Collette', 53, 'Prestige Icon', 91],
  ['Jamie Lee Curtis', 67, 'Genre Legend', 92],
];

const RAW_DIRECTORS: Array<[string, Gender, number, string, number]> = [
  ['Steven Spielberg', 'M', 79, 'All-Time Legend', 99],
  ['Martin Scorsese', 'M', 83, 'All-Time Legend', 99],
  ['Christopher Nolan', 'M', 56, 'Modern Auteur', 99],
  ['Quentin Tarantino', 'M', 63, 'Cult Auteur', 98],
  ['James Cameron', 'M', 72, 'Box Office King', 99],
  ['Denis Villeneuve', 'M', 58, 'Sci-Fi Auteur', 96],
  ['Stanley Kubrick', 'M', 70, 'All-Time Legend', 99],
  ['Alfred Hitchcock', 'M', 80, 'Master of Suspense', 99],
  ['Francis Ford Coppola', 'M', 87, 'All-Time Legend', 98],
  ['David Fincher', 'M', 64, 'Thriller Auteur', 96],
  ['Ridley Scott', 'M', 88, 'Epic Legend', 96],
  ['Greta Gerwig', 'F', 43, 'Modern Auteur', 94],
  ['Paul Thomas Anderson', 'M', 56, 'Prestige Auteur', 97],
  ['Bong Joon Ho', 'M', 57, 'Global Auteur', 97],
  ['Guillermo del Toro', 'M', 61, 'Visionary Auteur', 95],
  ['Jordan Peele', 'M', 47, 'Modern Auteur', 94],
  ['Wes Anderson', 'M', 57, 'Visual Auteur', 93],
  ['Damien Chazelle', 'M', 41, 'Modern Auteur', 92],
  ['Sofia Coppola', 'F', 55, 'Prestige Auteur', 91],
  ['Akira Kurosawa', 'M', 75, 'All-Time Legend', 99],
];

// Normalize exact spelling of Mikey Madison
export const INDUSTRY_MALE_ACTORS: IndustryPerson[] = RAW_MALE.map(([name, age, tag, prestige]) => ({
  id: `m-${slug(name)}`,
  name,
  gender: 'M',
  category: 'male',
  age,
  tag,
  prestige,
}));

export const INDUSTRY_FEMALE_ACTORS: IndustryPerson[] = RAW_FEMALE.map(([name, age, tag, prestige]) => {
  const fixedName = name === 'Mikela Madison' ? 'Mikey Madison' : name;
  return {
    id: `f-${slug(fixedName)}`,
    name: fixedName,
    gender: 'F',
    category: 'female',
    age,
    tag,
    prestige,
  };
});

export const INDUSTRY_DIRECTORS: IndustryPerson[] = RAW_DIRECTORS.map(
  ([name, gender, age, tag, prestige]) => ({
    id: `d-${slug(name)}`,
    name,
    gender,
    category: 'director',
    age,
    tag,
    prestige,
  }),
);

export const INDUSTRY_PEOPLE: IndustryPerson[] = [
  ...INDUSTRY_MALE_ACTORS,
  ...INDUSTRY_FEMALE_ACTORS,
  ...INDUSTRY_DIRECTORS,
];

const BY_ID = new Map(INDUSTRY_PEOPLE.map((p) => [p.id, p]));

export function getIndustryPerson(id: string): IndustryPerson | undefined {
  return BY_ID.get(id);
}

export function isIndustryFriend(s: CharacterState, person: IndustryPerson): boolean {
  return s.people.some(
    (p) =>
      p.role === 'Friend' &&
      p.diedAt === undefined &&
      p.name.toLowerCase() === person.name.toLowerCase(),
  );
}

export function getIndustryRelationship(s: CharacterState, person: IndustryPerson): number {
  const stored = s.industryRels?.[person.id];
  if (typeof stored === 'number') return clamp(stored);
  const friend = s.people.find(
    (p) =>
      p.role === 'Friend' &&
      p.diedAt === undefined &&
      p.name.toLowerCase() === person.name.toLowerCase(),
  );
  if (friend) return clamp(friend.rel);
  // Subtle baseline influenced by your fame & reputation (no hard coding)
  return clamp(Math.round(18 + s.fame * 0.25 + (s.reputation ?? 50) * 0.12 - (person.prestige - 80) * 0.35), 8, 55);
}

/**
 * Returns real films from FILMS that fit pitching with this actor or director.
 * Always prioritizes films where they actually directed or appeared.
 */
export function getPitchableFilms(s: CharacterState, person: IndustryPerson): FilmDef[] {
  const nameLower = person.name.toLowerCase();
  const ageOk = (f: FilmDef) => s.age >= Math.max(6, f.minAge - 6) && s.age <= f.maxAge + 10;

  if (person.category === 'director') {
    const directed = FILMS.filter((f) => f.director.toLowerCase().includes(nameLower));
    const eligible = FILMS.filter(
      (f) => !directed.includes(f) && !s.doneFilms[f.id] && ageOk(f) && f.budgetM >= 15,
    );
    return [...directed, ...eligible.slice(0, Math.max(0, 8 - directed.length))].slice(0, 10);
  }

  const featured = FILMS.filter((f) => {
    if (f.costar.toLowerCase() === nameLower) return true;
    const cast = FILM_FULL_CASTS[f.title];
    return cast?.some((m) => m.name.toLowerCase() === nameLower) ?? false;
  });
  const eligible = FILMS.filter(
    (f) => !featured.includes(f) && !s.doneFilms[f.id] && ageOk(f) && f.budgetM >= 12,
  ).sort((a, b) => b.budgetM - a.budgetM);
  return [...featured, ...eligible.slice(0, Math.max(0, 8 - featured.length))].slice(0, 10);
}

export interface DuoPitchResult {
  approved: boolean;
  role: FilmRoleType;
  characterName: string;
  replacesActor?: string;
  fee: number;
  title: string;
  body: string;
}

export function pitchDuoForFilm(
  s: CharacterState,
  person: IndustryPerson,
  film: FilmDef,
): DuoPitchResult {
  const rel = getIndustryRelationship(s, person);
  const rep = s.reputation ?? 50;
  const isDir = person.category === 'director';
  const role: FilmRoleType =
    s.fame >= film.fameNeeded || rel >= 72 ? 'Lead' : 'Supporting';

  const rawPicked = pickFilmCharacterRole(film.title, role, s.gender);
  const avoidsPartner =
    rawPicked &&
    (isDir ||
      !rawPicked.replacesActor ||
      rawPicked.replacesActor.toLowerCase() !== person.name.toLowerCase());
  const charName = avoidsPartner
    ? rawPicked.characterName
    : s.gender === 'F'
      ? role === 'Lead'
        ? 'Elena'
        : 'Claire'
      : role === 'Lead'
        ? 'Daniel'
        : 'Marcus';
  const replacesActor = avoidsPartner ? rawPicked.replacesActor : undefined;
  const resolvedRole: FilmRoleType = avoidsPartner ? rawPicked.role : role;

  // Hidden approval score (never exposed as raw math)
  const power =
    rel * 0.48 +
    s.fame * 0.25 +
    rep * 0.17 +
    s.talent * 0.15 +
    rand(-10, 10);
  const threshold =
    32 +
    film.fameNeeded * 0.45 +
    (person.prestige - 78) * 0.6 +
    (s.studioBlacklistYears ? 24 : 0);

  const approved = power >= threshold;
  const feeMult = resolvedRole === 'Lead' ? 1.0 : 0.45;
  const baseFee = Math.round(
    clamp(film.budgetM * 18_000 * feeMult * (0.7 + s.fame / 110 + rel / 260), 25_000, 18_000_000),
  );

  if (approved) {
    return {
      approved: true,
      role: resolvedRole,
      characterName: charName,
      replacesActor,
      fee: baseFee,
      title: 'Studio Greenlit Your Pitch!',
      body: isDir
        ? `${person.name} loved your pitch and cast you as ${charName} in "${film.title}"!`
        : `You and ${person.name} blew the executives away! The studio greenlit "${film.title}" with you playing ${charName} alongside ${person.name}!`,
    };
  }

  const passReasons = isDir
    ? [
        `${person.name} appreciates the passion, but wants to see a bit more buzz before collaborating on "${film.title}".`,
        `The studio passed on attaching you to "${film.title}" right now. Build a stronger rapport with ${person.name} and try again.`,
        `${person.name} said the timing isn't right for "${film.title}", though you stayed on their radar.`,
      ]
    : [
        `${person.name}'s team said the studio hesitated to greenlight the duo for "${film.title}" right now.`,
        `You and ${person.name} pitched "${film.title}", but executives wanted bigger box-office heat before signing off.`,
        `${person.name} liked the idea of teaming up, but suggested getting closer before taking another swing at "${film.title}".`,
      ];

  return {
    approved: false,
    role: resolvedRole,
    characterName: charName,
    replacesActor,
    fee: baseFee,
    title: 'Pitch Passed',
    body: passReasons[rand(0, passReasons.length - 1)],
  };
}
