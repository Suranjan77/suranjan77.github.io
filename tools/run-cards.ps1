<#
  Runs the local build agent through docs/build/QUEUE.md, one card per fresh opencode session.

  For the first card marked "todo":
    - if its owner is not "qwen" (the lead's work or a review stop), stop;
    - start opencode on that card;
    - require the agent's report to say "STATUS: done";
    - run the card's CHECK command again;
    - mark the card done in the queue and commit the card's files, the report and the queue.
  Any failure stops the run, leaving the tree as it is for the lead to look at.

  Usage (from the repository root):
    powershell -ExecutionPolicy Bypass -File tools/run-cards.ps1 -Model "<opencode provider/model id>"
    add -One to run a single card.
#>
param(
  [Parameter(Mandatory = $true)][string]$Model,
  [switch]$One
)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$dir = "docs/build"
$queue = "$dir/QUEUE.md"
$utf8 = New-Object System.Text.UTF8Encoding $false

function Get-Rows {
  foreach ($line in [System.IO.File]::ReadAllLines((Join-Path $root $queue), $utf8)) {
    if ($line -match '^\|\s*[A-Z]+\d+[a-z]?\s*\|') {
      $c = $line.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() }
      [pscustomobject]@{ Id = $c[0]; Owner = $c[1]; Status = $c[2]; Card = $c[3].Trim('`'); Line = $line }
    }
  }
}

while ($true) {
  $row = Get-Rows | Where-Object { $_.Status -eq 'todo' } | Select-Object -First 1
  if (-not $row) { Write-Host "The queue is finished."; break }
  if ($row.Owner -ne 'qwen') { Write-Host "Stopped at $($row.Id): it belongs to $($row.Owner)."; break }

  $cardPath = "$dir/$($row.Card)"
  if (-not (Test-Path $cardPath)) { Write-Host "Stopped: card file $cardPath is missing."; exit 1 }
  $card = [System.IO.File]::ReadAllText((Join-Path $root $cardPath), $utf8)
  $check = ([regex]::Match($card, '(?m)^CHECK:\s*(.+?)\s*$')).Groups[1].Value
  $commit = ([regex]::Match($card, '(?m)^COMMIT:\s*(.+?)\s*$')).Groups[1].Value
  $files = @([regex]::Matches($card, '(?m)^- (?:Create|Modify|Delete): `([^`]+)`') | ForEach-Object { $_.Groups[1].Value })
  if (-not $check -or -not $commit -or $files.Count -eq 0) { Write-Host "Stopped: card $($row.Id) lacks CHECK, COMMIT or Files."; exit 1 }

  $report = "$dir/reports/$($row.Id).md"
  if (Test-Path $report) { Remove-Item $report }
  Write-Host "=== $($row.Id): $($row.Card)"
  $prompt = "Read $dir/RULES.md, then do card $($row.Id) in $cardPath. Do nothing else. Write your report to $report."
  & opencode run -m $Model $prompt

  if (-not (Test-Path $report) -or -not (Select-String -Path $report -Pattern '^STATUS:\s*done' -Quiet)) {
    Write-Host "Stopped: $($row.Id) did not report done. See $report."; exit 1
  }
  cmd /c $check
  if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: the check for $($row.Id) failed: $check"; exit 1 }

  $text = [System.IO.File]::ReadAllText((Join-Path $root $queue), $utf8)
  $done = $row.Line -replace '\|\s*todo\s*\|', '| done |'
  [System.IO.File]::WriteAllText((Join-Path $root $queue), $text.Replace($row.Line, $done), $utf8)

  git add -A -- $files $report $queue
  git commit -m $commit -m "Built by the local agent from card $($row.Id)."
  if ($LASTEXITCODE -ne 0) { Write-Host "Stopped: the commit for $($row.Id) failed."; exit 1 }
  if ($One) { break }
}
