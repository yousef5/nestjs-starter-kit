import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NotificationResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  userId: string;

  @ApiProperty({ example: 'INFO' })
  type: string;

  @ApiProperty({ example: 'New post published' })
  title: string;

  @ApiPropertyOptional({ example: 'John Doe published "Getting Started with NestJS"' })
  body: string | null;

  @ApiPropertyOptional({ example: { postId: 'abc-123' } })
  data: Record<string, any> | null;

  @ApiPropertyOptional({ example: '2026-03-23T10:00:00.000Z' })
  readAt: Date | null;

  @ApiProperty({ example: '2026-03-23T10:00:00.000Z' })
  createdAt: Date;
}
