import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PostStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto.js';
import { SortOrder } from '../../../common/enums/sort-order.enum.js';

export enum PostSortBy {
  CREATED_AT = 'createdAt',
  TITLE = 'title',
  PUBLISHED_AT = 'publishedAt',
}

export class PostQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search in title and content',
    example: 'nestjs',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by post status',
    enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
    example: 'PUBLISHED',
  })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    enum: PostSortBy,
    default: PostSortBy.CREATED_AT,
    example: 'createdAt',
  })
  @IsOptional()
  @IsEnum(PostSortBy)
  sortBy?: PostSortBy = PostSortBy.CREATED_AT;

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: SortOrder,
    default: SortOrder.DESC,
    example: 'desc',
  })
  @IsOptional()
  @IsEnum(SortOrder)
  sortOrder?: SortOrder = SortOrder.DESC;
}
