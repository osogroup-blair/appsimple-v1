const fs = require('fs');
const file = 'c:/Users/blair/OneDrive/Documents/app-simple/services/api-gateway/src/controllers/admin.controller.ts';
let code = fs.readFileSync(file, 'utf8');

code = code.replace(
  /isReadOnly: false,\s*hasDefaultValue: false\s*\}\)\) : \[\]\s*\}\);/g,
  `isReadOnly: false,
          hasDefaultValue: false
        })) : []
      } as any);`
);

fs.writeFileSync(file, code);
console.log('Fixed as any typescript errors in admin.controller.ts');
