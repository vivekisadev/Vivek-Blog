import type { TitleHighlight } from "@/lib/title-highlights";

export interface Post {
  id: string;
  slug: string;
  title: string;
  titleHighlights?: TitleHighlight[];
  date: string;
  excerpt?: string;
  tags?: string[];
  readingTime?: number;
}

export interface PostMeta {
  slug: string;
  title: string;
  titleHighlights?: TitleHighlight[];
  date: string;
  excerpt?: string;
  coverImage?: string;
  tags: string[];
  rawTags?: string[];
  readingTime?: number;
}

export interface NoteMeta {
  id: string;
  date: string;
  content: string;
}

export interface PostsData {
  posts: Post[];
  total: number;
  totalPages: number;
}

export interface PostsByYear {
  [year: string]: Post[];
}