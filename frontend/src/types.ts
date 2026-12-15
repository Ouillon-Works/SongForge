export interface SongLine {
  text: string;
  chord: string;
  syllables: string[];
}

export interface SongSection {
  type: "intro" | "verse" | "chorus" | "bridge" | "outro";
  lines: SongLine[];
}

export interface SongAnalysis {
  mood: "positive" | "sad" | "nostalgic" | "energetic";
  theme: string;
  imagery: string[];
  suggested_key: string;
  suggested_bpm: number;
  suggested_style: "folk" | "pop";
}

export interface SongMusic {
  key: string;
  mode: "major" | "minor";
  bpm: number;
  style: "folk" | "pop";
}

export interface Song {
  id: string;
  title: string;
  inspiration_text: string;
  analysis: SongAnalysis | null;
  music: SongMusic;
  sections: SongSection[];
  strumming: "folk" | "ballad";
  alphatex: string | null;
  created_at: string;
}
