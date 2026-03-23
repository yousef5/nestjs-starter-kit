import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PostStatus } from '@prisma/client';

export class PostAuthorDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg' })
  avatar?: string | null;
}

export class PostResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'Getting Started with NestJS' })
  title: string;

  @ApiProperty({ example: 'getting-started-with-nestjs' })
  slug: string;

  @ApiProperty({ example: 'This is a comprehensive guide...' })
  content: string;

  @ApiPropertyOptional({ example: 'A quick intro to NestJS' })
  excerpt: string | null;

  @ApiProperty({ enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'], example: 'PUBLISHED' })
  status: PostStatus;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  authorId: string;

  @ApiProperty({ type: PostAuthorDto })
  author: PostAuthorDto;

  @ApiPropertyOptional({ example: '2026-03-23T10:00:00.000Z' })
  publishedAt: Date | null;

  @ApiProperty({ example: '2026-03-23T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-03-23T10:00:00.000Z' })
  updatedAt: Date;
}
