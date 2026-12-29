import { getPersonLikeness } from './likeness';
import { FILM_FULL_CASTS } from './realCasts';
import { CastMember, FilmRoleType, Gender } from './types';

export interface CharacterRoleDef {
  name: string;
  gender: Gender;
  role: FilmRoleType;
  actor?: string;
}

export interface PickedCharacterRole {
  characterName: string;
  role: FilmRoleType;
  replacesActor?: string;
}

/**
 * Curated, gender-accurate named character roles for all 12 franchises.
 * Only characters whose gender matches the player's gender are eligible.
 */
export const FRANCHISE_CHARACTERS: Record<string, CharacterRoleDef[]> = {
  'Harry Potter': [
    { name: 'Harry Potter', gender: 'M', role: 'Lead', actor: 'Daniel Radcliffe' },
    { name: 'Ron Weasley', gender: 'M', role: 'Lead', actor: 'Rupert Grint' },
    { name: 'Draco Malfoy', gender: 'M', role: 'Supporting', actor: 'Tom Felton' },
    { name: 'Hermione Granger', gender: 'F', role: 'Lead', actor: 'Emma Watson' },
    { name: 'Ginny Weasley', gender: 'F', role: 'Supporting' },
  ],
  'The Hunger Games': [
    { name: 'Katniss Everdeen', gender: 'F', role: 'Lead', actor: 'Jennifer Lawrence' },
    { name: 'Effie Trinket', gender: 'F', role: 'Supporting', actor: 'Elizabeth Banks' },
    { name: 'Peeta Mellark', gender: 'M', role: 'Lead', actor: 'Josh Hutcherson' },
    { name: 'Gale Hawthorne', gender: 'M', role: 'Supporting', actor: 'Liam Hemsworth' },
    { name: 'Haymitch Abernathy', gender: 'M', role: 'Supporting', actor: 'Woody Harrelson' },
  ],
  'Rocky': [
    { name: 'Rocky Balboa', gender: 'M', role: 'Lead', actor: 'Sylvester Stallone' },
    { name: 'Apollo Creed', gender: 'M', role: 'Lead', actor: 'Carl Weathers' },
    { name: 'Paulie Pennino', gender: 'M', role: 'Supporting', actor: 'Burt Young' },
    { name: 'Ivan Drago', gender: 'M', role: 'Supporting', actor: 'Dolph Lundgren' },
    { name: 'Adrian Pennino', gender: 'F', role: 'Lead', actor: 'Talia Shire' },
  ],
  'Mission: Impossible': [
    { name: 'Ethan Hunt', gender: 'M', role: 'Lead', actor: 'Tom Cruise' },
    { name: 'Benji Dunn', gender: 'M', role: 'Supporting', actor: 'Simon Pegg' },
    { name: 'Luther Stickell', gender: 'M', role: 'Supporting', actor: 'Ving Rhames' },
    { name: 'August Walker', gender: 'M', role: 'Supporting', actor: 'Henry Cavill' },
    { name: 'Ilsa Faust', gender: 'F', role: 'Supporting', actor: 'Rebecca Ferguson' },
    { name: 'Grace', gender: 'F', role: 'Supporting', actor: 'Hayley Atwell' },
  ],
  'The Chronicles of Narnia': [
    { name: 'Lucy Pevensie', gender: 'F', role: 'Lead', actor: 'Georgie Henley' },
    { name: 'Susan Pevensie', gender: 'F', role: 'Lead', actor: 'Anna Popplewell' },
    { name: 'Peter Pevensie', gender: 'M', role: 'Lead', actor: 'William Moseley' },
    { name: 'Edmund Pevensie', gender: 'M', role: 'Lead', actor: 'Skandar Keynes' },
  ],
  'Twilight': [
    { name: 'Bella Swan', gender: 'F', role: 'Lead', actor: 'Kristen Stewart' },
    { name: 'Alice Cullen', gender: 'F', role: 'Supporting', actor: 'Ashley Greene' },
    { name: 'Jessica Stanley', gender: 'F', role: 'Supporting', actor: 'Anna Kendrick' },
    { name: 'Edward Cullen', gender: 'M', role: 'Lead', actor: 'Robert Pattinson' },
    { name: 'Jacob Black', gender: 'M', role: 'Lead', actor: 'Taylor Lautner' },
    { name: 'Charlie Swan', gender: 'M', role: 'Supporting', actor: 'Billy Burke' },
  ],
  'Spider-Man': [
    { name: 'Peter Parker / Spider-Man', gender: 'M', role: 'Lead', actor: 'Tom Holland' },
    { name: 'Ned Leeds', gender: 'M', role: 'Supporting', actor: 'Jacob Batalon' },
    { name: 'MJ', gender: 'F', role: 'Lead', actor: 'Zendaya' },
  ],
  'Star Wars': [
    { name: 'Rey', gender: 'F', role: 'Lead', actor: 'Daisy Ridley' },
    { name: 'Leia Organa', gender: 'F', role: 'Supporting', actor: 'Carrie Fisher' },
    { name: 'Finn', gender: 'M', role: 'Lead', actor: 'John Boyega' },
    { name: 'Poe Dameron', gender: 'M', role: 'Lead', actor: 'Oscar Isaac' },
    { name: 'Kylo Ren', gender: 'M', role: 'Lead', actor: 'Adam Driver' },
    { name: 'Luke Skywalker', gender: 'M', role: 'Supporting', actor: 'Mark Hamill' },
    { name: 'Han Solo', gender: 'M', role: 'Supporting', actor: 'Harrison Ford' },
  ],
  'Dune': [
    { name: 'Paul Atreides', gender: 'M', role: 'Lead', actor: 'Timothée Chalamet' },
    { name: 'Feyd-Rautha Harkonnen', gender: 'M', role: 'Supporting', actor: 'Austin Butler' },
    { name: 'Chani', gender: 'F', role: 'Lead', actor: 'Zendaya' },
    { name: 'Lady Jessica', gender: 'F', role: 'Supporting', actor: 'Rebecca Ferguson' },
    { name: 'Princess Irulan', gender: 'F', role: 'Supporting', actor: 'Florence Pugh' },
  ],
  'John Wick': [
    { name: 'John Wick', gender: 'M', role: 'Lead', actor: 'Keanu Reeves' },
    { name: 'Caine', gender: 'M', role: 'Supporting', actor: 'Donnie Yen' },
    { name: 'Marquis de Gramont', gender: 'M', role: 'Supporting', actor: 'Bill Skarsgård' },
    { name: 'Sofia Al-Azwar', gender: 'F', role: 'Supporting' },
    { name: 'The Adjudicator', gender: 'F', role: 'Supporting' },
  ],
  'James Bond': [
    { name: 'James Bond', gender: 'M', role: 'Lead', actor: 'Daniel Craig' },
    { name: 'Le Chiffre', gender: 'M', role: 'Supporting', actor: 'Mads Mikkelsen' },
    { name: 'Raoul Silva', gender: 'M', role: 'Supporting', actor: 'Javier Bardem' },
    { name: 'Vesper Lynd', gender: 'F', role: 'Lead', actor: 'Eva Green' },
    { name: 'Moneypenny', gender: 'F', role: 'Supporting', actor: 'Naomie Harris' },
  ],
  'Avengers': [
    { name: 'Tony Stark / Iron Man', gender: 'M', role: 'Lead', actor: 'Robert Downey Jr.' },
    { name: 'Steve Rogers / Captain America', gender: 'M', role: 'Lead', actor: 'Chris Evans' },
    { name: 'Thor', gender: 'M', role: 'Lead', actor: 'Chris Hemsworth' },
    { name: 'Bruce Banner / Hulk', gender: 'M', role: 'Supporting', actor: 'Mark Ruffalo' },
    { name: 'Clint Barton / Hawkeye', gender: 'M', role: 'Supporting', actor: 'Jeremy Renner' },
    { name: 'Natasha Romanoff / Black Widow', gender: 'F', role: 'Lead', actor: 'Scarlett Johansson' },
    { name: 'Wanda Maximoff / Scarlet Witch', gender: 'F', role: 'Supporting' },
  ],
};

/**
 * Curated, gender-accurate named character roles for all 13 TV series.
 */
export const TV_CHARACTERS: Record<string, CharacterRoleDef[]> = {
  'Young Sheldon': [
    { name: 'Sheldon Cooper', gender: 'M', role: 'Lead' },
    { name: 'Georgie Cooper', gender: 'M', role: 'Supporting' },
    { name: 'Missy Cooper', gender: 'F', role: 'Supporting' },
  ],
  'Stranger Things': [
    { name: 'Eleven', gender: 'F', role: 'Lead' },
    { name: 'Max Mayfield', gender: 'F', role: 'Supporting' },
    { name: 'Mike Wheeler', gender: 'M', role: 'Lead' },
    { name: 'Dustin Henderson', gender: 'M', role: 'Supporting' },
    { name: 'Will Byers', gender: 'M', role: 'Supporting' },
  ],
  'Malcolm in the Middle': [
    { name: 'Malcolm', gender: 'M', role: 'Lead' },
    { name: 'Reese', gender: 'M', role: 'Supporting' },
    { name: 'Dewey', gender: 'M', role: 'Supporting' },
    { name: 'Cynthia', gender: 'F', role: 'Supporting' },
  ],
  'Adolescence': [
    { name: 'Jamie Miller', gender: 'M', role: 'Lead' },
    { name: 'Katie Leonard', gender: 'F', role: 'Supporting' },
  ],
  'Wednesday': [
    { name: 'Wednesday Addams', gender: 'F', role: 'Lead' },
    { name: 'Enid Sinclair', gender: 'F', role: 'Supporting' },
    { name: 'Tyler Galpin', gender: 'M', role: 'Supporting' },
    { name: 'Xavier Thorpe', gender: 'M', role: 'Supporting' },
  ],
  'Euphoria': [
    { name: 'Rue Bennett', gender: 'F', role: 'Lead' },
    { name: 'Cassie Howard', gender: 'F', role: 'Supporting' },
    { name: 'Jules Vaughn', gender: 'F', role: 'Supporting' },
    { name: 'Nate Jacobs', gender: 'M', role: 'Lead' },
    { name: 'Fezco', gender: 'M', role: 'Supporting' },
  ],
  'Peaky Blinders': [
    { name: 'Thomas Shelby', gender: 'M', role: 'Lead' },
    { name: 'Arthur Shelby', gender: 'M', role: 'Supporting' },
    { name: 'Ada Thorne', gender: 'F', role: 'Supporting' },
    { name: 'Grace Burgess', gender: 'F', role: 'Supporting' },
  ],
  'The Bear': [
    { name: 'Carmy Berzatto', gender: 'M', role: 'Lead' },
    { name: 'Richie Jerimovich', gender: 'M', role: 'Supporting' },
    { name: 'Sydney Adamu', gender: 'F', role: 'Lead' },
    { name: 'Natalie Berzatto', gender: 'F', role: 'Supporting' },
  ],
  'Doctor Who': [
    { name: 'The Doctor', gender: 'M', role: 'Lead' },
    { name: 'The Doctor', gender: 'F', role: 'Lead' },
    { name: 'The Companion', gender: 'F', role: 'Supporting' },
    { name: 'The Companion', gender: 'M', role: 'Supporting' },
  ],
  'Severance': [
    { name: 'Mark Scout', gender: 'M', role: 'Lead' },
    { name: 'Dylan George', gender: 'M', role: 'Supporting' },
    { name: 'Helly R.', gender: 'F', role: 'Lead' },
    { name: 'Harmony Cobel', gender: 'F', role: 'Supporting' },
  ],
  'Succession': [
    { name: 'Kendall Roy', gender: 'M', role: 'Lead' },
    { name: 'Roman Roy', gender: 'M', role: 'Lead' },
    { name: 'Shiv Roy', gender: 'F', role: 'Lead' },
    { name: 'Gerri Kellman', gender: 'F', role: 'Supporting' },
  ],
  'The Last of Us': [
    { name: 'Joel Miller', gender: 'M', role: 'Lead' },
    { name: 'Tommy Miller', gender: 'M', role: 'Supporting' },
    { name: 'Tess', gender: 'F', role: 'Supporting' },
    { name: 'Marlene', gender: 'F', role: 'Supporting' },
  ],
  'Breaking Bad': [
    { name: 'Walter White', gender: 'M', role: 'Lead' },
    { name: 'Hank Schrader', gender: 'M', role: 'Supporting' },
    { name: 'Skyler White', gender: 'F', role: 'Lead' },
    { name: 'Marie Schrader', gender: 'F', role: 'Supporting' },
  ],
};

