const fs = require('fs');
if (!fs.existsSync('scratch')) fs.mkdirSync('scratch');

fetch('https://zapflow-app-one.vercel.app/chat')
  .then(r => r.text())
  .then(async t => {
    const matches = [...t.matchAll(/href=["']([^"']+\.m?js)["']/g)].map(m => m[1]);
    for(const m of matches) {
      const url = m.startsWith('http') ? m : 'https://zapflow-app-one.vercel.app' + (m.startsWith('/') ? '' : '/') + m;
      const js = await fetch(url).then(r => r.text());
      const filename = m.split('/').pop();
      fs.writeFileSync('scratch/'+filename, js);
      console.log('Saved '+filename);
    }
    console.log('Done');
  });
