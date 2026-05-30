import { z } from 'zod';
import { IndonesianPhoneSchema, UserRoleSchema } from './user';

export const EmailSchema = z.string().email('Email tidak valid');

export const PasswordSchema = z
  .string()
  .min(8, 'Sandi minimal 8 karakter')
  .max(128, 'Sandi terlalu panjang');

export const LoginInputSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('email'), email: EmailSchema, password: PasswordSchema }),
  z.object({ method: z.literal('phone'), phone: IndonesianPhoneSchema }),
]);
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const VerifyOtpInputSchema = z.object({
  phone: IndonesianPhoneSchema,
  token: z.string().length(6, 'Kode OTP harus 6 digit'),
});
export type VerifyOtpInput = z.infer<typeof VerifyOtpInputSchema>;

export const RegisterInputSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  full_name: z.string().min(2).max(120),
  phone: IndonesianPhoneSchema.optional(),
  role: UserRoleSchema.exclude(['ADMIN']),
});
export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export type AuthResponse =
  | { ok: true; user_id: string; role: 'CLIENT' | 'WORKER' | 'ADMIN' }
  | { ok: false; error: string };
