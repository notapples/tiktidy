import { readFileSync, writeFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n/g, '\n').trimEnd();
const {version} = JSON.parse(read('package.json'));
const github = 'https://github.com/notapples/tiktidy';
const raw = 'https://raw.githubusercontent.com/notapples/tiktidy/main/TikTidy.user.js';
const header = `// ==UserScript==
// @name         TikTidy
// @namespace    ${github}
// @version      ${version}
// @description  Review and manage TikTok reposts, posts, likes, favorites and DM chats locally, with dry runs and verified batch actions.
// @author       notapples
// @license      MIT
// @match        https://www.tiktok.com/*
// @run-at       document-idle
// @noframes
// @sandbox      DOM
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_listValues
// @homepageURL  ${github}
// @supportURL   ${github}/issues
// @updateURL    ${raw}
// @downloadURL  ${raw}
// ==/UserScript==`;
const files = ['base','scan','actions','dms','model','runtime','queue','icons','view','app'];
const body = files.map(name => '// src/' + name + '.js\n' + read('src/' + name + '.js')).join('\n\n');
const output = `${header}

(() => {
'use strict';
if (window.top !== window.self) return;
const VERSION = ${JSON.stringify(version)};
const STYLES = ${JSON.stringify(read('src/style.css'))};

${body}

mount();
})();
`;
if (process.argv.includes('--check')) {
  if (read('TikTidy.user.js') !== output.trimEnd()) throw Error('Distribution is stale. Run npm run build.');
} else writeFileSync(new URL('TikTidy.user.js', import.meta.url), output);
