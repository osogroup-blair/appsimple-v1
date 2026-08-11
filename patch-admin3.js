const fs = require('fs');
const file = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let code = fs.readFileSync(file, 'utf8');

// Fix 1: Add missing properties to the fields array mapping in listModels & getSchema
code = code.replace(
  /isId: f\.name === 'id' \|\| f\.name === 'object_id'/g,
  `isId: f.name === 'id' || f.name === 'object_id',
          kind: 'scalar',
          isUnique: false,
          isReadOnly: false,
          hasDefaultValue: false`
);

// Fix 2: Cast app as any or remove tenantId in resolvePhysicalModelName, listModels, getSchema
code = code.replace(/app\.tenantId/g, `(app as any).tenantId`);

fs.writeFileSync(file, code);
console.log('Fixed typescript errors in admin.controller.ts');
