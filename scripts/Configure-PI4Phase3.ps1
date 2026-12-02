# PowerShell 5.1 / 7. Defaults to an offline proposal. Never changes auth or settings.
[CmdletBinding()]
param(
    [switch]$DryRun,
    [switch]$LiveRead,
    [switch]$Apply,
    [string]$GhPath = 'C:\Program Files\GitHub CLI\gh.exe',
    [string]$PlanPath = (Join-Path $PSScriptRoot '../planning/phase3/plan.json'),
    [string]$FieldMapPath = (Join-Path $PSScriptRoot '../planning/phase3/field-map.json')
)
$ErrorActionPreference = 'Stop'
if ($Apply -and $DryRun) { throw 'Choose -DryRun or -Apply, never both.' }
if ($Apply -and -not $LiveRead) { throw '-Apply requires -LiveRead and prior approval of the proposal.' }
$DryRun = -not $Apply
$plan = Get-Content -LiteralPath $PlanPath -Raw -Encoding UTF8 | ConvertFrom-Json
$map = Get-Content -LiteralPath $FieldMapPath -Raw -Encoding UTF8 | ConvertFrom-Json
$org = 'PI4-Catarina-Domingos'
$repos = @('PI4-Web','PI4-API','PI4-Database','PI4-Mobile')
if ($plan.organization -ne $org -or $plan.projectNumber -ne 1) { throw 'Unexpected destination.' }
$byId = @{}
foreach ($i in $plan.issues) {
    if ($byId.ContainsKey($i.id) -or $i.id -notmatch '^[A-Z]+-[0-9]+$') { throw "Invalid/duplicate ID: $($i.id)" }
    if ($i.repo -notin $repos -or $i.priority -notin @('P0','P1')) { throw "Invalid issue $($i.id)" }
    $a = @($plan.activities | Where-Object code -eq $i.activity)
    if ($a.Count -ne 1) { throw "Invalid activity: $($i.id)" }
    foreach ($date in @($i.start,$i.target,$a[0].start,$a[0].end)) {
        [void][datetime]::ParseExact($date,'yyyy-MM-dd',[cultureinfo]::InvariantCulture)
    }
    if ($i.start -lt $a[0].start -or $i.target -gt $a[0].end -or $i.start -gt $i.target) { throw "Dates outside activity: $($i.id)" }
    if (-not $i.title -or @($i.acceptance).Count -eq 0) { throw "Missing content: $($i.id)" }
    $byId[$i.id] = $i
}
foreach ($i in $plan.issues) {
    foreach ($dep in $i.dependencies) {
        if (-not $byId.ContainsKey($dep)) { throw "Unknown dependency: $dep" }
        # Strict temporal order also rules out dependency cycles.
        if ($byId[$dep].target -ge $i.start) { throw "Dependency not finished before start: $dep -> $($i.id)" }
    }
}

