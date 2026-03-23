import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { CHECK_POLICIES_KEY } from './decorators/check-policies.decorator.js';
import type {
  PolicyHandler,
  IPolicyHandler,
  PolicyHandlerCallback,
  AppAbility,
} from './policy-handler.interface.js';
import { ERROR_CODES } from '../../common/constants/index.js';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly caslAbilityFactory: CaslAbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policyHandlers =
      this.reflector.get<PolicyHandler[]>(CHECK_POLICIES_KEY, context.getHandler()) || [];

    if (policyHandlers.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException({
        errorCode: ERROR_CODES.INSUFFICIENT_PERMISSIONS,
        message: 'Authentication required to check policies',
      });
    }

    const ability = this.caslAbilityFactory.createForUser(user);

    const allPoliciesPassed = policyHandlers.every((handler) =>
      this.execPolicyHandler(handler, ability),
    );

    if (!allPoliciesPassed) {
      throw new ForbiddenException({
        errorCode: ERROR_CODES.INSUFFICIENT_PERMISSIONS,
        message: 'You do not have permission to perform this action',
      });
    }

    return true;
  }

  private execPolicyHandler(handler: PolicyHandler, ability: AppAbility): boolean {
    if (typeof handler === 'function') {
      return (handler as PolicyHandlerCallback)(ability);
    }
    return (handler as IPolicyHandler).handle(ability);
  }
}
