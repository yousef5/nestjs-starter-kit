import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';

const SOFT_DELETE_MODELS = new Set<Prisma.ModelName>(['User', 'Post']);

function lowerFirst(str: string): string {
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function addSoftDeleteFilter(model: string, args: any): void {
  if (SOFT_DELETE_MODELS.has(model as Prisma.ModelName)) {
    args.where = args.where ?? {};
    if (args.where.deletedAt === undefined) {
      args.where.deletedAt = null;
    }
  }
}

function createExtendedClient() {
  const base = new PrismaClient({
    log: [
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

  return base.$extends({
    query: {
      $allModels: {
        async delete({ model, args, query }: any) {
          if (SOFT_DELETE_MODELS.has(model as Prisma.ModelName)) {
            return (base as any)[lowerFirst(model)].update({
              where: args.where,
              data: { deletedAt: new Date() },
            });
          }
          return query(args);
        },

        async deleteMany({ model, args, query }: any) {
          if (SOFT_DELETE_MODELS.has(model as Prisma.ModelName)) {
            return (base as any)[lowerFirst(model)].updateMany({
              where: args.where,
              data: { deletedAt: new Date() },
            });
          }
          return query(args);
        },

        async findFirst({ model, args, query }: any) {
          addSoftDeleteFilter(model, args);
          return query(args);
        },

        async findMany({ model, args, query }: any) {
          addSoftDeleteFilter(model, args);
          return query(args);
        },

        async findUnique({ model, args, query }: any) {
          if (SOFT_DELETE_MODELS.has(model as Prisma.ModelName)) {
            addSoftDeleteFilter(model, args);
            return (base as any)[lowerFirst(model)].findFirst({
              where: args.where,
              include: args.include,
              select: args.select,
            });
          }
          return query(args);
        },

        async count({ model, args, query }: any) {
          addSoftDeleteFilter(model, args);
          return query(args);
        },
      },
    },
  });
}

export type ExtendedPrismaClient = ReturnType<typeof createExtendedClient>;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly _client: ExtendedPrismaClient;

  constructor() {
    this._client = createExtendedClient();
  }

  get client(): ExtendedPrismaClient {
    return this._client;
  }

  async onModuleInit(): Promise<void> {
    await this._client.$connect();
    this.logger.log('Database connection established');
  }

  async onModuleDestroy(): Promise<void> {
    await this._client.$disconnect();
    this.logger.log('Database connection closed');
  }

  async executeInTransaction<T>(
    fn: (prisma: any) => Promise<T>,
    options?: {
      maxWait?: number;
      timeout?: number;
      isolationLevel?: Prisma.TransactionIsolationLevel;
    },
  ): Promise<T> {
    return this._client.$transaction(fn as any, {
      maxWait: options?.maxWait ?? 5000,
      timeout: options?.timeout ?? 10000,
      isolationLevel: options?.isolationLevel,
    }) as Promise<T>;
  }
}
