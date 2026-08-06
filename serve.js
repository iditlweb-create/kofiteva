/* שרת מקומי לאתר קופיטבע + קליטת הערות מהדף */
const http = require('http');
const fs   = require('fs');
const path = require('path');

const ROOT  = path.join(__dirname, 'site');
const NOTES = path.join(__dirname, 'הערות-לקלוד.md');
const JSONF = path.join(__dirname, 'notes.json');
const PORT  = Number(process.argv[2]) || 8080;

const TYPES = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',   '.json':'application/json; charset=utf-8',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.woff':'font/woff', '.otf':'font/otf', '.ttf':'font/ttf',
  '.mp4':'video/mp4', '.ico':'image/x-icon'
};

function writeNotes(payload){
  fs.writeFileSync(JSONF, JSON.stringify(payload, null, 2), 'utf8');
  const when = new Date().toLocaleString('he-IL');
  let md = `# הערות מהאתר\n\nנשלח: ${when} · מסך: ${payload.viewport} · ${payload.notes.length} הערות\n\n`;
  payload.notes.forEach((n, i) => {
    md += `## ${i + 1}. ${n.section}\n`;
    md += `- **ההערה:** ${n.text}\n`;
    md += `- **אלמנט:** \`${n.element}\`\n`;
    md += `- **סלקטור:** \`${n.selector}\`\n`;
    if (n.content) md += `- **הטקסט באלמנט:** "${n.content}"\n`;
    md += `\n`;
  });
  fs.writeFileSync(NOTES, md, 'utf8');
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);

  if (req.method === 'POST' && url === '/api/notes') {
    let body = '';
    req.on('data', c => {
      body += c;
      if (body.length > 2e6) { req.destroy(); }
    });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!payload || !Array.isArray(payload.notes)) throw new Error('bad payload');
        writeNotes(payload);
        console.log(`\n📝  התקבלו ${payload.notes.length} הערות → ${path.basename(NOTES)}`);
        payload.notes.forEach((n, i) => console.log(`   ${i + 1}. [${n.section}] ${n.text}`));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, saved: payload.notes.length }));
      } catch (e) {
        res.writeHead(400); res.end('bad request');
      }
    });
    return;
  }

  let rel = url === '/' ? '/index.html' : url;
  const file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
    const ext = path.extname(file).toLowerCase();
    /* markup and scripts always fresh; frames and fonts cached hard */
    const cache = ['.html', '.js', '.css'].includes(ext)
      ? 'no-cache, must-revalidate'
      : 'public, max-age=604800';
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': cache
    });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, () => {
  console.log(`\n  קופיטבע  →  http://localhost:${PORT}`);
  console.log(`  ההערות יישמרו אל: ${NOTES}\n`);
});
