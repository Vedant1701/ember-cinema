import releases from "../data/media.json";
export type Id = keyof typeof releases;
export type Episode = {
  page: string;
  seconds: number;
  rights: string[];
  streams: string[];
  tracks: Record<string, string>;
};
export type Film = {
  id: Id;
  title: string;
  year: number;
  genres: string[];
  description: string;
  credit: string;
  episodes: string[];
  media: Episode[];
  series: boolean;
};
function title(
  id: Id,
  name: string,
  year: number,
  tags: string,
  description: string,
  credit = "Blender Foundation",
  episodes = [name],
): Film {
  return {
    id,
    title: name,
    year,
    genres: tags.split(", "),
    description,
    credit,
    episodes,
    media: releases[id],
    series: episodes.length > 1,
  };
}
export const films: Film[] = [
  title(
    "sintel",
    "Sintel",
    2010,
    "Fantasy, Adventure, Animation",
    "A young wanderer sets out across a frozen wilderness to find the little dragon she once rescued.",
    "Durian Open Movie Project • Blender Foundation",
  ),
  title(
    "charge",
    "Charge",
    2022,
    "Sci-Fi, Action, Animation",
    "In a city starved of power, an old man breaks into a battery factory and comes face to face with its mechanical guardian.",
  ),
  title(
    "spring",
    "Spring",
    2019,
    "Fantasy, Adventure, Animation",
    "High in the mountains, a shepherd girl and her dog must wake the ancient spirits that bring an end to winter.",
    "Andy Goralczyk • Blender Foundation",
  ),
  title(
    "steel",
    "Tears of Steel",
    2012,
    "Sci-Fi, Action, Drama",
    "In a future Amsterdam overrun by robots, a desperate crew revisits the breakup that started it all.",
  ),
  title(
    "singularity",
    "Singularity",
    2026,
    "Sci-Fi, Adventure, Animation",
    "When a cosmic storm swallows its home, a tiny creature seeks shelter among a mysterious group of glowing strangers.",
  ),
  title(
    "sprite",
    "Sprite Fright",
    2021,
    "Horror, Comedy, Animation",
    "A group of friends on a camping trip discovers that the little mushroom creatures in the woods take litter very seriously.",
  ),
  title(
    "caminandes",
    "Caminandes",
    2013,
    "Comedy, Adventure, Animation",
    "A determined llama turns the simplest things, from crossing a road to grabbing a snack, into epic adventures in Patagonia.",
    "Pablo Vazquez, Beorn Leonard, Francesco Siddi and Jan Morgenstern • Blender Foundation",
    ["Llama Drama", "Gran Dillama", "Llamigos"],
  ),
  title(
    "bunny",
    "Big Buck Bunny",
    2008,
    "Comedy, Animation",
    "A quiet giant of a rabbit decides to teach three mischievous woodland bullies a lesson.",
  ),
  title(
    "wing",
    "Wing It!",
    2023,
    "Comedy, Sci-Fi, Animation",
    "A meticulous engineer and a wildly enthusiastic pilot take an unexpected ride in a homemade rocket.",
  ),
  title(
    "dream",
    "Elephants Dream",
    2006,
    "Sci-Fi, Fantasy, Animation",
    "Emo and Proog explore the workings of a vast machine. Only one of them seems convinced that it makes any sense.",
    "Orange Open Movie Team • Blender Foundation",
  ),
  title(
    "coffee",
    "Coffee Run",
    2020,
    "Drama, Romance, Animation",
    "A shot of espresso sends a woman racing through the highs and lows of a past romance.",
  ),
  title(
    "cosmos",
    "Cosmos Laundromat",
    2015,
    "Fantasy, Comedy, Animation",
    "A stranger offers a lonely sheep on a remote island a chance to experience an entirely different life.",
  ),
  title(
    "glass",
    "Glass Half",
    2015,
    "Comedy, Animation",
    "Two opinionated critics have their convictions tested by the exhibits of an art gallery.",
  ),
  title(
    "hero",
    "Hero",
    2018,
    "Action, Adventure, Animation",
    "A headlong chase through a city of rooftops and alleyways takes a turn in this hand-drawn adventure.",
  ),
  title(
    "science",
    "ScienceCasts",
    2013,
    "Documentary, Science, Space",
    "From lightning on distant planets to a cup of coffee in orbit, NASA explores the unexpected side of space.",
    "ScienceAtNASA • NASA",
    [
      "Lightning Across the Solar System",
      "Amazing Moons",
      "Handprints on Hubble",
      "Strong Magnetic Fields Inside Stars",
      "The Zero Gravity Coffee Cup",
    ],
  ),
  title(
    "mars",
    "Mars Report",
    2018,
    "Documentary, Science, Space",
    "Follow the discoveries of the missions exploring Mars in this collection of dispatches from 2018.",
    "NASA",
    ["February 26", "March 30", "May 24", "July 3", "August 20", "December 20"],
  ),
  title(
    "tour",
    "Tour of the EMS",
    2010,
    "Documentary, Science, Space",
    "Discover the invisible spectrum of electromagnetic waves, from the radio in your car to explosions in distant galaxies.",
    "NASA",
    [
      "Introduction",
      "Radio Waves",
      "Microwaves",
      "Infrared Waves",
      "Visible Light Waves",
      "Ultraviolet Waves",
      "X-Rays",
      "Gamma Waves",
    ],
  ),
  title(
    "general",
    "The General",
    1926,
    "Comedy, Adventure, Classics",
    "A railway engineer pursues his stolen locomotive across enemy lines in Buster Keaton’s silent comedy.",
    "Buster Keaton and Clyde Bruckman • United Artists",
  ),
  title(
    "sherlock",
    "Sherlock Jr.",
    1924,
    "Comedy, Fantasy, Classics",
    "A projectionist who dreams of becoming a detective steps through the screen and into a mystery.",
    "Buster Keaton • Metro Pictures",
  ),
  title(
    "kid",
    "The Kid",
    1921,
    "Comedy, Drama, Classics",
    "A tramp gives an abandoned child a home and faces a heartbreaking struggle to keep the two of them together.",
    "Charlie Chaplin • First National",
  ),
  title(
    "lost",
    "The Lost World",
    1925,
    "Adventure, Sci-Fi, Classics",
    "Explorers set off for a remote plateau in the Amazon, where dinosaurs still roam the Earth.",
    "Harry O. Hoyt • First National",
  ),
  title(
    "phantom",
    "The Phantom of the Opera",
    1925,
    "Horror, Drama, Classics",
    "An unseen admirer guides a singer to stardom from the catacombs beneath the Paris Opera House.",
    "Rupert Julian • Universal Pictures",
  ),
  title(
    "caligari",
    "The Cabinet of Dr. Caligari",
    1920,
    "Horror, Mystery, Classics",
    "A sinister carnival showman arrives in a German village with a sleepwalker who seems able to predict the future.",
    "Robert Wiene • Decla-Bioscop",
  ),
  title(
    "felix",
    "Felix the Cat",
    1925,
    "Comedy, Animation, Classics",
    "Follow a resourceful black cat through a collection of early animated adventures on Earth and beyond.",
    "Pat Sullivan Cartoons • Otto Messmer",
    ["Kept on Walking", "Gets His Fill", "Astronomeous"],
  ),
];
export const byId = Object.fromEntries(films.map((f) => [f.id, f])) as Record<
  Id,
  Film
>;
export const selection = (ids: Id[]) => ids.map((k) => byId[k]);
export function runtime(s: number) {
  const m = Math.max(1, Math.round(s / 60));
  return m < 60
    ? m + "m"
    : Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "");
}
export const art = (f: Film) => "/art/" + f.id + ".webp";
export const cover = (f: Film) => "/art/" + f.id + "-hero.webp";
export function rights(ep: Episode) {
  const label = ep.rights[0];
  const url = label.startsWith("CC BY")
    ? "https://creativecommons.org/licenses/" +
      (label.includes("SA") ? "by-sa" : "by") +
      "/" +
      label.split(" ").at(-1) +
      "/"
    : ep.page;
  return { label, url };
}
export const searchable = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
export function match(f: Film, query: string) {
  return [
    f.title,
    f.credit,
    ...f.episodes,
    ...f.genres,
    f.year.toString(),
    f.series ? "series" : "movie",
  ].some((text) => searchable(text).includes(searchable(query)));
}
