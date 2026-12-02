# Read-only GitHub audit. Compatible with Windows PowerShell 5.1 and PowerShell 7.
[CmdletBinding()]
param(
    [string]$GhPath = 'C:\Program Files\GitHub CLI\gh.exe',
    [string]$OutputPath = (Join-Path (Get-Location) ('PI4-audit-{0}.json' -f (Get-Date -Format 'yyyyMMdd-HHmmss')))
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $GhPath -PathType Leaf)) { throw 'GitHub CLI executable not found.' }
if (Test-Path -LiteralPath $OutputPath) { throw 'Output already exists. Choose a new OutputPath.' }
$script:checks = New-Object System.Collections.Generic.List[object]

function Read-GhJson {
    param([string]$Name, [string[]]$Arguments)
    # Never collect environment variables, auth status output, tokens or HTTP headers.
    # Suppress raw stderr: record only the command exit code in the report.
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $raw = & $GhPath @Arguments 2>$null
        $code = $LASTEXITCODE
    } finally { $ErrorActionPreference = $previousPreference }
    if ($code -ne 0) {
        $script:checks.Add([pscustomobject]@{ query=$Name; success=$false; exitCode=$code; reason='CLI request failed; check local access, scopes or connectivity. Raw diagnostics omitted.' })
        return $null
    }
    try {
        $data = ($raw -join "`n") | ConvertFrom-Json
        if ($data.errors) { throw 'GraphQL errors' }
        $script:checks.Add([pscustomobject]@{ query=$Name; success=$true })
        return $data
    } catch {
        $script:checks.Add([pscustomobject]@{ query=$Name; success=$false; reason='Invalid JSON or GraphQL errors; result not accepted.' })
        return $null
    }
}

function Read-RestList {
    param([string]$Name, [string]$Endpoint)
    $pages = Read-GhJson $Name @('api','--hostname','github.com','--method','GET',$Endpoint,'--paginate','--slurp')
    foreach ($page in $pages) { foreach ($entry in $page) { $entry } }
}

function Read-ProjectConnection {
    param([string]$Connection, [string]$Selection)
    $cursor = $null
    do {
        $query = 'query($cursor:String) { organization(login:"PI4-Catarina-Domingos") { projectV2(number:1) { ' + $Connection + '(first:100,after:$cursor) { nodes { ' + $Selection + ' } pageInfo { hasNextPage endCursor } } } } }'
        $arguments = @('api','--hostname','github.com','graphql','-f',('query=' + $query))
        if ($cursor) { $arguments += @('-f',('cursor=' + $cursor)) }
        $result = Read-GhJson ('project.' + $Connection) $arguments
        if (-not $result) { break }
        $connectionData = $result.data.organization.projectV2.$Connection
        if (-not $connectionData) {
            $script:checks.Add([pscustomobject]@{query=('project.' + $Connection); success=$false; reason='Project or connection unavailable.'})
            break
        }
        foreach ($node in $connectionData.nodes) { $node }
        $cursor = $connectionData.pageInfo.endCursor
    } while ($connectionData.pageInfo.hasNextPage)
}

