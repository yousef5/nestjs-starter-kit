declare namespace Express {
  interface Request {
    requestId?: string;
    user?: {
      id: string;
      email: string;
      name: string;
      role: string;
    };
  }
}
