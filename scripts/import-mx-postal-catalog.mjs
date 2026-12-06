import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Uso: node scripts/import-mx-postal-catalog.mjs CPdescarga.txt destino.json');

const bytes = readFileSync(input);
let contents;
try {
    contents = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
} catch {
    contents = new TextDecoder('windows-1252').decode(bytes);
}

const expectedHeader = 'd_codigo|d_asenta|d_tipo_asenta|D_mnpio|d_estado|d_ciudad';
const lines = contents.split(/\r?\n/);
const header = lines.findIndex((line) => line.startsWith(expectedHeader));
if (header < 0) throw new Error('Cabeçalho de Correos de México ausente.');

const catalog = new Map();
const states = new Set();
for (const line of lines.slice(header + 1)) {
    if (!line.trim()) continue;
    const [code, colonia, , city, region] = line.split('|').map((field) => field.trim());
    if (!/^\d{5}$/.test(code) || !colonia || !city || !region) throw new Error(`Linha inválida para código ${code}`);
    const entries = catalog.get(code) || new Map();
    const match = { colonia, city, region };
    entries.set(JSON.stringify(match), match);
    catalog.set(code, entries);
    states.add(region);
}
if (states.size !== 32 || catalog.size < 30_000) throw new Error('O arquivo precisa conter o catálogo nacional completo.');

const result = Object.fromEntries([...catalog].map(([code, entries]) => [
    code, [...entries.values()].sort((a, b) => a.colonia.localeCompare(b.colonia, 'es'))
]));
writeFileSync(output, JSON.stringify(result), { flag: 'wx', mode: 0o600 });
console.log(JSON.stringify({ codes: catalog.size, states: states.size, settlements: Object.values(result).flat().length }));
