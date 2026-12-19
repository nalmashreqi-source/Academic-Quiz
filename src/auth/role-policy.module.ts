import { Module } from '@nestjs/common';
import { RolePolicy } from './role.policy.js';

@Module({
  providers: [RolePolicy],
  exports: [RolePolicy],
})
export class RolePolicyModule {}
