#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PKG_DIR = path.join(REPO_ROOT, 'packages', '888qi-fortune');
const BUNDLE_DIR = path.join(PKG_DIR, 'bundle');

function copyFiltered(src, dest, filterFn) {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src)) {
            if (entry === '.DS_Store' || entry === 'node_modules') continue;
            const childSrc = path.join(src, entry);
            const childDest = path.join(dest, entry);
            if (!filterFn || filterFn(childSrc)) {
                copyFiltered(childSrc, childDest, filterFn);
            }
        }
        return;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
}

function syncBundle() {
    const pkgJson = JSON.parse(fs.readFileSync(path.join(PKG_DIR, 'package.json'), 'utf8'));

    fs.rmSync(BUNDLE_DIR, { recursive: true, force: true });
    fs.mkdirSync(BUNDLE_DIR, { recursive: true });

    // Online API-first: bundle ONLY lightweight skills/ (SKILL.md + thin HTTP ask_*.js + _shared/).
    // Calculation engines (lib/, data/, lang/) stay exclusively on https://qi.david888.com so bug fixes
    // take effect immediately for all clients without stale offline copies.
    copyFiltered(path.join(REPO_ROOT, 'skills'), path.join(BUNDLE_DIR, 'skills'));

    fs.writeFileSync(path.join(BUNDLE_DIR, 'VERSION'), `${pkgJson.version}\n`, 'utf8');

    return BUNDLE_DIR;
}

if (require.main === module) {
    const target = syncBundle();
    process.stdout.write(`Synced 888qi-fortune lightweight skills bundle to ${target}\n`);
}

module.exports = { syncBundle, BUNDLE_DIR, PKG_DIR };
