import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ResponseMetaDto {
  @ApiProperty({ example: '2026-03-23T12:00:00.000Z' })
  timestamp: string;

  @ApiPropertyOptional({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  requestId?: string;
}

export class ApiResponseDto<T> {
  @ApiProperty()
  data: T;

  @ApiProperty({ type: ResponseMetaDto })
  meta: ResponseMetaDto;

  constructor(data: T, meta: ResponseMetaDto) {
    this.data = data;
    this.meta = meta;
  }
}

export class ApiErrorDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'ERR_2001' })
  errorCode: string;

  @ApiProperty({ example: 'Validation failed' })
  message: string;

  @ApiPropertyOptional({
    example: [{ field: 'email', message: 'must be a valid email' }],
  })
  errors?: Array<{ field: string; message: string }>;

  @ApiProperty({ type: ResponseMetaDto })
  meta: ResponseMetaDto;
}
