import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { TrimString } from '../../customers/dto/transforms';
import { EMAIL_MAX_LENGTH, SIGN_IN_PASSWORD_MAX_LENGTH } from '../sign-in.constants';

/** `POST /auth/sessions`: the one sign-in form, for customers (PRD C7) and staff alike. */
export class SignInRequest {
  @ApiProperty({
    type: String,
    format: 'email',
    nullable: false,
    maxLength: EMAIL_MAX_LENGTH,
    example: 'layla.hassan@example.com',
    description: 'The customer or staff email. Letter case does not matter.',
  })
  @TrimString()
  @IsString()
  @MaxLength(EMAIL_MAX_LENGTH)
  @IsEmail({}, { message: 'email must be an email address' })
  email!: string;

  @ApiProperty({
    type: String,
    format: 'password',
    nullable: false,
    minLength: 1,
    maxLength: SIGN_IN_PASSWORD_MAX_LENGTH,
    example: 'Cinema2026',
    description: 'The password as typed. The password policy is not checked here.',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(SIGN_IN_PASSWORD_MAX_LENGTH)
  password!: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    default: false,
    example: true,
    description:
      '"Remember me": the session lasts 30 days instead of 1 day. Leave it out or send `false` on a shared computer.',
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
