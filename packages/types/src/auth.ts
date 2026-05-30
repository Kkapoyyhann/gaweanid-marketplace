import { z } from 'zod';

import { UserRoleSchema } from './user';

const passwordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter')
  .max(72, 'Kata sandi maksimal 72 karakter');

const phoneSchema = z
  .string()
  .regex(/^(\+62|62|0)[0-9]{8,13}$/, 'Nomor telepon tidak valid');

export const EmailLoginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: passwordSchema,
});
export type EmailLogin = z.infer<typeof EmailLoginSchema>;

export const PhoneLoginSchema = z.object({
  phone: phoneSchema,
});
export type PhoneLogin = z.infer<typeof PhoneLoginSchema>;

export const OtpVerifySchema = z.object({
  phone: phoneSchema,
  token: z.string().length(6, 'Kode OTP terdiri dari 6 digit'),
});
export type OtpVerify = z.infer<typeof OtpVerifySchema>;

export const RegisterSchema = z.object({
  full_name: z.string().min(2, 'Nama minimal 2 karakter').max(100),
  email: z.string().email('Email tidak valid'),
  phone: phoneSchema.optional(),
  password: passwordSchema,
  role: UserRoleSchema.exclude(['ADMIN']).default('CLIENT'),
});
export type Register = z.infer<typeof RegisterSchema>;

export interface AuthResponse {
  user_id: string;
  email: string | null;
  role: z.infer<typeof UserRoleSchema>;
}
