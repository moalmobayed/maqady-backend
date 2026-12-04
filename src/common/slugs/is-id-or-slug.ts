import { ValidateBy, type ValidationOptions } from 'class-validator';
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from './slugs.constants';

/** A positive safe-integer id, or a well-formed slug (letters any script, digits, hyphens). */
export function isIdOrSlug(value: unknown): boolean {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0;
  return (
    typeof value === 'string' &&
    value.length <= SLUG_MAX_LENGTH &&
    SLUG_PATTERN.test(value) &&
    !/^[0-9]+$/.test(value)
  );
}

/** `isIdOrSlug` as a class-validator decorator. */
export function IsIdOrSlug(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isIdOrSlug',
      validator: {
        validate: isIdOrSlug,
        defaultMessage: () => 'each value must be an id or a slug',
      },
    },
    options,
  );
}
