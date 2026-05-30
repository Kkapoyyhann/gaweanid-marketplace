import { Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

/**
 * Phase 0 placeholder admin shell. The real admin UI is built in T24.
 */
export default function AdminHomePage(): React.ReactElement {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <header className="max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          GaweanID Admin — Phase 0
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Admin Shell</h1>
        <p className="mt-4 text-base text-muted-foreground">
          Halaman ini adalah placeholder Phase 0. Implementasi penuh admin panel ada di task T24.
        </p>
      </header>

      <Card className="mt-8 w-full max-w-md">
        <CardHeader>
          <CardTitle>Status</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Monorepo dan tooling siap dipakai. Database schema (T5) dan auth (T9) belum
          dikoneksikan.
        </CardContent>
      </Card>
    </main>
  );
}
