import {
  AbilityBuilder,
  createMongoAbility,
  MongoAbility,
} from '@casl/ability';
import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { UserPayload } from '../../common/types/index.js';
import type { Actions, Subjects } from './policy-handler.interface.js';

export type AppAbility = MongoAbility<[Actions, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: UserPayload): AppAbility {
    const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    switch (user.role) {
      case Role.ADMIN:
        can('manage', 'all');
        break;

      case Role.MODERATOR:
        can('read', 'all');
        can('update', 'Post');
        can('delete', 'Post');
        can('update', 'User', { id: user.id } as any);
        break;

      case Role.USER:
      default:
        can('read', 'all');
        can('create', 'Post');
        can('update', 'Post', { authorId: user.id } as any);
        can('delete', 'Post', { authorId: user.id } as any);
        can('update', 'User', { id: user.id } as any);
        break;
    }

    return build();
  }
}
