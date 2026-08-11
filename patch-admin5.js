const fs = require('fs');
const fileAdmin = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let codeAdmin = fs.readFileSync(fileAdmin, 'utf8');

// Fix listModels casting
codeAdmin = codeAdmin.replace(
  /const publicModels = rawModels[\s\S]*?blueprintMetadataMap\.get\(model\.name\);[\s\S]*?return \{[\s\S]*?\};[\s\S]*?\}\);/g,
  (match) => match + ' as any[];'
);

fs.writeFileSync(fileAdmin, codeAdmin);
console.log('Fixed listModels casting in admin.controller.ts');

const fileSchema = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/services/schema.compiler.ts';
let codeSchema = fs.readFileSync(fileSchema, 'utf8');
codeSchema = codeSchema.replace(/app\.tenantId/g, '(app as any).tenantId');
fs.writeFileSync(fileSchema, codeSchema);
console.log('Fixed tenantId in schema.compiler.ts');
