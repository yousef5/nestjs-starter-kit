export interface PaginationMeta {
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CursorPaginatedResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export async function paginateWithOffset<T>(
  model: {
    findMany: (args: any) => Promise<T[]>;
    count: (args: any) => Promise<number>;
  },
  where: Record<string, any> = {},
  page: number = 1,
  perPage: number = 20,
  options?: {
    orderBy?: Record<string, any> | Record<string, any>[];
    select?: Record<string, any>;
    include?: Record<string, any>;
  },
): Promise<PaginatedResult<T>> {
  const safePage = Math.max(1, page);
  const safePerPage = Math.max(1, Math.min(100, perPage));
  const skip = (safePage - 1) * safePerPage;

  const findManyArgs: Record<string, any> = {
    where,
    skip,
    take: safePerPage,
  };

  if (options?.orderBy) findManyArgs.orderBy = options.orderBy;
  if (options?.select) findManyArgs.select = options.select;
  if (options?.include) findManyArgs.include = options.include;

  const [data, total] = await Promise.all([
    model.findMany(findManyArgs),
    model.count({ where }),
  ]);

  const totalPages = Math.ceil(total / safePerPage);

  return {
    data,
    meta: {
      total,
      page: safePage,
      perPage: safePerPage,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
}

export async function paginateWithCursor<T extends { id: string }>(
  model: {
    findMany: (args: any) => Promise<T[]>;
  },
  where: Record<string, any> = {},
  cursor: string | undefined,
  take: number = 20,
  options?: {
    orderBy?: Record<string, any> | Record<string, any>[];
    select?: Record<string, any>;
    include?: Record<string, any>;
  },
): Promise<CursorPaginatedResult<T>> {
  const safeTake = Math.max(1, Math.min(100, take));

  const findManyArgs: Record<string, any> = {
    where,
    take: safeTake + 1,
  };

  if (cursor) {
    findManyArgs.cursor = { id: cursor };
    findManyArgs.skip = 1;
  }

  if (options?.orderBy) findManyArgs.orderBy = options.orderBy;
  if (options?.select) findManyArgs.select = options.select;
  if (options?.include) findManyArgs.include = options.include;

  const results = await model.findMany(findManyArgs);
  const hasMore = results.length > safeTake;
  const data = hasMore ? results.slice(0, safeTake) : results;
  const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;

  return { data, nextCursor, hasMore };
}
