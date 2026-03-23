import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { PostStatus } from '@prisma/client';

export class CreatePostDto {
  @ApiProperty({
    description: 'Post title',
    example: 'Getting Started with NestJS',
    minLength: 3,
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  title: string;

  @ApiProperty({
    description: 'Post content (supports Markdown)',
    example: 'This is a comprehensive guide to building APIs with NestJS...',
    minLength: 10,
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(10)
  content: string;

  @ApiPropertyOptional({
    description: 'Short excerpt/summary of the post',
    example: 'A quick introduction to building production-ready APIs with NestJS.',
  })
  @IsOptional()
  @IsString()
  excerpt?: string;

  @ApiPropertyOptional({
    description: 'Post status',
    enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
    default: 'DRAFT',
    example: 'DRAFT',
  })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus = PostStatus.DRAFT;
}
