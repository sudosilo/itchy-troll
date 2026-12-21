// Takes the day's screenshot of the live test bed viewer and records it in data/shots.json.
import fs from 'fs';
import {chromium} from 'playwright';

const URL_ = process.env.TESTBED_URL || 'https://2026-10-18-orange-testbed.vercel.app/';
const day = process.env.DAY || new Date().toLocaleDateString('en-CA', {timeZone: 'America/Los_Angeles'});
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1600, height: 1000}});
await page.goto(URL_, {waitUntil: 'networkidle', timeout: 120000});
await page.waitForTimeout(15000);
const file = 'data/shots/' + day + '.jpg';
await page.screenshot({path: file, type: 'jpeg', quality: 80});
await browser.close();
let list = [];
try { list = JSON.parse(fs.readFileSync('data/shots.json', 'utf8')); } catch (e) {}
list = list.filter(x => x !== day); list.push(day); list.sort().reverse();
fs.writeFileSync('data/shots.json', JSON.stringify(list));
console.log('saved ' + file);
