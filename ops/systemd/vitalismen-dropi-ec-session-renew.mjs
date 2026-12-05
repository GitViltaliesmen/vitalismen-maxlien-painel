import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const release = fs.realpathSync('/opt/vitalismen-automacao/current');
const dotenv = createRequire(path.join(release, 'package.json'))('dotenv');
const envFile = path.join(release, '.env');
const totpFile = '/root/.vitalismen-secrets/dropi-2fa.env';

for (const file of [envFile, totpFile]) {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.uid !== 0 || (stat.mode & 0o077) !== 0) {
        throw new Error('Dropi: configuração protegida indisponível');
    }
}

const { DROPI_EC_EMAIL, DROPI_EC_PASSWORD } = dotenv.parse(fs.readFileSync(envFile));
if (!DROPI_EC_EMAIL || !DROPI_EC_PASSWORD) throw new Error('Dropi: login indisponível');

const renewal = spawnSync('/usr/bin/python3', [
    '-I', '-B', '-S', path.join(release, 'scripts/renew-dropi-session-v254.py')
], {
    cwd: release,
    encoding: 'utf8',
    timeout: 242000,
    env: {
        HOME: '/root',
        PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
        DROPI_EC_EMAIL,
        DROPI_EC_PASSWORD,
        DROPI_TOTP_SECRET_FILE: totpFile
    }
});

let status;
try { ({ status } = JSON.parse(renewal.stdout)); } catch { status = 'RENEWAL_RESULT_UNAVAILABLE'; }
if (renewal.status !== 0 || !['VALID_SESSION_RETAINED', 'RENEWED_VERIFIED_SAME_ACCOUNT'].includes(status)) {
    console.error(JSON.stringify({ status: 'DROPI_EC_SESSION_REVIEW_REQUIRED' }));
    process.exitCode = 1;
} else {
    console.log(JSON.stringify({ status }));
}
