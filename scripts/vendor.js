const fs=require('fs');fs.mkdirSync('www/vendor',{recursive:true});
const cp=(from,to)=>fs.copyFileSync('node_modules/'+from,'www/vendor/'+to);
cp('exceljs/dist/exceljs.min.js','exceljs.min.js');
cp('jspdf/dist/jspdf.umd.min.js','jspdf.umd.min.js');
cp('material-symbols/material-symbols-rounded.woff2','symbols.woff2');
const r='@fontsource-variable/roboto-flex/files/roboto-flex-';
cp(r+'latin-wght-normal.woff2','roboto.woff2');cp(r+'latin-ext-wght-normal.woff2','roboto-ext.woff2');
const face=(n,f,x='')=>`@font-face{font-family:"${n}";src:url(./${f}) format("woff2");font-weight:100 900;${x}}\n`;
fs.writeFileSync('www/vendor/fonts.css',face('Roboto Flex','roboto.woff2')+face('Roboto Flex','roboto-ext.woff2','unicode-range:U+0100-02FF,U+20A0-20CF;')+face('Material Symbols Rounded','symbols.woff2','font-display:block;'));
