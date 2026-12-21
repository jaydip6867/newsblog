import type { Catalog, CategoryItem, PostDetail, UserListItem } from "@/lib/types";

export function getPublishedPostsFromCatalog(catalog: Catalog): PostDetail[] {
  return catalog.posts.filter((post) => post.status === "published");
}

export function getTrendingPostsFromCatalog(catalog: Catalog, limit = 4): PostDetail[] {
  return getPublishedPostsFromCatalog(catalog)
    .slice()
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

export function getRelatedPostsFromCatalog(
  catalog: Catalog,
  post: PostDetail,
  limit = 3,
): PostDetail[] {
  return getPublishedPostsFromCatalog(catalog)
    .filter((item) => item.id !== post.id)
    .sort((a, b) => {
      const aMatch = a.category.id === post.category.id ? 2 : a.parentCategory?.id === post.parentCategory?.id ? 1 : 0;
      const bMatch = b.category.id === post.category.id ? 2 : b.parentCategory?.id === post.parentCategory?.id ? 1 : 0;
      return bMatch - aMatch || b.views - a.views;
    })
    .slice(0, limit);
}

export function getCategoryBySlugFromCatalog(catalog: Catalog, slug: string): CategoryItem | undefined {
  return catalog.categories.find((c) => c.slug === slug);
}

export function getAuthorByUsernameFromCatalog(catalog: Catalog, username: string): UserListItem | undefined {
  return catalog.users.find((u) => u.username === username);
}
