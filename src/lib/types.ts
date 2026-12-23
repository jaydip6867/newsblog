import type { Block } from "./content";

export type PostStatus = "draft" | "pending" | "published" | "rejected";
export type Role = "admin" | "writer";

export type CategoryItem = {
  id: number;
  name: string;
  slug: string;
  description: string;
  parentId: number | null;
};

export type TagItem = { id: number; name: string; slug: string };

export type AuthorItem = {
  id: number;
  username: string;
  email?: string;
  name: string;
  avatar: string | null;
  bio: string | null;
  role?: Role;
  status?: string;
  emailVerified?: boolean;
  title?: string;
  website: string | null;
  twitter: string | null;
  linkedin: string | null;
  instagram?: string | null;
  facebook?: string | null;
};

export type PostCard = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  image: string | null;
  imageAlt: string | null;
  imageCaption: string | null;
  status: PostStatus;
  feedback: string | null;
  featured: boolean;
  views: number;
  readingTime: number;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
  updatedAt: string;
  author: AuthorItem;
  category: CategoryItem;
  parentCategory: CategoryItem | null;
};

export type CommentItem = {
  id: number;
  name: string;
  body: string;
  createdAt: string;
};

export type PostDetail = PostCard & {
  content: Block[];
  tags: TagItem[];
  comments: CommentItem[];
  wordCount: number;
};

export type UserListItem = AuthorItem & {
  postCount: number;
  createdAt: string;
};

export type MediaItem = {
  id: number;
  ownerId?: number | null;
  uploaderName?: string | null;
  url: string;
  alt: string;
  caption: string | null;
  width: number;
  height: number;
  format: string;
  status?: "active" | "inactive";
  createdAt: string;
};

export type MessageItem = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type PageItem = {
  slug: string;
  title: string;
  description: string;
  content: Block[];
  updatedAt: string;
};

export type ScheduledSlot = {
  postId: number;
  startAt: string | null;
  endAt: string | null;
  timeless: boolean;
};

export type SiteCuration = {
  hero: ScheduledSlot | null;
  categories: Record<string, ScheduledSlot[]>;
  homeCategoryOrder: number[];
  updatedAt?: string;
};

export type NotificationEvent = {
  id: string;
  audience: "admin" | "writer" | "all";
  userId?: number | null;
  type: string;
  title: string;
  description: string;
  href: string;
  tone: "blue" | "amber" | "emerald" | "red";
  createdAt: string;
};

export type Catalog = {
  users: UserListItem[];
  categories: CategoryItem[];
  tags: TagItem[];
  posts: PostDetail[];
  media: MediaItem[];
  messages: MessageItem[];
  pages: PageItem[];
  settings: Record<string, string>;
  notifications?: NotificationEvent[];
};

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: "Draft",
  pending: "Pending Review",
  published: "Published",
  rejected: "Rejected",
};
