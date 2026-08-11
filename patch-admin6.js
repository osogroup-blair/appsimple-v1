const fs = require('fs');
const fileAdmin = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let codeAdmin = fs.readFileSync(fileAdmin, 'utf8');

// Fix listModels casting syntax
codeAdmin = codeAdmin.replace(/\}\);\s*as any\[\];/g, '}) as any[];');

fs.writeFileSync(fileAdmin, codeAdmin);
console.log('Fixed syntax in admin.controller.ts');
