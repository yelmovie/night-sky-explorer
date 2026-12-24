import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

test('확인 스크립트가 모두 문법 오류 없이 열린다',()=>{
 const dir=fileURLToPath(new URL('../scripts/',import.meta.url)),names=readdirSync(dir).filter(name=>/^[^.].*\.mjs$/.test(name));
 assert.ok(names.includes('verify-responsive.mjs'));
 for(const name of names){const {status,stderr}=spawnSync(process.execPath,['--check',dir+name],{encoding:'utf8'});assert.equal(status,0,`${name}\n${stderr}`);}
});
