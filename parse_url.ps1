Add-Type -AssemblyName System.Web
$content = Get-Content 'prefill.txt' -Raw
$url = $content.Split([char]10)[0].Trim()
$decoded = [System.Web.HttpUtility]::UrlDecode($url)
$queryString = $decoded.Split('?')[1]
$pairs = $queryString.Split([char]38)
foreach($pair in $pairs) {
    Write-Host $pair
}
