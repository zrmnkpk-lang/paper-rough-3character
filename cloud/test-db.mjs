// SQLite integration adapter for local tests only. The production worker uses D1's own binding.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
const schema=fs.readFileSync(new URL('./schema.sql',import.meta.url),'utf8');
export function testDB(){const sql=new DatabaseSync(':memory:');sql.exec(schema);return {prepare(q){const p=sql.prepare(q);const args=[];return {bind(...items){args.push(...items);return this},async first(){return p.get(...args)||null},async all(){return {results:p.all(...args)}},async run(){return p.run(...args)}}},sql}}
