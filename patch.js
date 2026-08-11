const fs = require('fs');
const p = 'packages/shared-features/src/design-time/components/capability-ai-generators.tsx';
let txt = fs.readFileSync(p, 'utf8');

txt = txt.replace(/<Textarea\s*\r?\n\s*placeholder={`e\.g\. Generate 3 \$\{itemLabel\.toLowerCase\(\)\} related to error handling\.\.\.`}\s*\r?\n\s*value={prompt}\s*\r?\n\s*onChange={e => setPrompt\(e\.target\.value\)}\s*\r?\n\s*className="min-h-\[100px\]"\s*\r?\n\s*\/>/g, 
`<Textarea 
              placeholder={\`e.g. Generate 3 \${itemLabel.toLowerCase()} related to error handling...\`} 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {(SUGGESTED_PROMPTS.L3List[domain as keyof typeof SUGGESTED_PROMPTS.L3List] || []).map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>`);

txt = txt.replace(/<Textarea\s*\r?\n\s*placeholder="e\.g\. Generate 3 positive and 2 negative edge cases\.\.\."\s*\r?\n\s*value={prompt}\s*\r?\n\s*onChange={e => setPrompt\(e\.target\.value\)}\s*\r?\n\s*className="min-h-\[100px\]"\s*\r?\n\s*\/>/g, 
`<Textarea 
              placeholder="e.g. Generate 3 positive and 2 negative edge cases..." 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)}
              className="min-h-[100px]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_PROMPTS.TestCases.map((suggestion, i) => (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="cursor-pointer hover:bg-secondary/80 font-normal text-xs transition-colors"
                  onClick={() => setPrompt(suggestion)}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>`);

fs.writeFileSync(p, txt);
console.log('done');
