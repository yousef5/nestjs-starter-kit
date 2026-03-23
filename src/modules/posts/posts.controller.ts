import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PostsService } from './posts.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { PostQueryDto } from './dto/post-query.dto.js';
import { PostResponseDto } from './dto/post-response.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ApiPaginated } from '../../common/decorators/api-paginated.decorator.js';
import type { UserPayload } from '../../common/types/user-payload.type.js';

@ApiTags('Posts')
@ApiBearerAuth()
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new post' })
  @ApiResponse({ status: 201, type: PostResponseDto })
  create(
    @Body() dto: CreatePostDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.postsService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List posts with pagination and filters' })
  @ApiPaginated(PostResponseDto)
  findAll(@Query() query: PostQueryDto) {
    return this.postsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a post by ID' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  @ApiResponse({ status: 404, description: 'Post not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findOne(id);
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get a post by slug' })
  @ApiParam({ name: 'slug' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  @ApiResponse({ status: 404, description: 'Post not found' })
  findBySlug(@Param('slug') slug: string) {
    return this.postsService.findBySlug(slug);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a post (author or admin)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.postsService.update(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a post (author or admin)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayload,
  ) {
    return this.postsService.remove(id, user);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a draft post (author or admin)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayload,
  ) {
    return this.postsService.publish(id, user);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore a soft-deleted post (admin only)' })
  @ApiParam({ name: 'id' })
  @ApiResponse({ status: 200, type: PostResponseDto })
  restore(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: UserPayload,
  ) {
    return this.postsService.restore(id, user);
  }
}
