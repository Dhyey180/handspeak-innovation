// Optional UI build. Run npm install --no-save typescript first.
const fs = require('node:fs')
const ts = require('typescript')
const src = fs.readFileSync('src/Interface.jsx','utf8')
const out = ts.transpileModule(src,{fileName:'Interface.jsx',reportDiagnostics:true,compilerOptions:{
 jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.ESNext
}})
for (const d of out.diagnostics) console.error(ts.flattenDiagnosticMessageText(d.messageText,' '),d.start)
if (out.diagnostics.length) process.exit(1)
fs.writeFileSync('web/ui.js',out.outputText)