/**
 * Curated, gender-accurate named character roles for iconic movies in RAW_FILMS.
 * Any unlisted film falls back cleanly to gender-filtered FILM_FULL_CASTS entries.
 */
export const FILM_CHARACTERS: Record<string, CharacterRoleDef[]> = {
  'E.T.': [
    { name: 'Elliott', gender: 'M', role: 'Lead', actor: 'Henry Thomas' },
    { name: 'Michael', gender: 'M', role: 'Supporting', actor: 'Robert MacNaughton' },
    { name: 'Gertie', gender: 'F', role: 'Supporting', actor: 'Drew Barrymore' },
  ],
  'Home Alone': [
    { name: 'Kevin McCallister', gender: 'M', role: 'Lead', actor: 'Macaulay Culkin' },
    { name: 'Buzz McCallister', gender: 'M', role: 'Supporting', actor: 'Devin Ratray' },
    { name: 'Linnie McCallister', gender: 'F', role: 'Bit' },
  ],
  'The Florida Project': [
    { name: 'Moonee', gender: 'F', role: 'Lead', actor: 'Brooklynn Prince' },
    { name: 'Jancey', gender: 'F', role: 'Supporting' },
    { name: 'Scooty', gender: 'M', role: 'Supporting' },
  ],
  'Aftersun': [
    { name: 'Sophie', gender: 'F', role: 'Lead', actor: 'Frankie Corio' },
    { name: 'Calum', gender: 'M', role: 'Lead', actor: 'Paul Mescal' },
  ],
  'Paddington 2': [
    { name: 'Jonathan Brown', gender: 'M', role: 'Supporting' },
    { name: 'Judy Brown', gender: 'F', role: 'Supporting' },
  ],
  'The Sixth Sense': [
    { name: 'Cole Sear', gender: 'M', role: 'Lead', actor: 'Haley Joel Osment' },
    { name: 'Kyra Collins', gender: 'F', role: 'Bit', actor: 'Mischa Barton' },
  ],
  'Jurassic Park': [
    { name: 'Tim Murphy', gender: 'M', role: 'Supporting', actor: 'Joseph Mazzello' },
    { name: 'Lex Murphy', gender: 'F', role: 'Supporting', actor: 'Ariana Richards' },
  ],
  'Hamnet': [
    { name: 'Hamnet Shakespeare', gender: 'M', role: 'Lead' },
    { name: 'Judith Shakespeare', gender: 'F', role: 'Supporting' },
  ],
  'Whiplash': [
    { name: 'Andrew Neiman', gender: 'M', role: 'Lead', actor: 'Miles Teller' },
    { name: 'Terence Fletcher', gender: 'M', role: 'Supporting', actor: 'J.K. Simmons' },
    { name: 'Ryan Connolly', gender: 'M', role: 'Supporting', actor: 'Austin Stowell' },
    { name: 'Carl Tanner', gender: 'M', role: 'Bit', actor: 'Nate Lang' },
    { name: 'Nicole', gender: 'F', role: 'Supporting', actor: 'Melissa Benoist' },
  ],
  'Moonlight': [
    { name: 'Chiron', gender: 'M', role: 'Lead', actor: 'Trevante Rhodes' },
    { name: 'Kevin', gender: 'M', role: 'Supporting', actor: 'André Holland' },
    { name: 'Juan', gender: 'M', role: 'Supporting', actor: 'Mahershala Ali' },
    { name: 'Teresa', gender: 'F', role: 'Supporting', actor: 'Janelle Monáe' },
    { name: 'Paula', gender: 'F', role: 'Supporting', actor: 'Naomie Harris' },
  ],
  'La La Land': [
    { name: 'Sebastian Wilder', gender: 'M', role: 'Lead', actor: 'Ryan Gosling' },
    { name: 'Keith', gender: 'M', role: 'Supporting', actor: 'John Legend' },
    { name: 'Mia Dolan', gender: 'F', role: 'Lead', actor: 'Emma Stone' },
    { name: 'Laura Wilder', gender: 'F', role: 'Supporting', actor: 'Rosemarie DeWitt' },
  ],
  'Parasite': [
    { name: 'Ki-woo Kim', gender: 'M', role: 'Lead', actor: 'Choi Woo-shik' },
    { name: 'Ki-taek Kim', gender: 'M', role: 'Supporting', actor: 'Song Kang-ho' },
    { name: 'Ki-jung Kim', gender: 'F', role: 'Lead', actor: 'Park So-dam' },
    { name: 'Yeon-kyo Park', gender: 'F', role: 'Supporting', actor: 'Cho Yeo-jeong' },
  ],
  'Sinners': [
    { name: 'Smoke / Stack', gender: 'M', role: 'Lead', actor: 'Michael B. Jordan' },
    { name: 'Sammie', gender: 'M', role: 'Supporting', actor: 'Miles Caton' },
    { name: 'Mary', gender: 'F', role: 'Supporting', actor: 'Hailee Steinfeld' },
    { name: 'Annie', gender: 'F', role: 'Supporting', actor: 'Wunmi Mosaku' },
  ],
  'Interstellar': [
    { name: 'Joseph Cooper', gender: 'M', role: 'Lead', actor: 'Matthew McConaughey' },
    { name: 'Dr. Mann', gender: 'M', role: 'Supporting', actor: 'Matt Damon' },
    { name: 'Tom Cooper', gender: 'M', role: 'Bit', actor: 'Timothée Chalamet' },
    { name: 'Amelia Brand', gender: 'F', role: 'Lead', actor: 'Anne Hathaway' },
    { name: 'Murph Cooper', gender: 'F', role: 'Lead', actor: 'Jessica Chastain' },
  ],
  'Gladiator': [
    { name: 'Maximus Decimus Meridius', gender: 'M', role: 'Lead', actor: 'Russell Crowe' },
    { name: 'Commodus', gender: 'M', role: 'Supporting', actor: 'Joaquin Phoenix' },
    { name: 'Lucilla', gender: 'F', role: 'Supporting', actor: 'Connie Nielsen' },
  ],
  'The Godfather': [
    { name: 'Michael Corleone', gender: 'M', role: 'Lead', actor: 'Al Pacino' },
    { name: 'Sonny Corleone', gender: 'M', role: 'Supporting', actor: 'James Caan' },
    { name: 'Fredo Corleone', gender: 'M', role: 'Bit', actor: 'John Cazale' },
    { name: 'Kay Adams', gender: 'F', role: 'Supporting', actor: 'Diane Keaton' },
    { name: 'Connie Corleone', gender: 'F', role: 'Supporting', actor: 'Talia Shire' },
  ],
  'The Dark Knight (the Joker)': [
    { name: 'The Joker', gender: 'M', role: 'Lead', actor: 'Heath Ledger' },
    { name: 'Harvey Dent / Two-Face', gender: 'M', role: 'Supporting', actor: 'Aaron Eckhart' },
    { name: 'Rachel Dawes', gender: 'F', role: 'Supporting', actor: 'Maggie Gyllenhaal' },
  ],
  'Matilda': [
    { name: 'Matilda Wormwood', gender: 'F', role: 'Lead', actor: 'Mara Wilson' },
    { name: 'Lavender', gender: 'F', role: 'Supporting', actor: 'Kiami Davael' },
    { name: 'Bruce Bogtrotter', gender: 'M', role: 'Bit' },
  ],
  'Mrs. Doubtfire': [
    { name: 'Chris Hillard', gender: 'M', role: 'Supporting', actor: 'Matthew Lawrence' },
    { name: 'Lydia Hillard', gender: 'F', role: 'Supporting', actor: 'Lisa Jakub' },
    { name: 'Natalie Hillard', gender: 'F', role: 'Supporting', actor: 'Mara Wilson' },
  ],
  'The Parent Trap': [
    { name: 'Hallie Parker / Annie James', gender: 'F', role: 'Lead', actor: 'Lindsay Lohan' },
    { name: 'Sam', gender: 'M', role: 'Bit' },
  ],
  'School of Rock': [
    { name: 'Zack Mooneyham', gender: 'M', role: 'Supporting', actor: 'Joey Gaydos Jr.' },
    { name: 'Freddy Jones', gender: 'M', role: 'Supporting', actor: 'Kevin Clark' },
    { name: 'Summer Hathaway', gender: 'F', role: 'Supporting', actor: 'Miranda Cosgrove' },
    { name: 'Katie', gender: 'F', role: 'Supporting', actor: 'Rebecca Brown' },
  ],
  'Billy Elliot': [
    { name: 'Billy Elliot', gender: 'M', role: 'Lead', actor: 'Jamie Bell' },
    { name: 'Michael Caffrey', gender: 'M', role: 'Supporting', actor: 'Stuart Wells' },
    { name: 'Debbie Wilkinson', gender: 'F', role: 'Supporting', actor: 'Nicola Blackwell' },
  ],
  'The Goonies': [
    { name: 'Mikey Walsh', gender: 'M', role: 'Lead', actor: 'Sean Astin' },
    { name: 'Data', gender: 'M', role: 'Supporting', actor: 'Ke Huy Quan' },
    { name: 'Chunk', gender: 'M', role: 'Supporting', actor: 'Jeff Cohen' },
    { name: 'Andy Carmichael', gender: 'F', role: 'Supporting', actor: 'Kerri Green' },
    { name: 'Stef Steinbrenner', gender: 'F', role: 'Supporting', actor: 'Martha Plimpton' },
  ],
  'Stand By Me': [
    { name: 'Gordie Lachance', gender: 'M', role: 'Lead', actor: 'Wil Wheaton' },
    { name: 'Chris Chambers', gender: 'M', role: 'Lead', actor: 'River Phoenix' },
    { name: 'Teddy Duchamp', gender: 'M', role: 'Supporting', actor: 'Corey Feldman' },
  ],
  'Room': [
    { name: 'Jack Newsome', gender: 'M', role: 'Lead', actor: 'Jacob Tremblay' },
  ],
  'Jojo Rabbit': [
    { name: 'Jojo Betzler', gender: 'M', role: 'Lead', actor: 'Roman Griffin Davis' },
    { name: 'Yorki', gender: 'M', role: 'Supporting', actor: 'Archie Yates' },
    { name: 'Elsa Korr', gender: 'F', role: 'Supporting', actor: 'Thomasin McKenzie' },
  ],
  'Little Miss Sunshine': [
    { name: 'Olive Hoover', gender: 'F', role: 'Lead', actor: 'Abigail Breslin' },
    { name: 'Dwayne Hoover', gender: 'M', role: 'Supporting', actor: 'Paul Dano' },
  ],
  "Pan's Labyrinth": [
    { name: 'Ofelia', gender: 'F', role: 'Lead', actor: 'Ivana Baquero' },
  ],
  'Hugo': [
    { name: 'Hugo Cabret', gender: 'M', role: 'Lead', actor: 'Asa Butterfield' },
    { name: 'Isabelle', gender: 'F', role: 'Lead', actor: 'Chloë Grace Moretz' },
  ],
  'Charlie and the Chocolate Factory': [
    { name: 'Charlie Bucket', gender: 'M', role: 'Lead', actor: 'Freddie Highmore' },
    { name: 'Augustus Gloop', gender: 'M', role: 'Supporting' },
    { name: 'Veruca Salt', gender: 'F', role: 'Supporting', actor: 'Julia Winter' },
    { name: 'Violet Beauregarde', gender: 'F', role: 'Supporting', actor: 'AnnaSophia Robb' },
  ],
  'Wonka': [
    { name: 'Willy Wonka', gender: 'M', role: 'Lead', actor: 'Timothée Chalamet' },
    { name: 'Noodle', gender: 'F', role: 'Supporting', actor: 'Calah Lane' },
  ],
  'The Shining': [
    { name: 'Danny Torrance', gender: 'M', role: 'Supporting', actor: 'Danny Lloyd' },
  ],
  'It': [
    { name: 'Bill Denbrough', gender: 'M', role: 'Lead', actor: 'Jaeden Martell' },
    { name: 'Richie Tozier', gender: 'M', role: 'Supporting', actor: 'Finn Wolfhard' },
    { name: 'Eddie Kaspbrak', gender: 'M', role: 'Supporting', actor: 'Jack Dylan Grazer' },
    { name: 'Beverly Marsh', gender: 'F', role: 'Lead', actor: 'Sophia Lillis' },
  ],
  'Super 8': [
    { name: 'Joe Lamb', gender: 'M', role: 'Lead', actor: 'Joel Courtney' },
    { name: 'Charles Kaznyk', gender: 'M', role: 'Supporting', actor: 'Riley Griffiths' },
    { name: 'Alice Dainard', gender: 'F', role: 'Lead', actor: 'Elle Fanning' },
  ],
  'Coraline (voice)': [
    { name: 'Coraline Jones', gender: 'F', role: 'Lead', actor: 'Dakota Fanning' },
    { name: 'Wybie Lovat', gender: 'M', role: 'Supporting' },
  ],
  'Up (voice)': [
    { name: 'Russell', gender: 'M', role: 'Lead', actor: 'Jordan Nagai' },
    { name: 'Young Ellie', gender: 'F', role: 'Bit' },
  ],
  'Coco (voice)': [
    { name: 'Miguel Rivera', gender: 'M', role: 'Lead', actor: 'Anthony Gonzalez' },
    { name: 'Elena Rivera', gender: 'F', role: 'Supporting' },
  ],
  'True Grit': [
    { name: 'Mattie Ross', gender: 'F', role: 'Lead', actor: 'Hailee Steinfeld' },
  ],
  'Lady Bird': [
    { name: 'Christine "Lady Bird" McPherson', gender: 'F', role: 'Lead', actor: 'Saoirse Ronan' },
    { name: 'Julie Steffans', gender: 'F', role: 'Supporting', actor: 'Beanie Feldstein' },
    { name: 'Kyle Scheible', gender: 'M', role: 'Supporting', actor: 'Timothée Chalamet' },
    { name: 'Danny O\'Neill', gender: 'M', role: 'Supporting', actor: 'Lucas Hedges' },
  ],
  'Boyhood': [
    { name: 'Mason Evans Jr.', gender: 'M', role: 'Lead', actor: 'Ellar Coltrane' },
    { name: 'Samantha Evans', gender: 'F', role: 'Supporting', actor: 'Lorelei Linklater' },
  ],
  'The Perks of Being a Wallflower': [
    { name: 'Charlie Kelmeckis', gender: 'M', role: 'Lead', actor: 'Logan Lerman' },
    { name: 'Patrick', gender: 'M', role: 'Supporting', actor: 'Ezra Miller' },
    { name: 'Sam', gender: 'F', role: 'Lead', actor: 'Emma Watson' },
    { name: 'Mary Elizabeth', gender: 'F', role: 'Supporting', actor: 'Mae Whitman' },
  ],
  'Dead Poets Society': [
    { name: 'Neil Perry', gender: 'M', role: 'Lead', actor: 'Robert Sean Leonard' },
    { name: 'Todd Anderson', gender: 'M', role: 'Lead', actor: 'Ethan Hawke' },
    { name: 'Knox Overstreet', gender: 'M', role: 'Supporting', actor: 'Josh Charles' },
    { name: 'Chris Noel', gender: 'F', role: 'Bit' },
  ],
  'Superbad': [
    { name: 'Seth', gender: 'M', role: 'Lead', actor: 'Jonah Hill' },
    { name: 'Evan', gender: 'M', role: 'Lead', actor: 'Michael Cera' },
    { name: 'Fogell / McLovin', gender: 'M', role: 'Supporting', actor: 'Christopher Mintz-Plasse' },
    { name: 'Jules', gender: 'F', role: 'Supporting', actor: 'Emma Stone' },
    { name: 'Becca', gender: 'F', role: 'Supporting', actor: 'Martha MacIsaac' },
  ],
  'Mean Girls': [
    { name: 'Cady Heron', gender: 'F', role: 'Lead', actor: 'Lindsay Lohan' },
    { name: 'Regina George', gender: 'F', role: 'Lead', actor: 'Rachel McAdams' },
    { name: 'Gretchen Wieners', gender: 'F', role: 'Supporting', actor: 'Lacey Chabert' },
    { name: 'Karen Smith', gender: 'F', role: 'Supporting', actor: 'Amanda Seyfried' },
    { name: 'Aaron Samuels', gender: 'M', role: 'Supporting', actor: 'Jonathan Bennett' },
    { name: 'Damian Leigh', gender: 'M', role: 'Supporting', actor: 'Daniel Franzese' },
  ],
  'The Breakfast Club': [
    { name: 'Claire Standish', gender: 'F', role: 'Lead', actor: 'Molly Ringwald' },
    { name: 'Allison Reynolds', gender: 'F', role: 'Lead', actor: 'Ally Sheedy' },
    { name: 'John Bender', gender: 'M', role: 'Lead', actor: 'Judd Nelson' },
    { name: 'Andrew Clark', gender: 'M', role: 'Lead', actor: 'Emilio Estevez' },
    { name: 'Brian Johnson', gender: 'M', role: 'Lead', actor: 'Anthony Michael Hall' },
  ],
  'Back to the Future': [
    { name: 'Marty McFly', gender: 'M', role: 'Lead', actor: 'Michael J. Fox' },
    { name: 'Biff Tannen', gender: 'M', role: 'Supporting', actor: 'Thomas F. Wilson' },
    { name: 'Lorraine Baines', gender: 'F', role: 'Supporting', actor: 'Lea Thompson' },
    { name: 'Jennifer Parker', gender: 'F', role: 'Bit', actor: 'Claudia Wells' },
  ],
  'Romeo + Juliet': [
    { name: 'Romeo Montague', gender: 'M', role: 'Lead', actor: 'Leonardo DiCaprio' },
    { name: 'Mercutio', gender: 'M', role: 'Supporting', actor: 'Harold Perrineau' },
    { name: 'Juliet Capulet', gender: 'F', role: 'Lead', actor: 'Claire Danes' },
  ],
  'Eighth Grade': [
    { name: 'Kayla Day', gender: 'F', role: 'Lead', actor: 'Elsie Fisher' },
    { name: 'Kennedy', gender: 'F', role: 'Bit' },
    { name: 'Gabe', gender: 'M', role: 'Supporting' },
  ],
  'Call Me by Your Name': [
    { name: 'Elio Perlman', gender: 'M', role: 'Lead', actor: 'Timothée Chalamet' },
    { name: 'Oliver', gender: 'M', role: 'Lead', actor: 'Armie Hammer' },
    { name: 'Marzia', gender: 'F', role: 'Supporting', actor: 'Esther Garrel' },
  ],
  'Good Will Hunting': [
    { name: 'Will Hunting', gender: 'M', role: 'Lead', actor: 'Matt Damon' },
    { name: 'Chuckie Sullivan', gender: 'M', role: 'Supporting', actor: 'Ben Affleck' },
    { name: 'Skylar', gender: 'F', role: 'Supporting', actor: 'Minnie Driver' },
  ],
  'The Social Network': [
    { name: 'Mark Zuckerberg', gender: 'M', role: 'Lead', actor: 'Jesse Eisenberg' },
    { name: 'Eduardo Saverin', gender: 'M', role: 'Lead', actor: 'Andrew Garfield' },
    { name: 'Sean Parker', gender: 'M', role: 'Supporting', actor: 'Justin Timberlake' },
    { name: 'Erica Albright', gender: 'F', role: 'Bit', actor: 'Rooney Mara' },
    { name: 'Christy Lee', gender: 'F', role: 'Supporting', actor: 'Brenda Song' },
  ],
  'Baby Driver': [
    { name: 'Baby', gender: 'M', role: 'Lead', actor: 'Ansel Elgort' },
    { name: 'Bats', gender: 'M', role: 'Supporting', actor: 'Jamie Foxx' },
    { name: 'Debora', gender: 'F', role: 'Supporting', actor: 'Lily James' },
    { name: 'Darling', gender: 'F', role: 'Supporting', actor: 'Eiza González' },
  ],
  'Dunkirk': [
    { name: 'Tommy', gender: 'M', role: 'Lead', actor: 'Fionn Whitehead' },
    { name: 'Alex', gender: 'M', role: 'Supporting', actor: 'Harry Styles' },
    { name: 'Gibson', gender: 'M', role: 'Supporting' },
  ],
  '1917': [
    { name: 'Will Schofield', gender: 'M', role: 'Lead', actor: 'George MacKay' },
    { name: 'Tom Blake', gender: 'M', role: 'Lead', actor: 'Dean-Charles Chapman' },
  ],
  'Elvis': [
    { name: 'Elvis Presley', gender: 'M', role: 'Lead', actor: 'Austin Butler' },
    { name: 'Priscilla Presley', gender: 'F', role: 'Supporting', actor: 'Olivia DeJonge' },
  ],
  'Challengers': [
    { name: 'Tashi Duncan', gender: 'F', role: 'Lead', actor: 'Zendaya' },
    { name: 'Art Donaldson', gender: 'M', role: 'Lead', actor: 'Mike Faist' },
    { name: 'Patrick Zweig', gender: 'M', role: 'Lead', actor: 'Josh O\'Connor' },
  ],
  'Anora': [
    { name: 'Anora "Ani" Mikheeva', gender: 'F', role: 'Lead', actor: 'Mikey Madison' },
    { name: 'Ivan Zakharov', gender: 'M', role: 'Supporting', actor: 'Mark Eydelshteyn' },
    { name: 'Igor', gender: 'M', role: 'Supporting', actor: 'Yura Borisov' },
  ],
  'Drive': [
    { name: 'The Driver', gender: 'M', role: 'Lead', actor: 'Ryan Gosling' },
    { name: 'Standard Gabriel', gender: 'M', role: 'Supporting', actor: 'Oscar Isaac' },
    { name: 'Irene', gender: 'F', role: 'Lead', actor: 'Carey Mulligan' },
    { name: 'Blanche', gender: 'F', role: 'Bit', actor: 'Christina Hendricks' },
  ],
  'Fight Club': [
    { name: 'The Narrator', gender: 'M', role: 'Lead', actor: 'Edward Norton' },
    { name: 'Tyler Durden', gender: 'M', role: 'Lead', actor: 'Brad Pitt' },
    { name: 'Marla Singer', gender: 'F', role: 'Supporting', actor: 'Helena Bonham Carter' },
  ],
  'Pulp Fiction': [
    { name: 'Vincent Vega', gender: 'M', role: 'Lead', actor: 'John Travolta' },
    { name: 'Jules Winnfield', gender: 'M', role: 'Lead', actor: 'Samuel L. Jackson' },
    { name: 'Butch Coolidge', gender: 'M', role: 'Supporting', actor: 'Bruce Willis' },
    { name: 'Mia Wallace', gender: 'F', role: 'Lead', actor: 'Uma Thurman' },
    { name: 'Honey Bunny', gender: 'F', role: 'Bit', actor: 'Amanda Plummer' },
  ],
  'Goodfellas': [
    { name: 'Henry Hill', gender: 'M', role: 'Lead', actor: 'Ray Liotta' },
    { name: 'Tommy DeVito', gender: 'M', role: 'Supporting', actor: 'Joe Pesci' },
    { name: 'Jimmy Conway', gender: 'M', role: 'Supporting', actor: 'Robert De Niro' },
    { name: 'Karen Hill', gender: 'F', role: 'Supporting', actor: 'Lorraine Bracco' },
  ],
  'Heat': [
    { name: 'Neil McCauley', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Vincent Hanna', gender: 'M', role: 'Lead', actor: 'Al Pacino' },
    { name: 'Chris Shiherlis', gender: 'M', role: 'Supporting', actor: 'Val Kilmer' },
    { name: 'Eady', gender: 'F', role: 'Supporting', actor: 'Amy Brenneman' },
    { name: 'Charlene Shiherlis', gender: 'F', role: 'Supporting', actor: 'Ashley Judd' },
  ],
  'The Departed': [
    { name: 'Billy Costigan', gender: 'M', role: 'Lead', actor: 'Leonardo DiCaprio' },
    { name: 'Colin Sullivan', gender: 'M', role: 'Lead', actor: 'Matt Damon' },
    { name: 'Staff Sgt. Dignam', gender: 'M', role: 'Supporting', actor: 'Mark Wahlberg' },
    { name: 'Dr. Madolyn Madden', gender: 'F', role: 'Supporting', actor: 'Vera Farmiga' },
  ],
  'Taxi Driver': [
    { name: 'Travis Bickle', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Betsy', gender: 'F', role: 'Supporting', actor: 'Cybill Shepherd' },
    { name: 'Iris', gender: 'F', role: 'Supporting', actor: 'Jodie Foster' },
  ],
  'The Matrix': [
    { name: 'Neo', gender: 'M', role: 'Lead', actor: 'Keanu Reeves' },
    { name: 'Morpheus', gender: 'M', role: 'Supporting', actor: 'Laurence Fishburne' },
    { name: 'Agent Smith', gender: 'M', role: 'Supporting', actor: 'Hugo Weaving' },
    { name: 'Trinity', gender: 'F', role: 'Lead', actor: 'Carrie-Anne Moss' },
    { name: 'Switch', gender: 'F', role: 'Bit' },
  ],
  'Die Hard': [
    { name: 'John McClane', gender: 'M', role: 'Lead', actor: 'Bruce Willis' },
    { name: 'Hans Gruber', gender: 'M', role: 'Supporting', actor: 'Alan Rickman' },
    { name: 'Holly Gennaro', gender: 'F', role: 'Supporting', actor: 'Bonnie Bedelia' },
  ],
  'Top Gun: Maverick': [
    { name: 'Pete "Maverick" Mitchell', gender: 'M', role: 'Lead', actor: 'Tom Cruise' },
    { name: 'Bradley "Rooster" Bradshaw', gender: 'M', role: 'Supporting', actor: 'Miles Teller' },
    { name: 'Jake "Hangman" Seresin', gender: 'M', role: 'Supporting', actor: 'Glen Powell' },
    { name: 'Penny Benjamin', gender: 'F', role: 'Supporting', actor: 'Jennifer Connelly' },
    { name: 'Natasha "Phoenix" Trace', gender: 'F', role: 'Supporting', actor: 'Monica Barbaro' },
  ],
  'Mad Max: Fury Road': [
    { name: 'Max Rockatansky', gender: 'M', role: 'Lead', actor: 'Tom Hardy' },
    { name: 'Nux', gender: 'M', role: 'Supporting', actor: 'Nicholas Hoult' },
    { name: 'Imperator Furiosa', gender: 'F', role: 'Lead', actor: 'Charlize Theron' },
    { name: 'Splendid Angharad', gender: 'F', role: 'Supporting', actor: 'Rosie Huntington-Whiteley' },
  ],
  'The Revenant': [
    { name: 'Hugh Glass', gender: 'M', role: 'Lead', actor: 'Leonardo DiCaprio' },
    { name: 'John Fitzgerald', gender: 'M', role: 'Supporting', actor: 'Tom Hardy' },
    { name: 'Powaqa', gender: 'F', role: 'Bit' },
  ],
  'Oppenheimer': [
    { name: 'J. Robert Oppenheimer', gender: 'M', role: 'Lead', actor: 'Cillian Murphy' },
    { name: 'Lewis Strauss', gender: 'M', role: 'Supporting', actor: 'Robert Downey Jr.' },
    { name: 'Leslie Groves', gender: 'M', role: 'Supporting', actor: 'Matt Damon' },
    { name: 'Kitty Oppenheimer', gender: 'F', role: 'Supporting', actor: 'Emily Blunt' },
    { name: 'Jean Tatlock', gender: 'F', role: 'Supporting', actor: 'Florence Pugh' },
  ],
  'Killers of the Flower Moon': [
    { name: 'Ernest Burkhart', gender: 'M', role: 'Lead', actor: 'Leonardo DiCaprio' },
    { name: 'William Hale', gender: 'M', role: 'Supporting', actor: 'Robert De Niro' },
    { name: 'Mollie Burkhart', gender: 'F', role: 'Lead', actor: 'Lily Gladstone' },
  ],
  'Barbie': [
    { name: 'Barbie', gender: 'F', role: 'Lead', actor: 'Margot Robbie' },
    { name: 'Gloria', gender: 'F', role: 'Supporting', actor: 'America Ferrera' },
    { name: 'Weird Barbie', gender: 'F', role: 'Supporting', actor: 'Kate McKinnon' },
    { name: 'President Barbie', gender: 'F', role: 'Supporting', actor: 'Issa Rae' },
    { name: 'Ken', gender: 'M', role: 'Lead', actor: 'Ryan Gosling' },
    { name: 'Rival Ken', gender: 'M', role: 'Supporting', actor: 'Simu Liu' },
    { name: 'Mattel CEO', gender: 'M', role: 'Supporting', actor: 'Will Ferrell' },
  ],
  'Titanic': [
    { name: 'Jack Dawson', gender: 'M', role: 'Lead', actor: 'Leonardo DiCaprio' },
    { name: 'Cal Hockley', gender: 'M', role: 'Supporting', actor: 'Billy Zane' },
    { name: 'Rose DeWitt Bukater', gender: 'F', role: 'Lead', actor: 'Kate Winslet' },
    { name: 'Molly Brown', gender: 'F', role: 'Supporting', actor: 'Kathy Bates' },
  ],
  'Avatar': [
    { name: 'Jake Sully', gender: 'M', role: 'Lead', actor: 'Sam Worthington' },
    { name: 'Colonel Quaritch', gender: 'M', role: 'Supporting', actor: 'Stephen Lang' },
    { name: 'Neytiri', gender: 'F', role: 'Lead', actor: 'Zoe Saldaña' },
    { name: 'Dr. Grace Augustine', gender: 'F', role: 'Supporting', actor: 'Sigourney Weaver' },
  ],
  'Blade Runner 2049': [
    { name: 'Officer K', gender: 'M', role: 'Lead', actor: 'Ryan Gosling' },
    { name: 'Niander Wallace', gender: 'M', role: 'Supporting', actor: 'Jared Leto' },
    { name: 'Joi', gender: 'F', role: 'Supporting', actor: 'Ana de Armas' },
    { name: 'Luv', gender: 'F', role: 'Supporting', actor: 'Sylvia Hoeks' },
    { name: 'Lt. Joshi', gender: 'F', role: 'Supporting', actor: 'Robin Wright' },
  ],
  'The Batman': [
    { name: 'Bruce Wayne / Batman', gender: 'M', role: 'Lead', actor: 'Robert Pattinson' },
    { name: 'The Riddler', gender: 'M', role: 'Supporting', actor: 'Paul Dano' },
    { name: 'The Penguin', gender: 'M', role: 'Supporting', actor: 'Colin Farrell' },
    { name: 'Selina Kyle / Catwoman', gender: 'F', role: 'Lead', actor: 'Zoë Kravitz' },
  ],
  'Superman': [
    { name: 'Clark Kent / Superman', gender: 'M', role: 'Lead', actor: 'David Corenswet' },
    { name: 'Lex Luthor', gender: 'M', role: 'Supporting', actor: 'Nicholas Hoult' },
    { name: 'Lois Lane', gender: 'F', role: 'Lead', actor: 'Rachel Brosnahan' },
  ],
  'Joker': [
    { name: 'Arthur Fleck / Joker', gender: 'M', role: 'Lead', actor: 'Joaquin Phoenix' },
    { name: 'Murray Franklin', gender: 'M', role: 'Supporting', actor: 'Robert De Niro' },
    { name: 'Sophie Dumond', gender: 'F', role: 'Supporting', actor: 'Zazie Beetz' },
  ],
  'No Country for Old Men': [
    { name: 'Llewelyn Moss', gender: 'M', role: 'Lead', actor: 'Josh Brolin' },
    { name: 'Anton Chigurh', gender: 'M', role: 'Lead', actor: 'Javier Bardem' },
    { name: 'Carla Jean Moss', gender: 'F', role: 'Supporting', actor: 'Kelly Macdonald' },
  ],
  'There Will Be Blood': [
    { name: 'Daniel Plainview', gender: 'M', role: 'Lead', actor: 'Daniel Day-Lewis' },
    { name: 'Eli Sunday', gender: 'M', role: 'Supporting', actor: 'Paul Dano' },
  ],
  'The Grand Budapest Hotel': [
    { name: 'M. Gustave', gender: 'M', role: 'Lead', actor: 'Ralph Fiennes' },
    { name: 'Zero Moustafa', gender: 'M', role: 'Lead', actor: 'Tony Revolori' },
    { name: 'Agatha', gender: 'F', role: 'Supporting', actor: 'Saoirse Ronan' },
  ],
  'Hereditary': [
    { name: 'Peter Graham', gender: 'M', role: 'Supporting', actor: 'Alex Wolff' },
    { name: 'Charlie Graham', gender: 'F', role: 'Supporting', actor: 'Milly Shapiro' },
    { name: 'Annie Graham', gender: 'F', role: 'Lead', actor: 'Toni Collette' },
  ],
  'Get Out': [
    { name: 'Chris Washington', gender: 'M', role: 'Lead', actor: 'Daniel Kaluuya' },
    { name: 'Rod Williams', gender: 'M', role: 'Supporting', actor: 'Lil Rel Howery' },
    { name: 'Rose Armitage', gender: 'F', role: 'Lead', actor: 'Allison Williams' },
  ],
  'Nosferatu': [
    { name: 'Thomas Hutter', gender: 'M', role: 'Supporting', actor: 'Nicholas Hoult' },
    { name: 'Count Orlok', gender: 'M', role: 'Lead', actor: 'Bill Skarsgård' },
    { name: 'Ellen Hutter', gender: 'F', role: 'Lead', actor: 'Lily-Rose Depp' },
  ],
  'The Substance': [
    { name: 'Elisabeth Sparkle', gender: 'F', role: 'Lead', actor: 'Demi Moore' },
    { name: 'Sue', gender: 'F', role: 'Lead', actor: 'Margaret Qualley' },
    { name: 'Harvey', gender: 'M', role: 'Supporting', actor: 'Dennis Quaid' },
  ],
  'The Brutalist': [
    { name: 'László Tóth', gender: 'M', role: 'Lead', actor: 'Adrien Brody' },
    { name: 'Erzsébet Tóth', gender: 'F', role: 'Supporting', actor: 'Felicity Jones' },
  ],
  'Conclave': [
    { name: 'Cardinal Lawrence', gender: 'M', role: 'Lead', actor: 'Ralph Fiennes' },
    { name: 'Cardinal Bellini', gender: 'M', role: 'Supporting', actor: 'Stanley Tucci' },
    { name: 'Sister Agnes', gender: 'F', role: 'Supporting', actor: 'Isabella Rossellini' },
  ],
  'The Holdovers': [
    { name: 'Angus Tully', gender: 'M', role: 'Lead', actor: 'Dominic Sessa' },
    { name: 'Lydia Crane', gender: 'F', role: 'Supporting' },
  ],
  'The Father': [
    { name: 'Anthony', gender: 'M', role: 'Lead', actor: 'Anthony Hopkins' },
    { name: 'Anne', gender: 'F', role: 'Supporting', actor: 'Olivia Colman' },
  ],
  'Logan': [
    { name: 'Logan / Wolverine', gender: 'M', role: 'Lead', actor: 'Hugh Jackman' },
    { name: 'Laura / X-23', gender: 'F', role: 'Lead', actor: 'Dafne Keen' },
  ],
  'Past Lives': [
    { name: 'Nora Moon', gender: 'F', role: 'Lead', actor: 'Greta Lee' },
    { name: 'Hae Sung', gender: 'M', role: 'Lead', actor: 'Teo Yoo' },
    { name: 'Arthur Zaturansky', gender: 'M', role: 'Supporting', actor: 'John Magaro' },
  ],
  'Trainspotting': [
    { name: 'Mark Renton', gender: 'M', role: 'Lead', actor: 'Ewan McGregor' },
    { name: 'Begbie', gender: 'M', role: 'Supporting', actor: 'Robert Carlyle' },
    { name: 'Diane', gender: 'F', role: 'Supporting', actor: 'Kelly Macdonald' },
  ],
  'Shaun of the Dead': [
    { name: 'Shaun', gender: 'M', role: 'Lead', actor: 'Simon Pegg' },
    { name: 'Ed', gender: 'M', role: 'Supporting', actor: 'Nick Frost' },
    { name: 'Liz', gender: 'F', role: 'Supporting', actor: 'Kate Ashfield' },
  ],
  'Hot Fuzz': [
    { name: 'Nicholas Angel', gender: 'M', role: 'Lead', actor: 'Simon Pegg' },
    { name: 'Danny Butterman', gender: 'M', role: 'Supporting', actor: 'Nick Frost' },
  ],
  'The Hangover': [
    { name: 'Phil Wenneck', gender: 'M', role: 'Lead', actor: 'Bradley Cooper' },
    { name: 'Alan Garner', gender: 'M', role: 'Lead', actor: 'Zach Galifianakis' },
    { name: 'Stu Price', gender: 'M', role: 'Lead', actor: 'Ed Helms' },
    { name: 'Jade', gender: 'F', role: 'Supporting', actor: 'Heather Graham' },
  ],
  'Anchorman': [
    { name: 'Ron Burgundy', gender: 'M', role: 'Lead', actor: 'Will Ferrell' },
    { name: 'Brick Tamland', gender: 'M', role: 'Supporting', actor: 'Steve Carell' },
    { name: 'Veronica Corningstone', gender: 'F', role: 'Lead', actor: 'Christina Applegate' },
  ],
  'Forrest Gump': [
    { name: 'Forrest Gump', gender: 'M', role: 'Lead', actor: 'Tom Hanks' },
    { name: 'Lt. Dan Taylor', gender: 'M', role: 'Supporting', actor: 'Gary Sinise' },
    { name: 'Jenny Curran', gender: 'F', role: 'Lead', actor: 'Robin Wright' },
  ],
  'The Truman Show': [
    { name: 'Truman Burbank', gender: 'M', role: 'Lead', actor: 'Jim Carrey' },
    { name: 'Christof', gender: 'M', role: 'Supporting', actor: 'Ed Harris' },
    { name: 'Meryl Burbank', gender: 'F', role: 'Supporting', actor: 'Laura Linney' },
    { name: 'Sylvia', gender: 'F', role: 'Supporting', actor: 'Natascha McElhone' },
  ],
  'The Shawshank Redemption': [
    { name: 'Andy Dufresne', gender: 'M', role: 'Lead', actor: 'Tim Robbins' },
    { name: 'Red', gender: 'M', role: 'Lead', actor: 'Morgan Freeman' },
    { name: 'Warden Norton', gender: 'M', role: 'Supporting', actor: 'Bob Gunton' },
    { name: 'Heywood', gender: 'M', role: 'Supporting', actor: 'William Sadler' },
  ],
  'Spider-Man: Brand New Day': [
    { name: 'Peter Parker / Spider-Man', gender: 'M', role: 'Lead', actor: 'Tom Holland' },
    { name: 'MJ', gender: 'F', role: 'Lead', actor: 'Zendaya' },
    { name: 'Jean Grey', gender: 'F', role: 'Supporting', actor: 'Sadie Sink' },
    { name: 'Frank Castle / Punisher', gender: 'M', role: 'Supporting', actor: 'Jon Bernthal' },
    { name: 'Yelena Belova', gender: 'F', role: 'Supporting', actor: 'Florence Pugh' },
    { name: 'Ned Leeds', gender: 'M', role: 'Supporting', actor: 'Jacob Batalon' },
  ],
  'Avengers: Doomsday': [
    { name: 'Victor von Doom / Doctor Doom', gender: 'M', role: 'Lead', actor: 'Robert Downey Jr.' },
    { name: 'Reed Richards / Mister Fantastic', gender: 'M', role: 'Lead', actor: 'Pedro Pascal' },
    { name: 'Sue Storm / Invisible Woman', gender: 'F', role: 'Lead', actor: 'Vanessa Kirby' },
    { name: 'Thor', gender: 'M', role: 'Lead', actor: 'Chris Hemsworth' },
    { name: 'Yelena Belova', gender: 'F', role: 'Supporting', actor: 'Florence Pugh' },
    { name: 'Shuri', gender: 'F', role: 'Supporting', actor: 'Letitia Wright' },
    { name: 'Johnny Storm / Human Torch', gender: 'M', role: 'Supporting', actor: 'Joseph Quinn' },
    { name: 'Loki', gender: 'M', role: 'Supporting', actor: 'Tom Hiddleston' },
  ],
  'Toy Story 5': [
    { name: 'Woody', gender: 'M', role: 'Lead', actor: 'Tom Hanks' },
    { name: 'Buzz Lightyear', gender: 'M', role: 'Lead', actor: 'Tim Allen' },
    { name: 'Jessie', gender: 'F', role: 'Supporting', actor: 'Joan Cusack' },
    { name: 'Lilypad', gender: 'F', role: 'Supporting', actor: 'Greta Lee' },
    { name: 'Forky', gender: 'M', role: 'Supporting', actor: 'Tony Hale' },
  ],
  'Michael': [
    { name: 'Michael Jackson', gender: 'M', role: 'Lead', actor: 'Jaafar Jackson' },
    { name: 'Joe Jackson', gender: 'M', role: 'Supporting', actor: 'Colman Domingo' },
    { name: 'Katherine Jackson', gender: 'F', role: 'Supporting', actor: 'Nia Long' },
    { name: 'Suzanne de Passe', gender: 'F', role: 'Supporting', actor: 'Laura Harrier' },
    { name: 'Diana Ross', gender: 'F', role: 'Supporting', actor: 'Kat Graham' },
    { name: 'John Branca', gender: 'M', role: 'Supporting', actor: 'Miles Teller' },
  ],
  'The Super Mario Galaxy Movie': [
    { name: 'Mario', gender: 'M', role: 'Lead', actor: 'Chris Pratt' },
    { name: 'Princess Peach', gender: 'F', role: 'Lead', actor: 'Anya Taylor-Joy' },
    { name: 'Luigi', gender: 'M', role: 'Supporting', actor: 'Charlie Day' },
    { name: 'Bowser', gender: 'M', role: 'Supporting', actor: 'Jack Black' },
    { name: 'Rosalina', gender: 'F', role: 'Supporting', actor: 'Brie Larson' },
    { name: 'Yoshi', gender: 'M', role: 'Supporting', actor: 'Donald Glover' },
  ],
  'The Devil Wears Prada 2': [
    { name: 'Miranda Priestly', gender: 'F', role: 'Lead', actor: 'Meryl Streep' },
    { name: 'Andy Sachs', gender: 'F', role: 'Lead', actor: 'Anne Hathaway' },
    { name: 'Emily Charlton', gender: 'F', role: 'Lead', actor: 'Emily Blunt' },
    { name: 'Nigel Kipling', gender: 'M', role: 'Supporting', actor: 'Stanley Tucci' },
    { name: 'Benji Barnes', gender: 'M', role: 'Supporting', actor: 'Justin Theroux' },
    { name: 'Sasha Barnes', gender: 'F', role: 'Supporting', actor: 'Lucy Liu' },
  ],
  'Pegasus 3': [
    { name: 'Zhang Chi', gender: 'M', role: 'Lead', actor: 'Shen Teng' },
    { name: 'Lin Zhendong', gender: 'M', role: 'Supporting', actor: 'Johnny Huang' },
    { name: 'Sun Yuqiang', gender: 'M', role: 'Supporting', actor: 'Yin Zheng' },
  ],
  'The Hunger Games: Sunrise on the Reaping': [
    { name: 'Haymitch Abernathy', gender: 'M', role: 'Lead', actor: 'Joseph Zada' },
    { name: 'Lenore Dove Baird', gender: 'F', role: 'Lead', actor: 'Whitney Peak' },
    { name: 'Maysilee Donner', gender: 'F', role: 'Supporting', actor: 'Mckenna Grace' },
    { name: 'Plutarch Heavensbee', gender: 'M', role: 'Supporting', actor: 'Jesse Plemons' },
    { name: 'President Coriolanus Snow', gender: 'M', role: 'Supporting', actor: 'Ralph Fiennes' },
    { name: 'Effie Trinket', gender: 'F', role: 'Supporting', actor: 'Elle Fanning' },
    { name: 'Drusilla Sickle', gender: 'F', role: 'Supporting', actor: 'Glenn Close' },
  ],
  'Minions & Monsters': [
    { name: 'Minions', gender: 'M', role: 'Lead', actor: 'Pierre Coffin' },
    { name: 'Olivia', gender: 'F', role: 'Supporting', actor: 'Allison Janney' },
    { name: 'Max', gender: 'M', role: 'Supporting', actor: 'Christoph Waltz' },
    { name: 'Dort', gender: 'M', role: 'Supporting', actor: 'Jesse Eisenberg' },
    { name: 'Debbie', gender: 'F', role: 'Supporting', actor: 'Zoey Deutch' },
  ],
  'Obsession': [
    { name: 'Bear', gender: 'M', role: 'Lead', actor: 'Michael Johnston' },
    { name: 'Nikki', gender: 'F', role: 'Lead', actor: 'Inde Navarrette' },
    { name: 'Ian', gender: 'M', role: 'Supporting', actor: 'Cooper Tomlinson' },
    { name: 'Sarah', gender: 'F', role: 'Supporting', actor: 'Megan Lawless' },
  ],
  'Resident Evil': [
    { name: 'Bryan Hodukavich', gender: 'M', role: 'Lead', actor: 'Austin Abrams' },
    { name: 'Carl', gender: 'M', role: 'Supporting', actor: 'Zach Cherry' },
    { name: 'Maxine', gender: 'F', role: 'Supporting', actor: 'Kali Reis' },
    { name: 'Paul', gender: 'M', role: 'Supporting', actor: 'Paul Walter Hauser' },
  ],
  'Backrooms': [
    { name: 'Clark', gender: 'M', role: 'Lead', actor: 'Chiwetel Ejiofor' },
    { name: 'Mary Kline', gender: 'F', role: 'Lead', actor: 'Renate Reinsve' },
    { name: 'Phil', gender: 'M', role: 'Supporting', actor: 'Mark Duplass' },
    { name: 'Kat', gender: 'F', role: 'Supporting', actor: 'Lukita Maxwell' },
  ],
  'Hoppers': [
    { name: 'Mabel Tanaka', gender: 'F', role: 'Lead', actor: 'Piper Curda' },
    { name: 'King George', gender: 'M', role: 'Supporting', actor: 'Bobby Moynihan' },
    { name: 'Mayor Jerry Generazzo', gender: 'M', role: 'Supporting', actor: 'Jon Hamm' },
    { name: 'Dr. Sam Fairfax', gender: 'F', role: 'Supporting', actor: 'Kathy Najimy' },
    { name: 'Titus', gender: 'M', role: 'Supporting', actor: 'Dave Franco' },
    { name: 'Insect Queen', gender: 'F', role: 'Supporting', actor: 'Meryl Streep' },
  ],
  'The Great Dictator': [
    { name: 'The Jewish Barber / Hynkel', gender: 'M', role: 'Lead', actor: 'Charles Chaplin' },
    { name: 'Hannah', gender: 'F', role: 'Lead', actor: 'Paulette Goddard' },
    { name: 'Benzino Napaloni', gender: 'M', role: 'Supporting', actor: 'Jack Oakie' },
  ],
  'Casablanca': [
    { name: 'Rick Blaine', gender: 'M', role: 'Lead', actor: 'Humphrey Bogart' },
    { name: 'Ilsa Lund', gender: 'F', role: 'Lead', actor: 'Ingrid Bergman' },
    { name: 'Victor Laszlo', gender: 'M', role: 'Supporting', actor: 'Paul Henreid' },
    { name: 'Captain Louis Renault', gender: 'M', role: 'Supporting', actor: 'Claude Rains' },
  ],
  'Double Indemnity': [
    { name: 'Walter Neff', gender: 'M', role: 'Lead', actor: 'Fred MacMurray' },
    { name: 'Phyllis Dietrichson', gender: 'F', role: 'Lead', actor: 'Barbara Stanwyck' },
    { name: 'Barton Keyes', gender: 'M', role: 'Supporting', actor: 'Edward G. Robinson' },
  ],
  'Seven Samurai': [
    { name: 'Kikuchiyo', gender: 'M', role: 'Lead', actor: 'Toshiro Mifune' },
    { name: 'Kambei Shimada', gender: 'M', role: 'Lead', actor: 'Takashi Shimura' },
    { name: 'Shino', gender: 'F', role: 'Supporting', actor: 'Keiko Tsushima' },
  ],
  'The Night of the Hunter': [
    { name: 'Reverend Harry Powell', gender: 'M', role: 'Lead', actor: 'Robert Mitchum' },
    { name: 'Willa Harper', gender: 'F', role: 'Supporting', actor: 'Shelley Winters' },
    { name: 'Rachel Cooper', gender: 'F', role: 'Supporting', actor: 'Lillian Gish' },
  ],
  'Paths of Glory': [
    { name: 'Colonel Dax', gender: 'M', role: 'Lead', actor: 'Kirk Douglas' },
    { name: 'Corporal Paris', gender: 'M', role: 'Supporting', actor: 'Ralph Meeker' },
    { name: 'General Broulard', gender: 'M', role: 'Supporting', actor: 'Adolphe Menjou' },
  ],
  '12 Angry Men': [
    { name: 'Juror 8', gender: 'M', role: 'Lead', actor: 'Henry Fonda' },
    { name: 'Juror 3', gender: 'M', role: 'Supporting', actor: 'Lee J. Cobb' },
    { name: 'Juror 1', gender: 'M', role: 'Supporting', actor: 'Martin Balsam' },
  ],
  'Vertigo': [
    { name: 'John "Scottie" Ferguson', gender: 'M', role: 'Lead', actor: 'James Stewart' },
    { name: 'Madeleine Elster / Judy Barton', gender: 'F', role: 'Lead', actor: 'Kim Novak' },
    { name: 'Midge Wood', gender: 'F', role: 'Supporting', actor: 'Barbara Bel Geddes' },
  ],
  'Psycho': [
    { name: 'Norman Bates', gender: 'M', role: 'Lead', actor: 'Anthony Perkins' },
    { name: 'Marion Crane', gender: 'F', role: 'Lead', actor: 'Janet Leigh' },
    { name: 'Lila Crane', gender: 'F', role: 'Supporting', actor: 'Vera Miles' },
  ],
  'Harakiri': [
    { name: 'Hanshiro Tsugumo', gender: 'M', role: 'Lead', actor: 'Tatsuya Nakadai' },
    { name: 'Motome Chijiwa', gender: 'M', role: 'Supporting', actor: 'Akira Ishihama' },
    { name: 'Miho Tsugumo', gender: 'F', role: 'Supporting', actor: 'Shima Iwashita' },
  ],
  'Dr. Strangelove': [
    { name: 'Dr. Strangelove / President Muffley', gender: 'M', role: 'Lead', actor: 'Peter Sellers' },
    { name: 'General Buck Turgidson', gender: 'M', role: 'Lead', actor: 'George C. Scott' },
    { name: 'General Jack D. Ripper', gender: 'M', role: 'Supporting', actor: 'Sterling Hayden' },
  ],
  'The Face of Another': [
    { name: 'Okuyama', gender: 'M', role: 'Lead', actor: 'Tatsuya Nakadai' },
    { name: 'Mrs. Okuyama', gender: 'F', role: 'Supporting', actor: 'Machiko Kyō' },
  ],
  'The Good, the Bad and the Ugly': [
    { name: 'Blondie', gender: 'M', role: 'Lead', actor: 'Clint Eastwood' },
    { name: 'Tuco', gender: 'M', role: 'Lead', actor: 'Eli Wallach' },
    { name: 'Angel Eyes', gender: 'M', role: 'Lead', actor: 'Lee Van Cleef' },
  ],
  '2001: A Space Odyssey': [
    { name: 'Dr. David Bowman', gender: 'M', role: 'Lead', actor: 'Keir Dullea' },
    { name: 'Dr. Frank Poole', gender: 'M', role: 'Supporting', actor: 'Gary Lockwood' },
  ],
  'Investigation of a Citizen Above Suspicion': [
    { name: 'Il Dottore', gender: 'M', role: 'Lead', actor: 'Gian Maria Volonté' },
    { name: 'Augusta Terzi', gender: 'F', role: 'Supporting', actor: 'Florinda Bolkan' },
  ],
  'A Clockwork Orange': [
    { name: 'Alex DeLarge', gender: 'M', role: 'Lead', actor: 'Malcolm McDowell' },
    { name: 'Frank Alexander', gender: 'M', role: 'Supporting', actor: 'Patrick Magee' },
  ],
  'Solaris': [
    { name: 'Kris Kelvin', gender: 'M', role: 'Lead', actor: 'Donatas Banionis' },
    { name: 'Hari', gender: 'F', role: 'Lead', actor: 'Natalya Bondarchuk' },
  ],
  'The Godfather Part II': [
    { name: 'Michael Corleone', gender: 'M', role: 'Lead', actor: 'Al Pacino' },
    { name: 'Vito Corleone', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Tom Hagen', gender: 'M', role: 'Supporting', actor: 'Robert Duvall' },
    { name: 'Kay Adams-Corleone', gender: 'F', role: 'Supporting', actor: 'Diane Keaton' },
    { name: 'Connie Corleone', gender: 'F', role: 'Supporting', actor: 'Talia Shire' },
  ],
  'The Conversation': [
    { name: 'Harry Caul', gender: 'M', role: 'Lead', actor: 'Gene Hackman' },
    { name: 'Stan', gender: 'M', role: 'Supporting', actor: 'John Cazale' },
  ],
  "One Flew Over the Cuckoo's Nest": [
    { name: 'Randle McMurphy', gender: 'M', role: 'Lead', actor: 'Jack Nicholson' },
    { name: 'Nurse Ratched', gender: 'F', role: 'Lead', actor: 'Louise Fletcher' },
    { name: 'Billy Bibbit', gender: 'M', role: 'Supporting', actor: 'Brad Dourif' },
    { name: 'Chief Bromden', gender: 'M', role: 'Supporting', actor: 'Will Sampson' },
  ],
  'Apocalypse Now': [
    { name: 'Captain Benjamin Willard', gender: 'M', role: 'Lead', actor: 'Martin Sheen' },
    { name: 'Colonel Walter E. Kurtz', gender: 'M', role: 'Supporting', actor: 'Marlon Brando' },
    { name: 'Lt. Col. Bill Kilgore', gender: 'M', role: 'Supporting', actor: 'Robert Duvall' },
  ],
  'Alien': [
    { name: 'Ellen Ripley', gender: 'F', role: 'Lead', actor: 'Sigourney Weaver' },
    { name: 'Dallas', gender: 'M', role: 'Supporting', actor: 'Tom Skerritt' },
    { name: 'Kane', gender: 'M', role: 'Supporting', actor: 'John Hurt' },
    { name: 'Ash', gender: 'M', role: 'Supporting', actor: 'Ian Holm' },
  ],
  'Raging Bull': [
    { name: 'Jake LaMotta', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Joey LaMotta', gender: 'M', role: 'Supporting', actor: 'Joe Pesci' },
    { name: 'Vickie LaMotta', gender: 'F', role: 'Supporting', actor: 'Cathy Moriarty' },
  ],
  'The King of Comedy': [
    { name: 'Rupert Pupkin', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Jerry Langford', gender: 'M', role: 'Lead', actor: 'Jerry Lewis' },
    { name: 'Masha', gender: 'F', role: 'Supporting', actor: 'Sandra Bernhard' },
  ],
  'The Thing': [
    { name: 'R.J. MacReady', gender: 'M', role: 'Lead', actor: 'Kurt Russell' },
    { name: 'Childs', gender: 'M', role: 'Supporting', actor: 'Keith David' },
    { name: 'Blair', gender: 'M', role: 'Supporting', actor: 'Wilford Brimley' },
  ],
  'Amadeus': [
    { name: 'Antonio Salieri', gender: 'M', role: 'Lead', actor: 'F. Murray Abraham' },
    { name: 'Wolfgang Amadeus Mozart', gender: 'M', role: 'Lead', actor: 'Tom Hulce' },
    { name: 'Constanze Mozart', gender: 'F', role: 'Supporting', actor: 'Elizabeth Berridge' },
  ],
  'Once Upon a Time in America': [
    { name: 'David "Noodles" Aaronson', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Max Bercovicz', gender: 'M', role: 'Lead', actor: 'James Woods' },
    { name: 'Deborah Gelly', gender: 'F', role: 'Supporting', actor: 'Elizabeth McGovern' },
  ],
  'Come and See': [
    { name: 'Flyora', gender: 'M', role: 'Lead', actor: 'Aleksei Kravchenko' },
    { name: 'Glasha', gender: 'F', role: 'Supporting', actor: 'Olga Mironova' },
  ],
  'Ran': [
    { name: 'Lord Hidetora Ichimonji', gender: 'M', role: 'Lead', actor: 'Tatsuya Nakadai' },
    { name: 'Lady Kaede', gender: 'F', role: 'Supporting', actor: 'Mieko Harada' },
    { name: 'Taro', gender: 'M', role: 'Supporting', actor: 'Akira Terao' },
  ],
  'Full Metal Jacket': [
    { name: 'Private Joker', gender: 'M', role: 'Lead', actor: 'Matthew Modine' },
    { name: 'Gunnery Sergeant Hartman', gender: 'M', role: 'Supporting', actor: 'R. Lee Ermey' },
    { name: 'Private Pyle', gender: 'M', role: 'Supporting', actor: "Vincent D'Onofrio" },
  ],
  'Do the Right Thing': [
    { name: 'Mookie', gender: 'M', role: 'Lead', actor: 'Spike Lee' },
    { name: 'Sal', gender: 'M', role: 'Lead', actor: 'Danny Aiello' },
    { name: 'Tina', gender: 'F', role: 'Supporting', actor: 'Rosie Perez' },
    { name: 'Buggin Out', gender: 'M', role: 'Supporting', actor: 'Giancarlo Esposito' },
  ],
  'The Silence of the Lambs': [
    { name: 'Clarice Starling', gender: 'F', role: 'Lead', actor: 'Jodie Foster' },
    { name: 'Dr. Hannibal Lecter', gender: 'M', role: 'Lead', actor: 'Anthony Hopkins' },
    { name: 'Jack Crawford', gender: 'M', role: 'Supporting', actor: 'Scott Glenn' },
  ],
  'JFK': [
    { name: 'Jim Garrison', gender: 'M', role: 'Lead', actor: 'Kevin Costner' },
    { name: 'Clay Shaw', gender: 'M', role: 'Supporting', actor: 'Tommy Lee Jones' },
    { name: 'Liz Garrison', gender: 'F', role: 'Supporting', actor: 'Sissy Spacek' },
    { name: 'Lee Harvey Oswald', gender: 'M', role: 'Supporting', actor: 'Gary Oldman' },
  ],
  'Unforgiven': [
    { name: 'William Munny', gender: 'M', role: 'Lead', actor: 'Clint Eastwood' },
    { name: 'Little Bill Daggett', gender: 'M', role: 'Supporting', actor: 'Gene Hackman' },
    { name: 'Ned Logan', gender: 'M', role: 'Supporting', actor: 'Morgan Freeman' },
  ],
  'Reservoir Dogs': [
    { name: 'Mr. White', gender: 'M', role: 'Lead', actor: 'Harvey Keitel' },
    { name: 'Mr. Orange', gender: 'M', role: 'Lead', actor: 'Tim Roth' },
    { name: 'Mr. Blonde', gender: 'M', role: 'Supporting', actor: 'Michael Madsen' },
    { name: 'Mr. Pink', gender: 'M', role: 'Supporting', actor: 'Steve Buscemi' },
  ],
  'A Bronx Tale': [
    { name: 'Lorenzo Anello', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Sonny LoSpecchio', gender: 'M', role: 'Lead', actor: 'Chazz Palminteri' },
    { name: 'Rosina Anello', gender: 'F', role: 'Supporting', actor: 'Kathrine Narducci' },
  ],
  'Chungking Express': [
    { name: 'Cop 663', gender: 'M', role: 'Lead', actor: 'Tony Leung' },
    { name: 'Faye', gender: 'F', role: 'Lead', actor: 'Faye Wong' },
    { name: 'He Qiwu', gender: 'M', role: 'Supporting', actor: 'Takeshi Kaneshiro' },
    { name: 'Woman in Blonde Wig', gender: 'F', role: 'Supporting', actor: 'Brigitte Lin' },
  ],
  'La Haine': [
    { name: 'Vinz', gender: 'M', role: 'Lead', actor: 'Vincent Cassel' },
    { name: 'Hubert', gender: 'M', role: 'Lead', actor: 'Hubert Koundé' },
    { name: 'Saïd', gender: 'M', role: 'Lead', actor: 'Saïd Taghmaoui' },
  ],
  'The Usual Suspects': [
    { name: 'Dean Keaton', gender: 'M', role: 'Lead', actor: 'Gabriel Byrne' },
    { name: 'Fred Fenster', gender: 'M', role: 'Supporting', actor: 'Benicio del Toro' },
    { name: 'Dave Kujan', gender: 'M', role: 'Supporting', actor: 'Chazz Palminteri' },
  ],
  'Casino': [
    { name: 'Sam "Ace" Rothstein', gender: 'M', role: 'Lead', actor: 'Robert De Niro' },
    { name: 'Ginger McKenna', gender: 'F', role: 'Lead', actor: 'Sharon Stone' },
    { name: 'Nicky Santoro', gender: 'M', role: 'Lead', actor: 'Joe Pesci' },
  ],
  'Se7en': [
    { name: 'Detective David Mills', gender: 'M', role: 'Lead', actor: 'Brad Pitt' },
    { name: 'Detective William Somerset', gender: 'M', role: 'Lead', actor: 'Morgan Freeman' },
    { name: 'Tracy Mills', gender: 'F', role: 'Supporting', actor: 'Gwyneth Paltrow' },
  ],
  'Cure': [
    { name: 'Kenichi Takabe', gender: 'M', role: 'Lead', actor: 'Koji Yakusho' },
    { name: 'Kunio Mamiya', gender: 'M', role: 'Supporting', actor: 'Masato Hagiwara' },
  ],
  'L.A. Confidential': [
    { name: 'Bud White', gender: 'M', role: 'Lead', actor: 'Russell Crowe' },
    { name: 'Ed Exley', gender: 'M', role: 'Lead', actor: 'Guy Pearce' },
    { name: 'Lynn Bracken', gender: 'F', role: 'Supporting', actor: 'Kim Basinger' },
  ],
  'The Celebration': [
    { name: 'Christian Klingenfeldt', gender: 'M', role: 'Lead', actor: 'Ulrich Thomsen' },
    { name: 'Helge Klingenfeldt', gender: 'M', role: 'Supporting', actor: 'Henning Moritzen' },
    { name: 'Helene', gender: 'F', role: 'Supporting', actor: 'Paprika Steen' },
  ],
  'Magnolia': [
    { name: 'Frank T.J. Mackey', gender: 'M', role: 'Lead', actor: 'Tom Cruise' },
    { name: 'Linda Partridge', gender: 'F', role: 'Lead', actor: 'Julianne Moore' },
    { name: 'Phil Parma', gender: 'M', role: 'Supporting', actor: 'Philip Seymour Hoffman' },
  ],
  'The Green Mile': [
    { name: 'Paul Edgecomb', gender: 'M', role: 'Lead', actor: 'Tom Hanks' },
    { name: 'John Coffey', gender: 'M', role: 'Lead', actor: 'Michael Clarke Duncan' },
    { name: 'Wild Bill Wharton', gender: 'M', role: 'Supporting', actor: 'Sam Rockwell' },
  ],
  'Memento': [
    { name: 'Leonard Shelby', gender: 'M', role: 'Lead', actor: 'Guy Pearce' },
    { name: 'Natalie', gender: 'F', role: 'Supporting', actor: 'Carrie-Anne Moss' },
    { name: 'Teddy', gender: 'M', role: 'Supporting', actor: 'Joe Pantoliano' },
  ],
  'Dancer in the Dark': [
    { name: 'Selma Ježková', gender: 'F', role: 'Lead', actor: 'Björk' },
    { name: 'Kathy', gender: 'F', role: 'Supporting', actor: 'Catherine Deneuve' },
    { name: 'Bill Houston', gender: 'M', role: 'Supporting', actor: 'David Morse' },
  ],
  'Mulholland Drive': [
    { name: 'Betty Elms / Diane Selwyn', gender: 'F', role: 'Lead', actor: 'Naomi Watts' },
    { name: 'Rita / Camilla Rhodes', gender: 'F', role: 'Lead', actor: 'Laura Harring' },
    { name: 'Adam Kesher', gender: 'M', role: 'Supporting', actor: 'Justin Theroux' },
  ],
  'The Lord of the Rings: The Fellowship of the Ring': [
    { name: 'Frodo Baggins', gender: 'M', role: 'Lead', actor: 'Elijah Wood' },
    { name: 'Gandalf', gender: 'M', role: 'Lead', actor: 'Ian McKellen' },
    { name: 'Aragorn', gender: 'M', role: 'Supporting', actor: 'Viggo Mortensen' },
    { name: 'Galadriel', gender: 'F', role: 'Supporting', actor: 'Cate Blanchett' },
  ],
  'City of God': [
    { name: 'Rocket', gender: 'M', role: 'Lead', actor: 'Alexandre Rodrigues' },
    { name: "Li'l Zé", gender: 'M', role: 'Supporting', actor: 'Leandro Firmino' },
    { name: 'Angélica', gender: 'F', role: 'Supporting', actor: 'Alice Braga' },
  ],
  'Memories of Murder': [
    { name: 'Detective Park Doo-man', gender: 'M', role: 'Lead', actor: 'Song Kang-ho' },
    { name: 'Detective Seo Tae-yoon', gender: 'M', role: 'Lead', actor: 'Kim Sang-kyung' },
  ],
  'Kill Bill: Vol. 1': [
    { name: 'The Bride / Beatrix Kiddo', gender: 'F', role: 'Lead', actor: 'Uma Thurman' },
    { name: 'O-Ren Ishii', gender: 'F', role: 'Supporting', actor: 'Lucy Liu' },
    { name: 'Vernita Green', gender: 'F', role: 'Supporting', actor: 'Vivica A. Fox' },
    { name: 'Elle Driver', gender: 'F', role: 'Supporting', actor: 'Daryl Hannah' },
  ],
  'Oldboy': [
    { name: 'Oh Dae-su', gender: 'M', role: 'Lead', actor: 'Choi Min-sik' },
    { name: 'Lee Woo-jin', gender: 'M', role: 'Supporting', actor: 'Yoo Ji-tae' },
    { name: 'Mi-do', gender: 'F', role: 'Supporting', actor: 'Kang Hye-jung' },
  ],
  'Eternal Sunshine of the Spotless Mind': [
    { name: 'Joel Barish', gender: 'M', role: 'Lead', actor: 'Jim Carrey' },
    { name: 'Clementine Kruczynski', gender: 'F', role: 'Lead', actor: 'Kate Winslet' },
    { name: 'Mary Svevo', gender: 'F', role: 'Supporting', actor: 'Kirsten Dunst' },
    { name: 'Stan Fink', gender: 'M', role: 'Supporting', actor: 'Mark Ruffalo' },
  ],
  'Mysterious Skin': [
    { name: 'Neil McCormick', gender: 'M', role: 'Lead', actor: 'Joseph Gordon-Levitt' },
    { name: 'Brian Lackey', gender: 'M', role: 'Lead', actor: 'Brady Corbet' },
    { name: 'Wendy', gender: 'F', role: 'Supporting', actor: 'Michelle Trachtenberg' },
  ],
  'Children of Men': [
    { name: 'Theo Faron', gender: 'M', role: 'Lead', actor: 'Clive Owen' },
    { name: 'Julian Taylor', gender: 'F', role: 'Supporting', actor: 'Julianne Moore' },
    { name: 'Jasper Palmer', gender: 'M', role: 'Supporting', actor: 'Michael Caine' },
    { name: 'Kee', gender: 'F', role: 'Supporting', actor: 'Clare-Hope Ashitey' },
  ],
  'The Prestige': [
    { name: 'Robert Angier', gender: 'M', role: 'Lead', actor: 'Hugh Jackman' },
    { name: 'Alfred Borden', gender: 'M', role: 'Lead', actor: 'Christian Bale' },
    { name: 'Olivia Wenscombe', gender: 'F', role: 'Supporting', actor: 'Scarlett Johansson' },
    { name: 'Sarah Borden', gender: 'F', role: 'Supporting', actor: 'Rebecca Hall' },
  ],
  '4 Months, 3 Weeks and 2 Days': [
    { name: 'Otilia Mihartescu', gender: 'F', role: 'Lead', actor: 'Anamaria Marinca' },
    { name: 'Gabriela Dragut', gender: 'F', role: 'Lead', actor: 'Laura Vasiliu' },
    { name: 'Mr. Bebe', gender: 'M', role: 'Supporting', actor: 'Vlad Ivanov' },
  ],
  'Zodiac': [
    { name: 'Robert Graysmith', gender: 'M', role: 'Lead', actor: 'Jake Gyllenhaal' },
    { name: 'Paul Avery', gender: 'M', role: 'Lead', actor: 'Robert Downey Jr.' },
    { name: 'Inspector Dave Toschi', gender: 'M', role: 'Lead', actor: 'Mark Ruffalo' },
    { name: 'Melanie', gender: 'F', role: 'Supporting', actor: 'Chloë Sevigny' },
  ],
  'The Secret in Their Eyes': [
    { name: 'Benjamín Espósito', gender: 'M', role: 'Lead', actor: 'Ricardo Darín' },
    { name: 'Irene Menéndez Hastings', gender: 'F', role: 'Lead', actor: 'Soledad Villamil' },
    { name: 'Pablo Sandoval', gender: 'M', role: 'Supporting', actor: 'Guillermo Francella' },
  ],
  'Inglourious Basterds': [
    { name: 'Lt. Aldo Raine', gender: 'M', role: 'Lead', actor: 'Brad Pitt' },
    { name: 'Shosanna Dreyfus', gender: 'F', role: 'Lead', actor: 'Mélanie Laurent' },
    { name: 'Colonel Hans Landa', gender: 'M', role: 'Supporting', actor: 'Christoph Waltz' },
    { name: 'Bridget von Hammersmark', gender: 'F', role: 'Supporting', actor: 'Diane Kruger' },
  ],
  'Black Swan': [
    { name: 'Nina Sayers', gender: 'F', role: 'Lead', actor: 'Natalie Portman' },
    { name: 'Lily', gender: 'F', role: 'Supporting', actor: 'Mila Kunis' },
    { name: 'Thomas Leroy', gender: 'M', role: 'Supporting', actor: 'Vincent Cassel' },
  ],
  'Incendies': [
    { name: 'Nawal Marwan', gender: 'F', role: 'Lead', actor: 'Lubna Azabal' },
    { name: 'Jeanne Marwan', gender: 'F', role: 'Supporting', actor: 'Mélissa Désormeaux-Poulin' },
    { name: 'Simon Marwan', gender: 'M', role: 'Supporting', actor: 'Maxim Gaudette' },
  ],
  'Django Unchained': [
    { name: 'Django Freeman', gender: 'M', role: 'Lead', actor: 'Jamie Foxx' },
    { name: 'Dr. King Schultz', gender: 'M', role: 'Lead', actor: 'Christoph Waltz' },
    { name: 'Calvin Candie', gender: 'M', role: 'Supporting', actor: 'Leonardo DiCaprio' },
    { name: 'Broomhilda von Shaft', gender: 'F', role: 'Supporting', actor: 'Kerry Washington' },
  ],
  'The Hunt': [
    { name: 'Lucas', gender: 'M', role: 'Lead', actor: 'Mads Mikkelsen' },
    { name: 'Theo', gender: 'M', role: 'Supporting', actor: 'Thomas Bo Larsen' },
    { name: 'Grethe', gender: 'F', role: 'Supporting', actor: 'Susse Wold' },
  ],
  '12 Years a Slave': [
    { name: 'Solomon Northup', gender: 'M', role: 'Lead', actor: 'Chiwetel Ejiofor' },
    { name: 'Patsey', gender: 'F', role: 'Supporting', actor: 'Lupita Nyong’o' },
    { name: 'Edwin Epps', gender: 'M', role: 'Supporting', actor: 'Michael Fassbender' },
    { name: 'Mistress Epps', gender: 'F', role: 'Supporting', actor: 'Sarah Paulson' },
  ],
  'Hope': [
    { name: 'Im Dong-hoon', gender: 'M', role: 'Lead', actor: 'Sol Kyung-gu' },
    { name: 'Kim Mi-hee', gender: 'F', role: 'Lead', actor: 'Uhm Ji-won' },
  ],
  'Arrival': [
    { name: 'Dr. Louise Banks', gender: 'F', role: 'Lead', actor: 'Amy Adams' },
    { name: 'Ian Donnelly', gender: 'M', role: 'Supporting', actor: 'Jeremy Renner' },
    { name: 'Colonel Weber', gender: 'M', role: 'Supporting', actor: 'Forest Whitaker' },
  ],
  'A Taxi Driver': [
    { name: 'Kim Man-seob', gender: 'M', role: 'Lead', actor: 'Song Kang-ho' },
    { name: 'Jürgen Hinzpeter', gender: 'M', role: 'Supporting', actor: 'Thomas Kretschmann' },
    { name: 'Hwang Tae-sool', gender: 'M', role: 'Supporting', actor: 'Yoo Hae-jin' },
  ],
  'Dune': [
    { name: 'Paul Atreides', gender: 'M', role: 'Lead', actor: 'Timothée Chalamet' },
    { name: 'Lady Jessica', gender: 'F', role: 'Supporting', actor: 'Rebecca Ferguson' },
    { name: 'Duke Leto Atreides', gender: 'M', role: 'Supporting', actor: 'Oscar Isaac' },
    { name: 'Chani', gender: 'F', role: 'Supporting', actor: 'Zendaya' },
  ],
  'Everything Everywhere All at Once': [
    { name: 'Evelyn Quan Wang', gender: 'F', role: 'Lead', actor: 'Michelle Yeoh' },
    { name: 'Waymond Wang', gender: 'M', role: 'Supporting', actor: 'Ke Huy Quan' },
    { name: 'Joy Wang / Jobu Tupaki', gender: 'F', role: 'Supporting', actor: 'Stephanie Hsu' },
    { name: 'Deirdre Beaubeirdre', gender: 'F', role: 'Supporting', actor: 'Jamie Lee Curtis' },
  ],
  'The French Connection': [
    { name: 'Jimmy "Popeye" Doyle', gender: 'M', role: 'Lead', actor: 'Gene Hackman' },
    { name: 'Buddy "Cloudy" Russo', gender: 'M', role: 'Supporting', actor: 'Roy Scheider' },
    { name: 'Alain Charnier', gender: 'M', role: 'Supporting', actor: 'Fernando Rey' },
  ],
  'Platoon': [
    { name: 'Chris Taylor', gender: 'M', role: 'Lead', actor: 'Charlie Sheen' },
    { name: 'Sergeant Elias', gender: 'M', role: 'Supporting', actor: 'Willem Dafoe' },
    { name: 'Staff Sergeant Barnes', gender: 'M', role: 'Supporting', actor: 'Tom Berenger' },
  ],
  'Apollo 13': [
    { name: 'Jim Lovell', gender: 'M', role: 'Lead', actor: 'Tom Hanks' },
    { name: 'Jack Swigert', gender: 'M', role: 'Supporting', actor: 'Kevin Bacon' },
    { name: 'Fred Haise', gender: 'M', role: 'Supporting', actor: 'Bill Paxton' },
    { name: 'Gene Kranz', gender: 'M', role: 'Supporting', actor: 'Ed Harris' },
  ],
  'Lost in Translation': [
    { name: 'Bob Harris', gender: 'M', role: 'Lead', actor: 'Bill Murray' },
    { name: 'Charlotte', gender: 'F', role: 'Lead', actor: 'Scarlett Johansson' },
    { name: 'John', gender: 'M', role: 'Supporting', actor: 'Giovanni Ribisi' },
    { name: 'Kelly', gender: 'F', role: 'Supporting', actor: 'Anna Faris' },
  ],
};

const FALLBACK_CHAR_NAMES: Record<Gender, Record<FilmRoleType, string[]>> = {
  F: {
    Lead: ['Elena', 'Claire', 'Nora', 'Maya', 'Hannah', 'Sophia', 'Audrey', 'Camille'],
    Supporting: ['Sarah', 'Rachel', 'Chloe', 'Grace', 'Natalie', 'Lauren', 'Tessa', 'Iris'],
    Bit: ['Waitress', 'Reporter', 'Nurse', 'Barista', 'Student', 'Cashier', 'Receptionist', 'Neighbor'],
  },
  M: {
    Lead: ['Jack', 'Lucas', 'Daniel', 'Marcus', 'Ethan', 'Owen', 'Julian', 'Nathan'],
    Supporting: ['Sam', 'David', 'Ben', 'Victor', 'Cole', 'Leo', 'Miles', 'Gabe'],
    Bit: ['Bartender', 'Reporter', 'Officer', 'Driver', 'Student', 'Waiter', 'Mechanic', 'Neighbor'],
  },
};

function hashStr(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 33 + input.charCodeAt(i)) >>> 0;
  return h;
}

function castRoleToTier(role: CastMember['role']): FilmRoleType {
  if (role === 'Lead Role') return 'Lead';
  if (role === 'Supporting Role') return 'Supporting';
  return 'Bit';
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Picks a gender-matched character role for a franchise.
 * Returns null if the franchise has no matching-gender character.
 */
export function pickFranchiseCharacterRole(
  franchiseName: string,
  gender: Gender,
): PickedCharacterRole | null {
  const defs = FRANCHISE_CHARACTERS[franchiseName];
  if (!defs || defs.length === 0) return null;
  const matching = defs.filter((d) => d.gender === gender);
  if (matching.length === 0) return null;
  // Prefer Lead roles when available for this gender (e.g., Rey for Star Wars, Harry/Ron for Harry Potter)
  const leads = matching.filter((d) => d.role === 'Lead');
  const chosen = leads.length > 0 ? pickRandom(leads) : pickRandom(matching);
  return {
    characterName: chosen.name,
    role: chosen.role,
    replacesActor: chosen.actor,
  };
}

/**
 * Picks a gender-matched character role for a TV show.
 * Returns null if no matching-gender character exists.
 */
export function pickTvCharacterRole(
  showTitle: string,
  gender: Gender,
): PickedCharacterRole | null {
  const defs = TV_CHARACTERS[showTitle];
  if (!defs || defs.length === 0) {
    const names = FALLBACK_CHAR_NAMES[gender].Lead;
    return {
      characterName: names[hashStr(showTitle) % names.length],
      role: 'Lead',
    };
  }
  const matching = defs.filter((d) => d.gender === gender);
  if (matching.length === 0) return null;
  const chosen = pickRandom(matching);
  return {
    characterName: chosen.name,
    role: chosen.role,
    replacesActor: chosen.actor,
  };
}

/**
 * Picks a strictly gender-matched named character role for a standalone film.
 * First checks curated FILM_CHARACTERS; otherwise checks FILM_FULL_CASTS filtered by
 * real actor gender via getPersonLikeness(). Returns null if the film has NO matching-gender role.
 */
export function pickFilmCharacterRole(
  filmTitle: string,
  preferredTier: FilmRoleType,
  gender: Gender,
): PickedCharacterRole | null {
  const curated = FILM_CHARACTERS[filmTitle];
  if (curated && curated.length > 0) {
    const sameGender = curated.filter((d) => d.gender === gender);
    if (sameGender.length > 0) {
      const exactTier = sameGender.filter((d) => d.role === preferredTier);
      if (exactTier.length > 0) {
        const chosen = pickRandom(exactTier);
        return { characterName: chosen.name, role: chosen.role, replacesActor: chosen.actor };
      }
      // Don't promote a Bit/Supporting request into a Lead if they rolled Bit,
      // unless preferredTier was Lead and only Supporting exists for this gender.
      const fallbackTier =
        preferredTier === 'Bit'
          ? sameGender.filter((d) => d.role === 'Bit' || d.role === 'Supporting')
          : sameGender;
      if (fallbackTier.length > 0) {
        const chosen = pickRandom(fallbackTier);
        return { characterName: chosen.name, role: chosen.role, replacesActor: chosen.actor };
      }
    }
    // If curated list is male-only (like Shawshank) and player is female, verify real cast too
  }

  // Fallback to FILM_FULL_CASTS filtered strictly by real actor gender
  const rawCast = FILM_FULL_CASTS[filmTitle];
  if (rawCast && rawCast.length > 0) {
    const genderCast = rawCast.filter((c) => getPersonLikeness(c.name, 'Cast').gender === gender);
    if (genderCast.length === 0) return null;

    // Try matching preferredTier first
    const tierMatches = genderCast.filter((c) => castRoleToTier(c.role) === preferredTier);
    const chosenActor =
      tierMatches.length > 0 ? pickRandom(tierMatches) : pickRandom(genderCast);
    const tier = preferredTier === 'Bit' ? 'Bit' : castRoleToTier(chosenActor.role);
    const pool = FALLBACK_CHAR_NAMES[gender][tier];
    const charName = pool[hashStr(`${filmTitle}|${chosenActor.name}`) % pool.length];
    return {
      characterName: charName,
      role: tier,
      replacesActor: chosenActor.name,
    };
  }

  // Completely unlisted film fallback
  const pool = FALLBACK_CHAR_NAMES[gender][preferredTier];
  return {
    characterName: pool[hashStr(filmTitle) % pool.length],
    role: preferredTier,
  };
}

/**
 * Formats a character name with its tier, e.g. "Rey (Lead)" or "Lead" when legacy data lacks a name.
 */
export function formatRoleLabel(characterName: string | undefined, role: string): string {
  if (!characterName) return role;
  return `${characterName} (${role})`;
}

export interface OscarNominee {
  actor: string;
  film: string;
}

export function getOscarCategory(gender: Gender, role: FilmRoleType): string {
  if (role === 'Lead') {
    return gender === 'F' ? 'Best Actress' : 'Best Actor';
  }
  return gender === 'F' ? 'Best Supporting Actress' : 'Best Supporting Actor';
}

/**
 * Picks 4 real competing Oscar nominees matched to the player's gender and Lead/Supporting category.
 */
export function pickOscarNominees(
  gender: Gender,
  role: FilmRoleType,
  excludeFilm?: string,
  excludeActor?: string,
): OscarNominee[] {
  const targetTier: FilmRoleType = role === 'Lead' ? 'Lead' : 'Supporting';
  const exclFilmKey = excludeFilm?.toLowerCase();
  const exclActorKey = excludeActor?.toLowerCase();

  const pool: OscarNominee[] = [];
  const seenActors = new Set<string>();
  const seenFilms = new Set<string>();
  if (exclActorKey) seenActors.add(exclActorKey);
  if (exclFilmKey) seenFilms.add(exclFilmKey);

  // Build candidates from curated FILM_CHARACTERS matching exact gender + role tier
  const entries: Array<{ actor: string; film: string; tier: FilmRoleType }> = [];
  for (const [film, chars] of Object.entries(FILM_CHARACTERS)) {
    for (const c of chars) {
      if (c.gender !== gender || !c.actor) continue;
      entries.push({ actor: c.actor, film, tier: c.role });
    }
  }

  // Shuffle exact-tier matches first, then allow fallback tier of same gender
  const shuffle = <T,>(arr: T[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  for (const group of [
    shuffle(entries.filter((e) => e.tier === targetTier)),
    shuffle(entries.filter((e) => e.tier !== targetTier && e.tier !== 'Bit')),
  ]) {
    for (const e of group) {
      if (pool.length >= 4) break;
      const aKey = e.actor.toLowerCase();
      const fKey = e.film.toLowerCase();
      if (seenActors.has(aKey) || seenFilms.has(fKey)) continue;
      seenActors.add(aKey);
      seenFilms.add(fKey);
      pool.push({ actor: e.actor, film: e.film });
    }
  }

  return pool.slice(0, 4);
}
