Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Read-MxDropiValue([string]$promptText) {
    $secure = Read-Host -Prompt $promptText -AsSecureString
    $buffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer); $secure.Dispose() }
}

Write-Host 'Credenciais da conta Dropi México. O texto fica oculto e segue por SSH para o armazenamento criptografado do Vitalismen.'
$reply = [ordered]@{
    'dropi-mx-email' = Read-MxDropiValue 'E-mail Dropi México'
    'dropi-mx-password' = Read-MxDropiValue 'Senha Dropi México'
    'dropi-mx-totp' = Read-MxDropiValue 'Chave Base32 do autenticador México (Enter se a conta não usa 2FA)'
}

$remote = @'
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

base = Path("/etc/credstore.encrypted")
directory = base / "vitalismen-dropi-mx"
dropin = Path("/etc/systemd/system/vitalismen-mx-inbox.service.d/zz-dropi-credentials.conf")
values = json.load(sys.stdin)
email = values.get("dropi-mx-email", "").strip()
password = values.get("dropi-mx-password", "")
totp = re.sub(r"[\s=-]", "", values.get("dropi-mx-totp", "")).upper()
if not re.fullmatch(r"[^\s@]+@[^\s@]+", email) or not 1 <= len(password) <= 512:
    sys.exit("Confira o e-mail e a senha da conta Dropi México.")
if totp and not re.fullmatch(r"[A-Z2-7]{16,128}", totp):
    sys.exit("Use a chave Base32 do autenticador, que é diferente do código de seis dígitos.")
if directory.exists() or dropin.exists():
    sys.exit("Já existe uma credencial mexicana instalada. Solicite a troca antes de repetir este cadastro.")

with tempfile.TemporaryDirectory(prefix=".dropi-mx-", dir=base) as temp:
    stage = Path(temp) / "secret"
    stage.mkdir(mode=0o700)
    entries = {"dropi-mx-email": email, "dropi-mx-password": password, "dropi-mx-totp": totp}
    for name, value in entries.items():
        if not value:
            continue
        subprocess.run(["/usr/bin/systemd-creds", "encrypt", "--with-key=host", f"--name={name}", "-", str(stage / name)],
                       input=value.encode("utf-8"), check=True, stdout=subprocess.DEVNULL)
        (stage / name).chmod(0o600)
    stage.rename(directory)

lines = ["[Service]"] + [f"LoadCredentialEncrypted={name}:{directory / name}" for name, value in entries.items() if value]
fd, temporary = tempfile.mkstemp(prefix=".dropi-mx-", dir=dropin.parent)
with os.fdopen(fd, "w", encoding="utf-8") as file:
    file.write("\n".join(lines) + "\n")
os.replace(temporary, dropin)
print("Credencial mexicana instalada. A verificação da sessão será feita no painel.")
'@

$remoteEncoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($remote))
$remoteCommand = 'sudo -n python3 -c ''import base64;exec(base64.b64decode("{0}"))''' -f $remoteEncoded
$previousEncoding = $OutputEncoding
try {
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    $reply | ConvertTo-Json -Compress | ssh.exe -T -o BatchMode=yes maxlien-vps $remoteCommand
    if ($LASTEXITCODE -ne 0) { throw 'O servidor não concluiu o cadastro da credencial mexicana.' }
} finally {
    $OutputEncoding = $previousEncoding
    $reply.Clear()
}
