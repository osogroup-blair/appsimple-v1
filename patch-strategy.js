const fs = require('fs');
const p = 'packages/shared-features/src/design-time/utils/strategy-analyzer.ts';
let txt = fs.readFileSync(p, 'utf8');

txt = txt.replace(/targetId\?\: string;/g, `targetId?: string;
  targetEntity?: 'capability' | 'function';
  aiAssist?: {
    dialogType: 'L1Details' | 'L2List' | 'L2Details' | 'L3List' | 'AcceptanceCriteria';
    domain: string;
    entityName: string;
    entityId: string;
    itemDescription?: string;
  };`);

txt = txt.replace(/\.\.\.\(s\.capabilities\?\.foundations \|\| \[\]\),?/g, '');
txt = txt.replace(/\.\.\.\(s\.functions\?\.subsystems \|\| \[\]\),?/g, '');
txt = txt.replace(/\.\.\.\(s\.details\?\.configurations \|\| \[\]\),?/g, '');

txt = txt.replace(/missingItems\.push\(\{ id: \`l1-req-\$\{l1\.capability_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l1-req-\${l1.capability_id}\`, 
        category: 'Domain Model', 
        message: \`L1 Capability "\${l1.name || l1.capability_id}" is missing name or description\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'capability',
        targetId: l1.capability_id,
        aiAssist: { dialogType: 'L1Details', domain: l1.domain, entityName: l1.name || 'Capability', entityId: l1.capability_id }
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l1-empty-\$\{l1\.capability_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l1-empty-\${l1.capability_id}\`, 
        category: 'Domain Model', 
        message: \`L1 Capability "\${l1.name || l1.capability_id}" has no L2 Functions defined\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'capability',
        targetId: l1.capability_id,
        aiAssist: { dialogType: 'L2List', domain: l1.domain, entityName: l1.name || 'Capability', entityId: l1.capability_id }
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l2-req-\$\{l2\.function_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l2-req-\${l2.function_id}\`, 
        category: 'Domain Model', 
        message: \`L2 Function "\${l2.name || l2.function_id}" is missing name or description\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'function',
        targetId: l2.function_id,
        aiAssist: { dialogType: 'L2Details', domain: l2.domain, entityName: l2.name || 'Function', entityId: l2.function_id }
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l2-empty-\$\{l2\.function_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l2-empty-\${l2.function_id}\`, 
        category: 'Domain Model', 
        message: \`L2 Function "\${l2.name || l2.function_id}" has no L3 Details defined\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'function',
        targetId: l2.function_id,
        aiAssist: { dialogType: 'L3List', domain: l2.domain, entityName: l2.name || 'Function', entityId: l2.function_id }
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l3-req-\$\{l3\.detail_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l3-req-\${l3.detail_id}\`, 
        category: 'Domain Model', 
        message: \`L3 Detail "\${l3.detail_id}" is missing a name\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'function',
        targetId: l2Parent ? l2Parent.function_id : undefined 
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l3-ac-\$\{l3\.detail_id\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
        id: \`l3-ac-\${l3.detail_id}\`, 
        category: 'Domain Model', 
        message: \`L3 Detail "\${l3.name || l3.detail_id}" has no L4 Acceptance Criteria\`, 
        actionType: 'navigate_to_entity', 
        targetEntity: 'function',
        targetId: l2Parent ? l2Parent.function_id : undefined,
        aiAssist: { dialogType: 'AcceptanceCriteria', domain: l3.domain, entityName: l3.name || 'Detail', entityId: l3.detail_id, itemDescription: l3.description }
      });`);

txt = txt.replace(/missingItems\.push\(\{ id: \`l4-req-\$\{ac\.ac_id \|\| idx\}\`,[^\}]+\}\);/g, 
`missingItems.push({ 
            id: \`l4-req-\${ac.ac_id || idx}\`, 
            category: 'Domain Model', 
            message: \`L4 Acceptance Criteria #\${idx + 1} for "\${l3.name || l3.detail_id}" is incomplete\`, 
            actionType: 'navigate_to_entity', 
            targetEntity: 'function',
            targetId: l2Parent ? l2Parent.function_id : undefined 
          });`);

// Fix empty array trailing commas
txt = txt.replace(/,\n\s*\]/g, '\n  ]');

fs.writeFileSync(p, txt);
console.log('done');
