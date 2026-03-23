export class UserRegisteredEvent {
  static readonly event = 'user.registered';

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly name: string,
  ) {}
}

export class PostCreatedEvent {
  static readonly event = 'post.created';

  constructor(
    public readonly postId: string,
    public readonly title: string,
    public readonly authorId: string,
    public readonly authorName: string,
  ) {}
}

export class PostPublishedEvent {
  static readonly event = 'post.published';

  constructor(
    public readonly postId: string,
    public readonly title: string,
    public readonly authorId: string,
    public readonly authorName: string,
  ) {}
}
