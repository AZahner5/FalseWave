export type LyricVideo = {
  title: string;
  group: "Single" | "Slip Away";
  id: string;
  url: string;
};

export const lyricVideos: LyricVideo[] = [
  { title: "Monsters", group: "Single", id: "wd3QZ6xgJo8", url: "https://youtu.be/wd3QZ6xgJo8" },
  { title: "Snowfall", group: "Single", id: "quVqb0VMhI8", url: "https://youtu.be/quVqb0VMhI8" },
  { title: "White Dark", group: "Single", id: "HterUOk1swQ", url: "https://youtu.be/HterUOk1swQ" },
  { title: "Shades of Blue", group: "Single", id: "3h0qIAnE8SU", url: "https://youtu.be/3h0qIAnE8SU" },
  { title: "Second Degree", group: "Slip Away", id: "EzlkTAbVWb4", url: "https://youtu.be/EzlkTAbVWb4" },
  { title: "Morning", group: "Slip Away", id: "eSvNBPBCsGI", url: "https://youtu.be/eSvNBPBCsGI" },
  { title: "Thin Fault", group: "Slip Away", id: "q8-pM-EeYJo", url: "https://youtu.be/q8-pM-EeYJo" },
  { title: "Venom", group: "Slip Away", id: "hCNlhHMM8eQ", url: "https://youtu.be/hCNlhHMM8eQ" },
  { title: "Changing", group: "Slip Away", id: "sUiYAXt1Drw", url: "https://youtu.be/sUiYAXt1Drw" },
  { title: "Slip Away", group: "Slip Away", id: "U5e-bcxV3dc", url: "https://youtu.be/U5e-bcxV3dc" },
];

export function embedSrc(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function videoByTitle(title: string): LyricVideo | undefined {
  return lyricVideos.find((video) => video.title === title);
}
