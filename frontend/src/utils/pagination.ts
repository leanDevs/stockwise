export const PAGE_SIZE = 10;

export const paginateItems = <T,>(items: T[], page: number, pageSize = PAGE_SIZE) =>
  items.slice((page - 1) * pageSize, page * pageSize);

export const clampPage = (page: number, totalItems: number, pageSize = PAGE_SIZE) =>
  Math.min(Math.max(1, page), Math.max(1, Math.ceil(totalItems / pageSize)));
