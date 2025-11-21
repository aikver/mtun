# Auth/RBAC/Multi-tenant smoke test for MTUN (PowerShell)
# Usage: powershell -ExecutionPolicy Bypass -File scripts/auth-suite-check.ps1

param(
  [string]$ApiBase = $Env:NEXT_PUBLIC_API_URL,
  [string]$SuperAdminEmail = 'super@mtun.local',
  [string]$SuperAdminPassword = 'password123',
  [string]$DeanEmail = 'dean@uthm.local',
  [string]$DataEntryEmail = 'de@utem.local',
  [string]$DefaultTestPassword = 'Password1!'
)

if (-not $ApiBase) { $ApiBase = 'http://localhost:4000/api' }
if ($ApiBase.EndsWith('/')) { $ApiBase = $ApiBase.TrimEnd('/') }
$ServerBase = if ($ApiBase.ToLower().EndsWith('/api')) { $ApiBase.Substring(0, $ApiBase.Length-4) } else { $ApiBase }

function Write-Step($msg) { Write-Host "[STEP] $msg" -ForegroundColor Cyan }
function Write-Pass($msg) { Write-Host "[PASS] $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "[FAIL] $msg" -ForegroundColor Red }

function Invoke-Api {
  param(
    [string]$Method,
    [string]$Path,
    [object]$Body = $null,
    [string]$Token = $null
  )
  $headers = @{}
  if ($Token) { $headers['Authorization'] = "Bearer $Token" }
  $uri = "$ApiBase$Path"
  try {
    if ($Body -ne $null) {
      $json = $Body | ConvertTo-Json -Depth 6
      $res = Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ContentType 'application/json' -Body $json -ErrorAction Stop
    } else {
      $res = Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ErrorAction Stop
    }
    return @{ ok = $true; status = 200; data = $res }
  } catch {
    $resp = $_.Exception.Response
    $status = if ($resp) { [int]$resp.StatusCode } else { 0 }
    $body = $null
    try { $reader = New-Object System.IO.StreamReader($resp.GetResponseStream()); $body = $reader.ReadToEnd() } catch {}
    return @{ ok = $false; status = $status; error = $body }
  }
}

function Login-User {
  param([string]$Email, [string]$Password, [string]$Tenant='')
  $payload = @{ email=$Email; password=$Password }
  if ($Tenant) { $payload['tenant'] = $Tenant }
  $r = Invoke-Api -Method Post -Path '/auth/login' -Body $payload
  if ($r.ok) { return $r.data.token }
  return $null
}

function Ensure-University {
  param([string]$ShortCode, [string]$Name, [string]$Token)
  $list = Invoke-Api -Method Get -Path '/universities' -Token $Token
  if (-not $list.ok) { return $null }
  $found = @($list.data | Where-Object { $_.shortCode -eq $ShortCode -or $_.name -eq $Name })
  if ($found.Count -gt 0) { return $found[0] }
  $created = Invoke-Api -Method Post -Path '/universities' -Token $Token -Body @{ name=$Name; shortCode=$ShortCode }
  if ($created.ok) { return $created.data }
  return $null
}

function Ensure-User {
  param([string]$Email,[string]$Role,[string]$UniversityId,[string]$DesiredPassword,[string]$Token)
  $users = Invoke-Api -Method Get -Path '/users' -Token $Token
  if (-not $users.ok) { return $null }
  $u = @($users.data | Where-Object { $_.email -eq $Email })
  if ($u.Count -eq 0) {
    $created = Invoke-Api -Method Post -Path '/users' -Token $Token -Body @{ email=$Email; password=$DesiredPassword; role=$Role; universityId=$UniversityId }
    if ($created.ok) { return $created.data }
    return $null
  } else {
    # reset password to desired
    $id = $u[0].id
    [void](Invoke-Api -Method Put -Path "/users/$id" -Token $Token -Body @{ password=$DesiredPassword; role=$Role; status='ACTIVE' })
    return $u[0]
  }
}

# 1) Health
Write-Step "Backend health"
try {
  $healthRaw = Invoke-RestMethod -Method Get -Uri ("$ServerBase/health") -ErrorAction Stop
  if ($healthRaw.status -eq 'ok') { Write-Pass "Health OK" } else { Write-Fail "Health returned unexpected payload"; return }
} catch { Write-Fail "Health check failed"; return }

# 2) SUPER_ADMIN login
Write-Step "Login as SUPER_ADMIN ($SuperAdminEmail)"
$SA_TOKEN = Login-User -Email $SuperAdminEmail -Password $SuperAdminPassword
if (-not $SA_TOKEN) { Write-Fail "Cannot login as SUPER_ADMIN. Ensure seed ran or credentials are correct."; return } else { Write-Pass "SUPER_ADMIN login OK" }

# 3) Ensure tenants UTHM, UTeM
Write-Step "Ensure tenants UTHM & UTeM"
$uthm = Ensure-University -ShortCode 'UTHM' -Name 'UTHM' -Token $SA_TOKEN
$utem = Ensure-University -ShortCode 'UTeM' -Name 'UTeM' -Token $SA_TOKEN
if ($uthm -and $utem) { Write-Pass "Tenants present: UTHM=$($uthm.id), UTeM=$($utem.id)" } else { Write-Fail "Failed to create/find tenants"; return }

# 4) Ensure users (Dean UTHM, DE UTeM)
Write-Step "Ensure Dean (UTHM) and Data Entry (UTeM) users"
$dean = Ensure-User -Email $DeanEmail -Role 'DEAN' -UniversityId $uthm.id -DesiredPassword $DefaultTestPassword -Token $SA_TOKEN
$de = Ensure-User -Email $DataEntryEmail -Role 'DATA_ENTRY' -UniversityId $utem.id -DesiredPassword $DefaultTestPassword -Token $SA_TOKEN
if ($dean -and $de) { Write-Pass "Users ready" } else { Write-Fail "Failed to create/ensure users"; return }

# 5) Tenant-aware logins
Write-Step "Login Dean@UTHM with tenant=UTHM"
$DEAN_TOKEN = Login-User -Email $DeanEmail -Password $DefaultTestPassword -Tenant 'UTHM'
if ($DEAN_TOKEN) { Write-Pass "Dean login OK" } else { Write-Fail "Dean login failed"; return }

Write-Step "Login DE@UTeM with tenant=UTeM"
$DE_TOKEN = Login-User -Email $DataEntryEmail -Password $DefaultTestPassword -Tenant 'UTeM'
if ($DE_TOKEN) { Write-Pass "Data Entry login OK" } else { Write-Fail "Data Entry login failed"; return }

Write-Step "Negative tenant check (Dean@UTHM -> tenant=UTeM)"
$neg = Invoke-Api -Method Post -Path '/auth/login' -Body @{ email=$DeanEmail; password=$DefaultTestPassword; tenant='UTeM' }
if (-not $neg.ok -and $neg.status -eq 403) { Write-Pass "Denied as expected" } else { Write-Fail "Expected 403 but got $($neg.status)" }

# 6) RBAC checks
Write-Step "RBAC: SA overview & reports"
$ov = Invoke-Api -Method Get -Path '/admin/overview' -Token $SA_TOKEN
$ubr = Invoke-Api -Method Get -Path '/reports/users-by-role' -Token $SA_TOKEN
if ($ov.ok -and $ubr.ok) { Write-Pass "SA can access overview + users-by-role" } else { Write-Fail "SA RBAC check failed" }

Write-Step "RBAC: Dean cannot access /admin/overview"
$denied = Invoke-Api -Method Get -Path '/admin/overview' -Token $DEAN_TOKEN
if (-not $denied.ok -and $denied.status -eq 403) { Write-Pass "Dean denied as expected" } else { Write-Fail "Dean should be 403, got $($denied.status)" }

Write-Step "Dean can create industry under UTHM"
$indDean = Invoke-Api -Method Post -Path '/industries' -Token $DEAN_TOKEN -Body @{ name='UTHM Industry (auto)' }
if ($indDean.ok -or $indDean.status -eq 201) { Write-Pass "Dean created industry" } else { Write-Fail "Dean failed to create industry ($($indDean.status))" }

Write-Step "Data Entry can create industry under UTeM"
$indDe = Invoke-Api -Method Post -Path '/industries' -Token $DE_TOKEN -Body @{ name='UTeM Industry (auto)' }
if ($indDe.ok -or $indDe.status -eq 201) { Write-Pass "Data Entry created industry" } else { Write-Fail "Data Entry failed to create industry ($($indDe.status))" }

# 7) Accept Invite flow
Write-Step "Accept Invite flow (create invite, fetch token, accept, login)"
$inviteEmail = "invited.de+" + [DateTime]::UtcNow.ToString('yyyyMMddHHmmss') + "@uthm.local"
$inv = Invoke-Api -Method Post -Path '/users/invite' -Token $SA_TOKEN -Body @{ email=$inviteEmail; role='DATA_ENTRY'; universityId=$uthm.id }
if (-not $inv.ok) { Write-Fail "Invite creation failed ($($inv.status))"; Write-Host "All checks completed (with failures)." -ForegroundColor Yellow; exit }
$tokRes = Invoke-Api -Method Get -Path ("/users/invite-token?email=" + [uri]::EscapeDataString($inviteEmail)) -Token $SA_TOKEN
if (-not $tokRes.ok) { Write-Fail "Failed to fetch invite token ($($tokRes.status))"; Write-Host "All checks completed (with failures)." -ForegroundColor Yellow; exit }
$inviteToken = $tokRes.data.token
$acc = Invoke-Api -Method Post -Path '/auth/accept-invite' -Body @{ token=$inviteToken; password=$DefaultTestPassword; otp='' }
if (-not $acc.ok) { Write-Fail "Accept invite failed ($($acc.status)) -> $($acc.error)" } else { Write-Pass "Accept invite OK" }
$invLogin = Login-User -Email $inviteEmail -Password $DefaultTestPassword -Tenant 'UTHM'
if ($invLogin) { Write-Pass "Invited user can login" } else { Write-Fail "Invited user failed to login" }

Write-Host "`nAll checks completed." -ForegroundColor Yellow
