import { useState } from 'react';
import { Button } from '@appsimple/ui';

interface SnippetViewerProps {
  method?: string;
  schemaId: string;
  path: string;
}

export function SnippetViewer({ method = 'GET', schemaId, path }: SnippetViewerProps) {
  const [copied, setCopied] = useState(false);

  const url = `http://localhost:11400/mock/${schemaId}${path.startsWith('/') ? path : `/${path}`}`;
  
  const snippet = `fetch('${url}', {\n  method: '${method}',\n  headers: {\n    'Accept': 'application/json'\n  }\n})\n  .then(response => response.json())\n  .then(data => console.log(data))\n  .catch(error => console.error('Error:', error));`;

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-card border rounded-md overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b">
        <h3 className="text-sm font-semibold">Integrate Mock Snippet</h3>
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy Snippet'}
        </Button>
      </div>
      <div className="flex-1 p-4 bg-black/90 text-green-400 font-mono text-sm overflow-auto">
        <pre>
          <code>{snippet}</code>
        </pre>
      </div>
    </div>
  );
}
