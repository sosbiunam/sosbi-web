const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const model=fs.readFileSync(path.join(root,'js/content-model.js'),'utf8');
fs.writeFileSync(path.join(root,'apps-script/Model.gs'),model);
const adminPath=path.join(root,'apps-script/Admin.html');
const admin=fs.readFileSync(adminPath,'utf8').replace(/<!-- MODEL START -->[\s\S]*?<!-- MODEL END -->/,'<!-- MODEL START --><script>\n'+model+'\n</script><!-- MODEL END -->');
fs.writeFileSync(adminPath,admin);fs.writeFileSync(path.join(root,'admin/index.html'),admin);
fs.writeFileSync(path.join(root,'apps-script/Seed.html'),fs.readFileSync(path.join(root,'data/site-content.json')));
console.log('Modelo, editor y datos iniciales sincronizados.');
