/**
 * World starter set: 10 popular home-cooked dishes from each of China, Japan,
 * Korea, the USA, Italy and France (60 dishes, one starter recipe each).
 *
 * Recipe text is written for TwistDish (CC BY-NC-SA like other recipes here);
 * it follows common home practice and is NOT yet cook-tested, so every
 * recipe starts in "Needs cooks". Why each dish was picked: SOURCES.md.
 * Photos come from Wikimedia Commons under open licences; credits live in
 * photos.json and are stored on the dish row.
 */
import china from "./china.json";
import france from "./france.json";
import italy from "./italy.json";
import japan from "./japan.json";
import korea from "./korea.json";
import photos from "./photos.json";
import usa from "./usa.json";

export type WorldRecipe = {
  title: string;
  summary: string;
  servings: number;
  minutes: number;
  difficulty: number;
  tags: string[];
  /** One ingredient per line, "qty unit name, note" like the editor expects. */
  ingredients: string;
  steps: string[];
};

export type WorldDish = {
  slug: string;
  name: string;
  local_name?: string;
  country: "CN" | "JP" | "KR" | "US" | "IT" | "FR";
  category: string;
  description: string;
  recipe: WorldRecipe;
};

export type WorldPhoto = {
  file: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
};

export const worldDishes = [...china, ...japan, ...korea, ...usa, ...italy, ...france] as WorldDish[];
export const worldPhotos = photos as Record<string, WorldPhoto>;

export function photoCredit(p: WorldPhoto) {
  return `Photo: ${p.author} · ${p.license} · ${p.source}`;
}