$report = [ordered]@{
    schemaVersion = 1
    generatedAtUtc = [DateTime]::UtcNow.ToString('o')
    organization = 'PI4-Catarina-Domingos'
    projectNumber = 1
    readOnly = $true
    account = $null
    repositories = @()
    project = $null
    fields = @()
    items = @()
    members = @()
    limitations = @(
        'Only resources visible to the current CLI account can be audited.',
        'No dates or assignments are inferred. No authentication changes are performed.',
        'Issue bodies and draft contents may contain private project information; review before sharing.',
        'Missing results must be interpreted alongside checks; failed queries do not mean empty resources.'
    )
}
$report.account = Read-GhJson 'account' @('api','--hostname','github.com','--method','GET','user','--jq','{login: .login, id: .id}')
if ($report.account) {
    foreach ($repo in @('PI4-Web','PI4-API','PI4-Database','PI4-Mobile-Colaborador','PI4-Mobile-Clinica')) {
        Write-Host ('Reading ' + $repo + '...')
        $base = 'repos/PI4-Catarina-Domingos/' + $repo
        $metadata = Read-GhJson ($repo + '.metadata') @('api','--hostname','github.com','--method','GET',$base,'--jq','{name, full_name, html_url, private, archived, default_branch, description, has_issues, permissions}')
        $issues = @(Read-RestList ($repo + '.issues') ($base + '/issues?state=all&per_page=100') | Where-Object { -not $_.pull_request } | Select-Object number,title,body,state,state_reason,html_url,labels,assignees,milestone,created_at,updated_at,closed_at)
        $milestones = @(Read-RestList ($repo + '.milestones') ($base + '/milestones?state=all&per_page=100') | Select-Object number,title,description,state,due_on,html_url,open_issues,closed_issues)
        $report.repositories += [pscustomobject]@{name=$repo; metadata=$metadata; issues=$issues; milestones=$milestones}
    }
    $query = 'query { organization(login:"PI4-Catarina-Domingos") { projectV2(number:1) { id number title url shortDescription readme closed public } } }'
    $result = Read-GhJson 'project.metadata' @('api','--hostname','github.com','graphql','-f',('query=' + $query))
    if ($result) { $report.project = $result.data.organization.projectV2 }
    $report.fields = @(Read-ProjectConnection 'fields' '... on ProjectV2Field { id name dataType } ... on ProjectV2SingleSelectField { id name dataType options { id name } } ... on ProjectV2IterationField { id name dataType configuration { duration startDay iterations { id title startDate duration } completedIterations { id title startDate duration } } }')
    $report.items = @(Read-ProjectConnection 'items' 'id type isArchived content { ... on Issue { id number title body state url repository { nameWithOwner } assignees(first:100) { nodes { login } } milestone { title number } } ... on DraftIssue { id title body } ... on PullRequest { id number title state url repository { nameWithOwner } } }')
    # Paginate field values separately for every item, including boards with >100 fields.
    foreach ($item in $report.items) {
        $values = @()
        $cursor = $null
        do {
            $query = 'query($id:ID!,$cursor:String) { node(id:$id) { ... on ProjectV2Item { fieldValues(first:100,after:$cursor) { nodes { ... on ProjectV2ItemFieldTextValue { text field { ... on ProjectV2FieldCommon { id name } } } ... on ProjectV2ItemFieldDateValue { date field { ... on ProjectV2FieldCommon { id name } } } ... on ProjectV2ItemFieldNumberValue { number field { ... on ProjectV2FieldCommon { id name } } } ... on ProjectV2ItemFieldSingleSelectValue { name optionId field { ... on ProjectV2FieldCommon { id name } } } ... on ProjectV2ItemFieldIterationValue { title iterationId startDate duration field { ... on ProjectV2FieldCommon { id name } } } } pageInfo { hasNextPage endCursor } } } } }'
            $arguments = @('api','--hostname','github.com','graphql','-f',('query=' + $query),'-f',('id=' + $item.id))
            if ($cursor) { $arguments += @('-f',('cursor=' + $cursor)) }
            $result = Read-GhJson ('item.fields.' + $item.id) $arguments
            if (-not $result) { break }
            $connection = $result.data.node.fieldValues
            $values += @($connection.nodes)
            $cursor = $connection.pageInfo.endCursor
        } while ($connection.pageInfo.hasNextPage)
        $item | Add-Member -NotePropertyName fieldValues -NotePropertyValue $values
    }
    $report.members = @(Read-RestList 'organization.members' 'orgs/PI4-Catarina-Domingos/members?per_page=100' | Select-Object login,id,html_url,type)
} else {
    $report.limitations += 'Account lookup failed. Audit stopped without attempting authentication.'
}
$report.checks = @($script:checks.ToArray())
$report.hasQueryFailures = (@($script:checks | Where-Object { -not $_.success }).Count -gt 0)
$json = $report | ConvertTo-Json -Depth 100
$absoluteOutput = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath)
# CreateNew also prevents overwriting a file created since the initial check.
$stream = [System.IO.File]::Open($absoluteOutput, [System.IO.FileMode]::CreateNew)
$writer = New-Object System.IO.StreamWriter($stream, (New-Object System.Text.UTF8Encoding($false)))
try { $writer.Write($json) } finally { $writer.Dispose() }
Write-Host ('Report saved: ' + $absoluteOutput)
Write-Host ('Query failures: ' + $report.hasQueryFailures)
