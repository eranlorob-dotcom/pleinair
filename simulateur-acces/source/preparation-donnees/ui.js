const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const go=async(vp)=>{const c=await b.newContext({viewport:vp,locale:'fr-CA'});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed/.test(m.text()))console.log('C',m.text())});
 await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(/leaflet.min.js/.test(u))return r.fulfill({path:'/tmp/w/lf/package/dist/leaflet.js'});if(/leaflet.min.css/.test(u))return r.fulfill({path:'/tmp/w/lf/package/dist/leaflet.css'});r.abort();});
 await p.goto('file:///home/user/simulateur-acces.html');await p.waitForTimeout(700);return p;};
const T=(p,s)=>p.locator(s).innerText();
const p=await go({width:1360,height:850});console.log(await T(p,'.hero'),'|',await T(p,'#ecart'));await p.screenshot({path:'/tmp/w/u1.png'});
for(let i=0;i<4;i++){await p.click(`[data-ex="${i}"]`);await p.waitForTimeout(450);console.log(i,(await T(p,'.hero')).replace(/\n/g,' '));await p.click('#garder');if(i==1)await p.screenshot({path:'/tmp/w/u2.png'});}
await p.click('#vider');await p.selectOption('#mode','pied');
await p.click('[data-outil=site]');await p.mouse.click(900,400);await p.waitForTimeout(200);console.log('site',(await T(p,'.hero')).replace(/\n/g,' '),await p.inputValue('.item input'));
await p.click('[data-outil=lien]');await p.mouse.click(800,300);await p.waitForTimeout(350);await p.mouse.click(860,360);await p.waitForTimeout(350);await p.mouse.dblclick(930,330);await p.waitForTimeout(200);console.log('lien',await p.locator('.item').count(),(await T(p,'#items')).slice(0,200));
await p.click('[data-outil=velo]');await p.mouse.click(700,300);await p.waitForTimeout(350);await p.mouse.click(1000,500);await p.waitForTimeout(200);await p.click('#finir');await p.waitForTimeout(200);console.log('velo',(await T(p,'.hero')).replace(/\n/g,' '));
await p.locator('.item summary').last().click();await p.locator('.item select[data-f=gratuit]').last().selectOption('Gratuit');console.log((await T(p,'#six')).replace(/\n/g,' '));
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#exporter')]);await d.saveAs('/tmp/w/exp.geojson');await p.click('#vider');await p.setInputFiles('#fichier','/tmp/w/exp.geojson');await p.waitForTimeout(300);console.log('import',await p.locator('.item').count(),(await T(p,'.hero')).replace(/\n/g,' '));
await p.reload();await p.waitForTimeout(500);console.log('reload',await p.locator('.item').count());await p.locator('#comparer').scrollIntoViewIfNeeded();await p.screenshot({path:'/tmp/w/u3.png'});
await p.fill('#rue','Rue Saint-Georges');await p.keyboard.press('Enter');await p.click('#annuler');console.log('annuler',await p.locator('.item').count());
const vue=await p.evaluate(()=>document.querySelector('.leaflet-tile-loaded')!==null);console.log('tuiles',vue);const q=await go({width:390,height:800});await q.click('[data-ex="1"]');await q.waitForTimeout(400);await q.screenshot({path:'/tmp/w/m1.png'});await q.click('#methodo-btn');await q.screenshot({path:'/tmp/w/m3.png'});await q.click('#methodo-btn');await q.click('#panel-toggle');await q.waitForTimeout(400);await q.screenshot({path:'/tmp/w/m2.png'});console.log('debord',await q.evaluate(()=>document.documentElement.scrollWidth));
await b.close();})();
