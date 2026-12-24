/** Маленькие страницы, которые открываются без входа на сайт. */
const escape = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function page(title: string, text: string, link?: { href: string; label: string }): string {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${escape(title)}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;box-sizing:border-box;color:#eef3ff;font:400 17px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;background:radial-gradient(900px 600px at 10% 0,rgba(40,98,255,.5),transparent 64%),radial-gradient(900px 600px at 100% 10%,rgba(140,60,255,.45),transparent 62%),#070e34}
main{max-width:460px;padding:28px;border:1.5px solid transparent;border-radius:24px;background:linear-gradient(180deg,#16235f,#0a1236) padding-box,linear-gradient(125deg,#2ee6ff,#4d7dff 42%,#b14dff) border-box;box-shadow:0 0 52px rgba(76,104,255,.42)}
h1{margin:0 0 12px;font-size:25px;line-height:1.25}p{margin:0;color:#c4d0f2;white-space:pre-line;overflow-wrap:anywhere}
a{display:inline-block;margin-top:22px;padding:13px 20px;border-radius:14px;background:linear-gradient(100deg,#2563ff,#7038ff);box-shadow:0 0 30px rgba(82,92,255,.6);color:#fff;font-weight:600;text-decoration:none}</style></head>
<body><main><h1>${escape(title)}</h1><p>${escape(text)}</p>${link ? `<a href="${escape(link.href)}">${escape(link.label)}</a>` : ""}</main></body></html>`;
}
