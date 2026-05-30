import { Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

/**
 * Phase 0 placeholder admin dashboard.
 * Full admin panel (stats, users, jobs, categories) is built in T24.
 */
export default function AdminHomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-3xl font-bold text-primary">GaweanID Admin</h1>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Panel Admin (Phase 0)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Kerangka panel admin siap. Dashboard statistik dan manajemen pengguna,
            pekerjaan, serta kategori akan dibangun pada T24.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
