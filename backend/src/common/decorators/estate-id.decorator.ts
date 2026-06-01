import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const EstateId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    return ctx.switchToHttp().getRequest().estateId;
  },
);
