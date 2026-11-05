# Entirely offline simulation. The real CLI transport is removed before execution.
$ErrorActionPreference = 'Stop'
$root = if ($PSScriptRoot) { Split-Path $PSScriptRoot -Parent } else { (Get-Location).Path }
$scriptPath = Join-Path $root 'scripts/Configure-PI4Phase3.ps1'
$source = Get-Content $scriptPath -Raw -Encoding UTF8
$tokens = $null; $parseErrors = $null
[void][Management.Automation.Language.Parser]::ParseInput($source,[ref]$tokens,[ref]$parseErrors)
if ($parseErrors.Count) { throw ($parseErrors.Message -join '; ') }
# Replace the complete transport function, not only its invocation. There is no real network path.
$ast = [Management.Automation.Language.Parser]::ParseInput($source,[ref]$tokens,[ref]$parseErrors)
$transport = $ast.Find({param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Invoke-GhJson'},$true)
$mockTransport = @'
function Invoke-GhJson {
    param([string[]]$Arguments, [object]$Payload=$null, [switch]$Write)
    if ($Write -and (-not $Apply -or $DryRun)) { throw 'Mock detected unsafe DryRun write.' }
    Invoke-MockGh $Arguments $Payload -Write:$Write
}
'@
$source = $source.Substring(0,$transport.Extent.StartOffset) + $mockTransport + $source.Substring($transport.Extent.EndOffset)
$runner = [scriptblock]::Create($source)
$script:state = @{issues=@{};milestones=@{};items=@();writes=0;calls=0;failAt=0;failRead=$false}
$script:mockFields = @(
    @{id='f-status';name='Status';dataType='SINGLE_SELECT';options=@(@{id='f75ad846';name='Todo'},@{id='47fc9ee4';name='In progress'},@{id='98236657';name='Done'})},
    @{id='f-start';name='Start date';dataType='DATE'},
    @{id='f-target';name='Target date';dataType='DATE'},
    @{id='f-priority';name='Priority';dataType='SINGLE_SELECT';options=@()}
)
function Assert($Condition,[string]$Message) { if (-not $Condition) { throw "FAIL: $Message" } }
function Invoke-MockGh($Arguments,$Payload,[switch]$Write) {
    $s = $script:state
    $s.calls++
    if ($s.failRead -and -not $Write) { throw 'Simulated read failure.' }
    if ($Write) {
        $s.writes++
        if ($s.failAt -eq $s.writes) { throw 'Simulated mutation interruption.' }
    }
    if ($Arguments -contains 'graphql') {
        $q = $Payload.query
        $v = $Payload.variables
        if ($q -match '^query' -and $q -match 'fields\(') {
            return @{data=@{organization=@{projectV2=@{fields=@{nodes=$script:mockFields;pageInfo=@{hasNextPage=$false}}}}}}
        }
        if ($q -match '^query' -and $q -match 'items\(') {
            return @{data=@{organization=@{projectV2=@{items=@{nodes=$s.items;pageInfo=@{hasNextPage=$false}}}}}}
        }
        if ($q -match '^query') { return @{data=@{organization=@{projectV2=@{id='project1';closed=$false;title='PI4'}}}} }
        Assert $Write 'GraphQL mutation without Write guard'
        if ($q -match 'addProjectV2ItemById') {
            $it = [pscustomobject]@{id=('item'+$s.items.Count);isArchived=$false;content=@{id=$v.c};fieldValues=@{nodes=@();pageInfo=@{hasNextPage=$false}}}
            $s.items += $it
            return @{data=@{addProjectV2ItemById=@{item=$it}}}
        }
        if ($q -match 'updateProjectV2ItemFieldValue') {
            $it = $s.items | Where-Object id -eq $v.i
            $fv = @{field=@{id=$v.f}}
            if ($v.v.ContainsKey('date')) { $fv.date=$v.v.date } else { $fv.optionId=$v.v.singleSelectOptionId }
            $it.fieldValues.nodes = @($it.fieldValues.nodes | Where-Object { $_.field.id -ne $v.f }) + @($fv)
            return @{data=@{updateProjectV2ItemFieldValue=@{projectV2Item=@{id=$it.id}}}}
        }
        throw 'Unexpected GraphQL operation'
    }
    $endpoint = @($Arguments | Where-Object { $_ -like 'repos/*' })[0]
    $parts = $endpoint.Split('/')
    $repo = $parts[2]
    if ($Write) { Assert ($repo -notin @('PI4-Mobile-Colaborador','PI4-Mobile-Clinica')) 'Legacy repository write blocked' }
    if (-not $s.issues.ContainsKey($repo)) { $s.issues[$repo]=@(); $s.milestones[$repo]=@() }
    if ($parts.Count -eq 3) { return @{archived=$false;has_issues=$true} }
    $kind = ($parts[3] -split '\?')[0]
    if (-not $Write) {
        # Read-RestList accepts either single or multiple simulated page arrays.
        if ($kind -eq 'issues') { return ,@($s.issues[$repo]) }
        if ($kind -eq 'milestones') { return ,@($s.milestones[$repo]) }
    }
    if ($kind -eq 'milestones') {
        $m = [pscustomobject]@{number=($s.milestones[$repo].Count+1);title=$Payload.title;description=$Payload.description;due_on=$Payload.due_on;state='open'}
        $s.milestones[$repo] += $m
        return $m
    }
    if ($kind -eq 'issues' -and $Arguments -contains 'PATCH') {
        $issue = $s.issues[$repo] | Where-Object number -eq ([int]$parts[4])
        if ($Payload.ContainsKey('body')) { $issue.body=$Payload.body }
        if ($Payload.ContainsKey('milestone')) { $issue.milestone=$s.milestones[$repo] | Where-Object number -eq $Payload.milestone }
        return $issue
    }
    if ($kind -eq 'issues') {
        Assert (-not $Payload.ContainsKey('assignees')) 'No assignees allowed'
        $n = $s.issues[$repo].Count+1
        $issue = [pscustomobject]@{number=$n;node_id="$repo-$n";title=$Payload.title;body=$Payload.body;state='open';html_url="https://github.com/PI4-Catarina-Domingos/$repo/issues/$n";milestone=($s.milestones[$repo] | Where-Object number -eq $Payload.milestone)}
        $s.issues[$repo] += $issue
        return $issue
    }
    throw 'Unexpected REST operation'
}
$params = @{PlanPath=(Join-Path $root 'planning/phase3/plan.json');FieldMapPath=(Join-Path $root 'planning/phase3/field-map.json');GhPath=$scriptPath}
$null = & $runner @params -DryRun
Assert ($script:state.calls -eq 0) 'Offline DryRun made calls'
$null = & $runner @params -DryRun -LiveRead
Assert ($script:state.writes -eq 0) 'Live DryRun mutated state'
# Interrupt after milestones and some issues, then resume against retained remote state.
$script:state.failAt=24
try { $null = & $runner @params -Apply -LiveRead; throw 'Expected interruption' } catch { Assert ($_.Exception.Message -eq 'Simulated mutation interruption.') 'Unexpected interruption cause' }
$script:state.failAt=0
$null = & $runner @params -Apply -LiveRead
$countIssues = @($script:state.issues.Values | ForEach-Object { $_ }).Count
$countMilestones = @($script:state.milestones.Values | ForEach-Object { $_ }).Count
Assert ($countIssues -eq 32) "Expected 32 issues; found $countIssues"
Assert ($countMilestones -eq 14) "Expected 14 milestones; found $countMilestones"
Assert ($script:state.items.Count -eq 32) 'Expected 32 project items'
# Human changes must survive reruns.
$example = $script:state.issues['PI4-Web'][0]
$example.state='closed'
$example.body=$example.body.Replace('- [ ]','- [x]') + "`nHuman note"
$example.title='Human renamed title'
$script:state.milestones['PI4-Web'][0].title='Human renamed milestone'
$savedBody=$example.body
$statusValue = $script:state.items[0].fieldValues.nodes | Where-Object { $_.field.id -eq 'f-status' }
$statusValue.optionId='98236657'
$before = $script:state.writes
$null = & $runner @params -Apply -LiveRead
Assert ($script:state.writes -eq $before) 'Second apply must be a no-op'
Assert ($example.body -ceq $savedBody) 'Human notes/checked acceptance criteria modified'
Assert ($example.state -eq 'closed') 'Closed issue reopened'
Assert ($statusValue.optionId -eq '98236657') 'Done reset'
Assert (@($script:state.items | ForEach-Object {$_.fieldValues.nodes} | Where-Object {$_.field.id -eq 'f-priority'}).Count -eq 0) 'Unconfirmed Priority written'
$script:state.failRead=$true
try { $null = & $runner @params -Apply -LiveRead; throw 'Expected failed read' } catch { Assert ($_.Exception.Message -eq 'Simulated read failure.') 'Unexpected read error' }
Assert ($script:state.writes -eq $before) 'Read failure caused writes'
$script:state.failRead=$false
# A title collision without a stable marker must be rejected before writes.
$example.title='[PT3 3.1] WEB-01 - Inventariar e validar conteúdos e nomenclatura'
$example.body='Existing issue without identity marker'
try { $null = & $runner @params -Apply -LiveRead; throw 'Expected collision' } catch { Assert ($_.Exception.Message -like 'Issue identity collision:*') 'Unexpected collision error' }
Assert ($script:state.writes -eq $before) 'Collision caused writes'
Write-Output 'PASS: parse, date/dependency validation, offline/live DryRun, partial failure/resume, 32 issues/14 milestones/32 items, second apply with zero writes, preserve human edits/closed/Done, unknown Priority skipped, read failure and identity collision stop before writes.'
