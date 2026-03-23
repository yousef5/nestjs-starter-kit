import type { PureAbility } from '@casl/ability';

export type Subjects = 'User' | 'Post' | 'all';
export type Actions = 'manage' | 'create' | 'read' | 'update' | 'delete';
export type AppAbility = PureAbility<[Actions, Subjects]>;

export interface IPolicyHandler {
  handle(ability: AppAbility): boolean;
}

export type PolicyHandlerCallback = (ability: AppAbility) => boolean;
export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
