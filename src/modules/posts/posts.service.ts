import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service.js';
import { paginateWithOffset, type PaginatedResult } from '../../database/pagination.helper.js';
import { generateUniqueSlug } from '../../common/utils/slug.util.js';
import type { UserPayload } from '../../common/types/user-payload.type.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostQueryDto } from './dto/post-query.dto.js';
import type { Post, Prisma } from '@prisma/client';

const AUTHOR_SELECT = {
  id: true,
  email: true,
  name: true,
  avatar: true,
} as const;

const POST_INCLUDE = {
  author: { select: AUTHOR_SELECT },
} as const;

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreatePostDto, user: UserPayload): Promise<Post> {
    const slug = await this.makeUniqueSlug(dto.title);

    const post = await this.prisma.client.post.create({
      data: {
        title: dto.title,
        slug,
        content: dto.content,
        excerpt: dto.excerpt,
        status: dto.status ?? 'DRAFT',
        authorId: user.id,
        publishedAt: dto.status === 'PUBLISHED' ? new Date() : undefined,
      },
      include: POST_INCLUDE,
    });

    this.eventEmitter.emit('post.created', {
      postId: post.id,
      title: post.title,
      authorId: user.id,
      authorName: user.name,
    });

    this.logger.log(`Post created: ${post.id} by user ${user.id}`);
    return post;
  }

  async findAll(query: PostQueryDto): Promise<PaginatedResult<Post>> {
    const where: Prisma.PostWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { content: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.PostOrderByWithRelationInput = {
      [query.sortBy || 'createdAt']: query.sortOrder || 'desc',
    };

    return paginateWithOffset<Post>(
      this.prisma.client.post as any,
      where,
      query.page,
      query.perPage,
      { orderBy, include: POST_INCLUDE },
    );
  }

  async findOne(id: string): Promise<Post> {
    const post = await this.prisma.client.post.findFirst({
      where: { id },
      include: POST_INCLUDE,
    });

    if (!post) {
      throw new NotFoundException(`Post with ID "${id}" not found`);
    }

    return post;
  }

  async findBySlug(slug: string): Promise<Post> {
    const post = await this.prisma.client.post.findFirst({
      where: { slug },
      include: POST_INCLUDE,
    });

    if (!post) {
      throw new NotFoundException(`Post with slug "${slug}" not found`);
    }

    return post;
  }

  async update(id: string, dto: UpdatePostDto, user: UserPayload): Promise<Post> {
    const existing = await this.findOne(id);
    this.assertOwnershipOrAdmin(existing, user);

    const data: Prisma.PostUpdateInput = { ...dto };

    if (dto.title && dto.title !== existing.title) {
      data.slug = await this.makeUniqueSlug(dto.title, id);
    }

    if (dto.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
      data.publishedAt = new Date();
    }

    const post = await this.prisma.client.post.update({
      where: { id },
      data,
      include: POST_INCLUDE,
    });

    this.logger.log(`Post updated: ${id} by user ${user.id}`);
    return post;
  }

  async remove(id: string, user: UserPayload): Promise<Post> {
    const existing = await this.findOne(id);
    this.assertOwnershipOrAdmin(existing, user);

    const post = await this.prisma.client.post.update({
      where: { id },
      data: { deletedAt: new Date() },
      include: POST_INCLUDE,
    });

    this.logger.log(`Post soft-deleted: ${id} by user ${user.id}`);
    return post;
  }

  async publish(id: string, user: UserPayload): Promise<Post> {
    const existing = await this.findOne(id);
    this.assertOwnershipOrAdmin(existing, user);

    const post = await this.prisma.client.post.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        publishedAt: existing.publishedAt ?? new Date(),
      },
      include: POST_INCLUDE,
    });

    this.eventEmitter.emit('post.published', {
      postId: post.id,
      title: post.title,
      authorId: (existing as any).author?.id ?? existing.authorId,
      authorName: (existing as any).author?.name ?? 'Unknown',
    });

    this.logger.log(`Post published: ${id} by user ${user.id}`);
    return post;
  }

  async restore(id: string, user: UserPayload): Promise<Post> {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can restore deleted posts');
    }

    const updated = await this.prisma.client.$executeRaw`
      UPDATE posts SET deleted_at = NULL, updated_at = NOW()
      WHERE id = ${id}::uuid AND deleted_at IS NOT NULL
    `;

    if (updated === 0) {
      throw new NotFoundException(`Post with ID "${id}" not found or is not deleted`);
    }

    const post = await this.prisma.client.post.findFirst({
      where: { id },
      include: POST_INCLUDE,
    });

    this.logger.log(`Post restored: ${id} by admin ${user.id}`);
    return post!;
  }

  private async makeUniqueSlug(title: string, excludeId?: string): Promise<string> {
    return generateUniqueSlug(title, async (slug) => {
      const existing = await this.prisma.client.post.findFirst({
        where: {
          slug,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      return !!existing;
    });
  }

  private assertOwnershipOrAdmin(post: Post, user: UserPayload): void {
    if (post.authorId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You do not have permission to modify this post');
    }
  }
}
