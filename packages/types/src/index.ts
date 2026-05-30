/**
 * @gaweanid/types — canonical home for shared Zod schemas + DTOs.
 *
 * Anything that crosses the package boundary (frontend ↔ API ↔ database) must be
 * declared here so both sides agree on the shape and validation rules.
 */
export * from './auth';
export * from './user';
export * from './category';
export * from './job';
export * from './matching';
export * from './review';
export * from './common';