function Invoke-GhJson {
    param([string[]]$Arguments, [object]$Payload = $null, [switch]$Write)
    if ($Write -and (-not $Apply -or $DryRun)) { throw 'Write blocked by DryRun.' }
    $temp = $null
    try {
        if ($null -ne $Payload) {
            $temp = [IO.Path]::GetTempFileName()
            [IO.File]::WriteAllText($temp,($Payload | ConvertTo-Json -Depth 40),(New-Object Text.UTF8Encoding($false)))
            $Arguments += @('--input',$temp)
        }
        $previous = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try { $raw = & $GhPath @Arguments 2>$null; $exitCode = $LASTEXITCODE }
        finally { $ErrorActionPreference = $previous }
        if ($exitCode -ne 0) { throw "GitHub CLI failed ($exitCode). Stopped; no auth changes or automatic retry. Verify local access/connectivity." }
        $result = ($raw -join "`n") | ConvertFrom-Json
        if ($result.errors) { throw 'GraphQL returned errors; stopped.' }
        return $result
    } finally { if ($temp) { [IO.File]::Delete($temp) } }
}
function Read-RestList([string]$Endpoint) {
    $pages = Invoke-GhJson -Arguments @('api','--hostname','github.com','--method','GET',$Endpoint,'--paginate','--slurp')
    foreach ($page in $pages) { foreach ($entry in $page) { $entry } }
}
function Invoke-Graph([string]$Query, [hashtable]$Variables = @{}, [switch]$Write) {
    Invoke-GhJson -Arguments @('api','--hostname','github.com','graphql') -Payload @{query=$Query;variables=$Variables} -Write:$Write
}
function Read-Connection([string]$Name, [string]$Selection) {
    $cursor = $null
    do {
        $q = 'query($cursor:String){organization(login:"PI4-Catarina-Domingos"){projectV2(number:1){' + $Name + '(first:100,after:$cursor){nodes{' + $Selection + '} pageInfo{hasNextPage endCursor}}}}}'
        $r = Invoke-Graph $q @{cursor=$cursor}
        $connection = $r.data.organization.projectV2.$Name
        if ($null -eq $connection) { throw "Cannot read Project $Name" }
        foreach ($n in $connection.nodes) { $n }
        $cursor = $connection.pageInfo.endCursor
    } while ($connection.pageInfo.hasNextPage)
}
function Get-Title($Issue) { '[PT3 {0}] {1} - {2}' -f $Issue.activity,$Issue.id,$Issue.title }
function Get-Milestone($Activity) { 'PT3 {0} — {1}' -f $Activity.code,$Activity.title }
function Get-Body($Issue, $Resolved) {
    $deps = @($Issue.dependencies | ForEach-Object {
        if ($Resolved.ContainsKey($_)) { '- {0}: {1}' -f $_,$Resolved[$_].html_url }
        else { '- {0} ({1})' -f $_,$byId[$_].repo }
    })
    if ($deps.Count -eq 0) { $deps = @('- Nenhuma.') }
    $checks = @($Issue.acceptance | ForEach-Object { '- [ ] ' + $_ })
    @(
        "<!-- pi4-pt3:$($Issue.id) -->",
        "Atividade oficial: $($Issue.activity). Responsáveis: $($Issue.owners) (usernames por confirmar; sem assignee).",
        "Prioridade proposta: $($Issue.priority). Início: $($Issue.start). Fim: $($Issue.target).",
        '', '## Dependências (término–início)', ($deps -join "`n"), '',
        '## Critérios de aceitação', ($checks -join "`n"), '',
        'Conclusão: revisão técnica e evidências dos critérios anexadas; sem credenciais ou dados pessoais reais nas evidências.',
        "<!-- /pi4-pt3:$($Issue.id) -->"
    ) -join "`n"
}
$milestoneSpecs = @{}
foreach ($i in $plan.issues) {
    $a = $plan.activities | Where-Object code -eq $i.activity
    $milestoneSpecs["$($i.repo)/$($i.activity)"] = @{repo=$i.repo;activity=$a;title=(Get-Milestone $a);due_on=($a.end+'T23:55:00Z')}
}
if (-not $LiveRead) {
    Write-Output 'DRY RUN OFFLINE: proposed operations only; remote existence and field types not verified.'
    foreach ($key in @($milestoneSpecs.Keys | Sort-Object)) {
        $m = $milestoneSpecs[$key]
        Write-Output "ENSURE milestone $($m.repo): $($m.title) due=$($m.due_on)"
    }
    foreach ($i in $plan.issues) {
        Write-Output "ENSURE issue $($i.repo): $(Get-Title $i)"
        Write-Output (Get-Body $i @{})
        Write-Output "ENSURE Project #1 item; initialize Status=Todo, Start date=$($i.start), Target date=$($i.target); preserve existing values."
    }
    Write-Output "TOTAL: $($plan.issues.Count) issues, $($milestoneSpecs.Count) milestones, 0 fields created, 0 assignees. Priority/Size/Estimate/Iteration untouched unless explicitly mapped."
    return
}
if (-not (Test-Path -LiteralPath $GhPath -PathType Leaf)) { throw 'GitHub CLI not found.' }
# Preflight ALL reads and collisions before the first mutation. Never trust a stale audit for apply.
# Legacy repositories are read-only, never valid destinations. Stop if planning
# identities appeared there since the audit; cross-repository migration needs review.
foreach ($legacyRepo in @('PI4-Mobile-Colaborador','PI4-Mobile-Clinica')) {
    $legacyIssues = @(Read-RestList "repos/$org/$legacyRepo/issues?state=all&per_page=100" | Where-Object { -not $_.pull_request })
    if (@($legacyIssues | Where-Object { $_.body -match 'pi4-pt3:' -or $_.title -match '\[PT3 ' }).Count) {
        throw "Legacy PT3 issues found in $legacyRepo; reconcile manually before configuring PI4-Mobile."
    }
}
$meta = Invoke-Graph 'query{organization(login:"PI4-Catarina-Domingos"){projectV2(number:1){id title closed}}}'
$project = $meta.data.organization.projectV2
if (-not $project.id -or $project.closed) { throw 'Project unavailable or closed.' }
$fields = @(Read-Connection 'fields' '... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name}} ... on ProjectV2IterationField{id name dataType configuration{iterations{id title startDate duration} completedIterations{id title startDate duration}}}')
Write-Output ('READ-ONLY FIELD INVENTORY: ' + ($fields | ConvertTo-Json -Depth 15 -Compress))
$items = @(Read-Connection 'items' 'id isArchived content{... on Issue{id url}} fieldValues(first:100){nodes{... on ProjectV2ItemFieldDateValue{date field{... on ProjectV2FieldCommon{id}}} ... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2FieldCommon{id}}}} pageInfo{hasNextPage}}')
if (@($items | Where-Object { $_.fieldValues.pageInfo.hasNextPage }).Count) { throw 'More than 100 values in an item; abort rather than use an incomplete read.' }
$fieldIds = @{}; $optionIds = @{}
foreach ($role in @('status','start','target','priority')) {
    $config = $map.$role
    if ($null -eq $config) {
        if ($role -ne 'priority') { throw "Missing required field mapping: $role" }
        Write-Output 'Priority left untouched: options not yet confirmed.'
        continue
    }
    $match = @($fields | Where-Object name -CEQ $config.name)
    if ($match.Count -ne 1) { throw "Missing or ambiguous field: $($config.name)" }
    $expected = if ($role -in @('start','target')) { 'DATE' } else { 'SINGLE_SELECT' }
    if ($match[0].dataType -ne $expected) { throw "Wrong type for field $($config.name); expected $expected" }
    if ($fieldIds.Values -contains $match[0].id) { throw 'A field is mapped more than once.' }
    $fieldIds[$role] = $match[0].id
    if ($role -eq 'status') {
        $option = @($match[0].options | Where-Object name -CEQ $config.option)
        if ($option.Count -ne 1 -or ($config.confirmedOptionId -and $option[0].id -ne $config.confirmedOptionId)) { throw 'Status option changed or not found; review mapping.' }
        $optionIds['status'] = $option[0].id
    }
    if ($role -eq 'priority') {
        foreach ($p in @('P0','P1')) {
            $option = @($match[0].options | Where-Object name -CEQ $config.options.$p)
            if ($option.Count -ne 1) { throw "Unconfirmed/missing priority mapping: $p" }
            $optionIds[$p] = $option[0].id
        }
    }
}
$remoteIssues = @{}; $remoteMilestones = @{}; $resolved = @{}; $resolvedMilestones = @{}
foreach ($repo in $repos) {
    $base = "repos/$org/$repo"
    $rm = Invoke-GhJson -Arguments @('api','--hostname','github.com','--method','GET',$base)
    if ($rm.archived -or -not $rm.has_issues) { throw "Repository not writable for issues: $repo" }
    $remoteIssues[$repo] = @(Read-RestList "$base/issues?state=all&per_page=100" | Where-Object { -not $_.pull_request })
    $remoteMilestones[$repo] = @(Read-RestList "$base/milestones?state=all&per_page=100")
}
foreach ($key in $milestoneSpecs.Keys) {
    $m = $milestoneSpecs[$key]
    $milestoneMarker = "<!-- pi4-pt3-milestone:$key -->"
    $match = @($remoteMilestones[$m.repo] | Where-Object { $_.title -eq $m.title -or ($_.description -and $_.description.Contains($milestoneMarker)) })
    if ($match.Count -gt 1) { throw "Duplicate milestone: $key" }
    if ($match.Count -eq 1) {
        if (-not $match[0].due_on -or ([datetimeoffset]$match[0].due_on).UtcDateTime.ToString('yyyy-MM-dd') -ne $m.activity.end) { throw "Existing milestone date differs: $key. Review manually." }
        $resolvedMilestones[$key] = $match[0]
    }
}
foreach ($i in $plan.issues) {
    $marker = "<!-- pi4-pt3:$($i.id) -->"
    $match = @($remoteIssues[$i.repo] | Where-Object { $_.body -and $_.body.Contains($marker) })
    $titleMatches = @($remoteIssues[$i.repo] | Where-Object title -EQ (Get-Title $i))
    if ($match.Count -gt 1 -or @($titleMatches | Where-Object { $_.number -notin @($match.number) }).Count) { throw "Issue identity collision: $($i.id). Review manually." }
    if ($match.Count -eq 1) {
        $existing = $match[0]
        if (-not $existing.body.Contains("<!-- /pi4-pt3:$($i.id) -->")) { throw "Incomplete managed block: $($i.id)" }
        $key = "$($i.repo)/$($i.activity)"
        if ($existing.milestone -and $existing.milestone.number -ne $resolvedMilestones[$key].number) { throw "Milestone conflict: $($i.id)" }
        $resolved[$i.id] = $existing
    }
    $itemMatch = @($items | Where-Object { $_.content.id -and $_.content.id -eq $resolved[$i.id].node_id })
    if ($itemMatch.Count -gt 1 -or ($itemMatch.Count -eq 1 -and $itemMatch[0].isArchived)) { throw "Duplicate/archived Project item: $($i.id); review manually." }
}
# There is intentionally no automatic retry of mutations: ambiguous success is reconciled by rerun.
foreach ($key in @($milestoneSpecs.Keys | Sort-Object)) {
    $m = $milestoneSpecs[$key]
    if ($resolvedMilestones.ContainsKey($key)) { Write-Output "KEEP milestone $key"; continue }
    Write-Output "CREATE milestone $key : $($m.title) due=$($m.due_on)"
    if ($Apply) {
        $resolvedMilestones[$key] = Invoke-GhJson -Arguments @('api','--hostname','github.com','--method','POST',"repos/$org/$($m.repo)/milestones") -Payload @{title=$m.title;due_on=$m.due_on;description="<!-- pi4-pt3-milestone:$key -->`nAtividade oficial $($m.activity.code). Início: $($m.activity.start). Fim: $($m.activity.end). Responsáveis: $($m.activity.owners). PT3 — Produção."} -Write
    }
}
foreach ($i in $plan.issues) {
    if ($resolved.ContainsKey($i.id)) { Write-Output "KEEP issue $($i.id) (including closed issues)"; continue }
    Write-Output "CREATE issue $($i.repo): $(Get-Title $i)"
    if ($Apply) {
        $m = $resolvedMilestones["$($i.repo)/$($i.activity)"]
        $resolved[$i.id] = Invoke-GhJson -Arguments @('api','--hostname','github.com','--method','POST',"repos/$org/$($i.repo)/issues") -Payload @{title=(Get-Title $i);body=(Get-Body $i $resolved);milestone=$m.number} -Write
    }
}
foreach ($i in $plan.issues) {
    $issue = $resolved[$i.id]
    if (-not $issue) {
        Write-Output (Get-Body $i $resolved)
        Write-Output "ADD Project item $($i.id); initialize mapped fields."
        continue
    }
    # Replace only dependency lines inside our block. Preserve checked criteria and all user text.
    $body = [string]$issue.body
    $startMarker = "<!-- pi4-pt3:$($i.id) -->"; $endMarker = "<!-- /pi4-pt3:$($i.id) -->"
    $start = $body.IndexOf($startMarker); $end = $body.IndexOf($endMarker,$start)
    if ($start -lt 0 -or $end -lt $start) { throw "Missing managed block: $($i.id)" }
    $block = $body.Substring($start,$end-$start)
    foreach ($dep in $i.dependencies) {
        if ($resolved.ContainsKey($dep)) {
            $block = $block.Replace(('- {0} ({1})' -f $dep,$byId[$dep].repo),('- {0}: {1}' -f $dep,$resolved[$dep].html_url))
        }
    }
    $newBody = $body.Substring(0,$start) + $block + $body.Substring($end)
    $patch = @{}
    if ($newBody -cne $body) { $patch.body = $newBody }
    if (-not $issue.milestone) {
        Write-Output "SET missing milestone $($i.id)"
        if ($Apply) { $patch.milestone = $resolvedMilestones["$($i.repo)/$($i.activity)"].number }
    }
    if ($patch.Count) {
        Write-Output "PATCH issue $($i.id): $($patch.Keys -join ', ')"
        if ($Apply) { $null = Invoke-GhJson -Arguments @('api','--hostname','github.com','--method','PATCH',"repos/$org/$($i.repo)/issues/$($issue.number)") -Payload $patch -Write }
    }
    $found = @($items | Where-Object { $_.content.id -eq $issue.node_id })
    $item = if ($found.Count) { $found[0] } else { $null }
    if (-not $item) {
        Write-Output "ADD Project item $($i.id)"
        if ($Apply) {
            $r = Invoke-Graph 'mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}' @{p=$project.id;c=$issue.node_id} -Write
            $item = $r.data.addProjectV2ItemById.item
            if (-not $item.id) { throw 'Project item creation did not return ID.' }
        }
    }
    foreach ($role in @('status','start','target','priority')) {
        if (-not $fieldIds.ContainsKey($role)) { continue }
        if ($role -eq 'status' -and $issue.state -eq 'closed') { Write-Output "KEEP closed issue status $($i.id)"; continue }
        $existingValues = @($item.fieldValues.nodes | Where-Object { $_.field.id -eq $fieldIds[$role] })
        if ($existingValues.Count) { Write-Output "KEEP populated field $($i.id)/$role"; continue }
        $value = switch ($role) {
            'start' { @{date=$i.start} }
            'target' { @{date=$i.target} }
            'status' { @{singleSelectOptionId=$optionIds.status} }
            'priority' { @{singleSelectOptionId=$optionIds[$i.priority]} }
        }
        Write-Output "SET empty field $($i.id)/$role = $($value | ConvertTo-Json -Compress)"
        if ($Apply) {
            $null = Invoke-Graph 'mutation($p:ID!,$i:ID!,$f:ID!,$v:ProjectV2FieldValue!){updateProjectV2ItemFieldValue(input:{projectId:$p,itemId:$i,fieldId:$f,value:$v}){projectV2Item{id}}}' @{p=$project.id;i=$item.id;f=$fieldIds[$role];v=$value} -Write
        }
    }
}
Write-Output 'Complete. No fields/options, assignees, permissions, visibility, authentication or security settings changed.'
