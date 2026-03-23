import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const user = (ctx.switchToHttp().getRequest<Request>() as any).user;
    if (!user) return null;
    return data ? user[data] : user;
  },
);
