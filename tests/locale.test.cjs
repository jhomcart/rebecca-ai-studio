const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

test('Brazilian Portuguese translates core interface labels and falls back safely', () => {
  const dom = new JSDOM('<!doctype html><html><body><button>새 대화</button><span>설정</span><span>추론 설정 정보 없음</span></body></html>', {
    url:'https://appassets.androidplatform.net/index.html',
    runScripts:'outside-only'
  });
  dom.window.MobileCodexEnglish = {
    '새 대화':'New chat',
    '설정':'Settings',
    '추론 설정 정보 없음':'No reasoning settings'
  };
  dom.window.Native = {locale:() => JSON.stringify({choice:'pt-BR',systemLanguage:'pt-BR'})};
  const source = fs.readFileSync(path.join(__dirname,'../app/src/main/assets/web/locale.js'),'utf8');
  dom.window.eval(source);
  assert.equal(dom.window.document.documentElement.lang,'pt-BR');
  assert.equal(dom.window.document.querySelector('button').textContent,'Nova conversa');
  assert.equal(dom.window.MobileCodexLocale.t('설정'),'Configurações');
  assert.equal(dom.window.MobileCodexLocale.t('추론 설정 정보 없음'),'No reasoning settings');
  dom.window.close();
});

test('Portuguese language selection is retained and unsupported values fall back to system', () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url:'https://appassets.androidplatform.net/index.html',
    runScripts:'outside-only'
  });
  dom.window.MobileCodexEnglish = {};
  dom.window.Native = {locale:() => JSON.stringify({choice:'en',systemLanguage:'en-US'})};
  const source = fs.readFileSync(path.join(__dirname,'../app/src/main/assets/web/locale.js'),'utf8');
  dom.window.eval(source);
  dom.window.MobileCodexLocale.set('pt-BR');
  assert.equal(dom.window.MobileCodexLocale.choice(),'pt-BR');
  assert.equal(dom.window.document.documentElement.lang,'pt-BR');
  dom.window.MobileCodexLocale.set('unsupported');
  assert.equal(dom.window.MobileCodexLocale.choice(),'system');
  dom.window.close();
});
