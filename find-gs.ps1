$root = "node_modules/.pnpm"
$files = Get-ChildItem -Recurse -File -Filter "*.d.ts" $root -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -match "postgrest-js" -and $_.Name -eq "types.d.ts" }
foreach ($f in $files) {
  Write-Output "FILE: $($f.FullName)"
}
if ($files) {
  $target = $files[0].FullName
  Write-Output "=== GenericSchema / GenericFunction ==="
  Get-Content $target | Select-String -Pattern "GenericSchema|GenericFunction|export type Database" -Context 0,5
}
