import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateNotificationDto {
  @ApiProperty({
    description: 'User ID to send the notification to',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsNotEmpty()
  @IsString()
  userId: string;

  @ApiProperty({
    description: 'Notification type (INFO, SUCCESS, WARNING, SYSTEM)',
    example: 'INFO',
  })
  @IsNotEmpty()
  @IsString()
  type: string;

  @ApiProperty({
    description: 'Notification title',
    example: 'New post published',
  })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiPropertyOptional({
    description: 'Notification body text',
    example: 'John Doe published a new post: "Getting Started with NestJS"',
  })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiPropertyOptional({
    description: 'Additional JSON data',
    example: { postId: 'abc-123', action: 'view' },
  })
  @IsOptional()
  @IsObject()
  data?: Record<string, any>;
}
