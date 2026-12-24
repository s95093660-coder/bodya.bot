/** То, чем обмениваются сервер и страница. */
import type { LinkMode, ModelId } from "./rules.ts";

export type AccountStatus = "draft" | "active" | "reauth" | "blocked";
export type PostStatus = "review" | "scheduled" | "publishing" | "published" | "failed" | "skipped";
export type ReplyStatus = "new" | "sending" | "answered" | "skipped" | "failed";

export interface Account {
  id: number;
  status: AccountStatus;
  /** Почему аккаунт остановлен, словами для человека. */
  reason: string;
  username: string;
  name: string;
  bio: string;
  avatar: string;
  color: number;
  topic: string;
  audience: string;
  tones: string[];
  facts: string;
  avoid: string;
  lang: string;
  link: string;
  linkMode: LinkMode;
  cta: string;
  times: string[];
  autopilot: boolean;
  mode: "auto" | "review";
  paused: boolean;
  rampStart: string | null;
  rampDay: number | null;
  followers: number | null;
  followersWeek: number | null;
  viewsWeek: number;
  clicksWeek: number;
  /** Просмотры за последние 7 дней по дням. */
  spark: number[];
  tokenExpires: number | null;
  connected: number | null;
}

export interface Post {
  id: number;
  accountId: number;
  status: PostStatus;
  at: number;
  day: string;
  time: string;
  source: "ai" | "me";
  topic: string;
  text: string;
  image: string;
  alt: string;
  tag: string;
  comment: string;
  commentError: string;
  permalink: string;
  error: string;
  published: number | null;
  views: number | null;
  likes: number | null;
  replies: number | null;
  reposts: number | null;
}

export interface Reply {
  id: string;
  accountId: number;
  postId: number | null;
  postText: string;
  permalink: string;
  username: string;
  text: string;
  at: number;
  status: ReplyStatus;
  draft: string;
  sent: string;
  error: string;
}

export interface State {
  demo: boolean;
  tz: string;
  today: string;
  time: string;
  now: number;
  /** Главный выключатель: когда false, ничего не выходит. */
  pilot: boolean;
  setup: { threads: boolean; claude: boolean; url: string; urlOpen: boolean; noDisk: boolean };
  counters: { review: number; failed: number; replies: number };
  next: { day: string; time: string } | null;
  spend: { month: number; budget: number; stopped: boolean };
  /** Идёт ли сейчас письмо постов автопилотом. */
  writing: boolean;
  writeError: string;
  accounts: Account[];
}

export interface SetupInfo {
  url: string;
  urlFixed: boolean;
  urlOpen: boolean;
  redirect: string;
  uninstall: string;
  remove: string;
  slash: boolean;
  appId: string;
  appFixed: boolean;
  threads: boolean;
  claude: boolean;
  claudeFixed: boolean;
  tz: string;
  model: ModelId;
  budget: number;
  aiLabel: boolean;
  spent: number;
}

export interface DayPoint { day: string; views: number; clicks: number; followers: number }
export interface Stats {
  from: string;
  to: string;
  days: DayPoint[];
  prev: DayPoint[];
  clicks: { accountId: number; clicks: number }[];
  best: Post[];
  /** Средние просмотры постов по дню недели (0 — понедельник) и двухчасовкам. */
  heat: { weekday: number; hour: number; views: number; posts: number }[];
  posts: number;
}

export interface Persona { name: string; nick: string; bio: string; avatar: string; posts: string[] }
export interface EventRow { id: number; at: number; kind: string; accountId: number | null; text: string }
export interface Written { text: string; alt: string; tag: string }
