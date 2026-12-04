import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { StaffModule } from '../staff/staff.module';
import { SignInController } from './sign-in.controller';
import { SignInService } from './sign-in.service';

/** The one sign-in for customers and staff (`POST /auth/sessions`). */
@Module({
  imports: [CustomersModule, StaffModule],
  controllers: [SignInController],
  providers: [SignInService],
})
export class SignInModule {}
