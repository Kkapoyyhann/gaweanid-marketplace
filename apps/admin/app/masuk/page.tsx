import { Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

/**
 * Login notice for the admin app. Admins authenticate via the main web app
 * (shared Supabase session). This page is the redirect target for the panel
 * guard when there is no admin session.
 */
export default function AdminLoginNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Akses Admin Diperlukan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            Anda harus masuk sebagai admin untuk mengakses panel ini. Silakan masuk melalui
            aplikasi utama GaweanID dengan akun admin, lalu buka kembali panel ini.
          </p>
          <p>
            Jika Anda sudah masuk namun tetap melihat halaman ini, akun Anda bukan admin.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
