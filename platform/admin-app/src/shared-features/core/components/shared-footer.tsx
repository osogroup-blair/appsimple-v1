import React from 'react';
import { Link } from 'react-router-dom';

export interface SharedFooterProps {
  companyName?: string;
  links?: { label: string; href: string }[];
  showCopyright?: boolean;
}

export function SharedFooter({ 
  companyName = "Platform", 
  links = [], 
  showCopyright = true 
}: SharedFooterProps) {
  return (
    <footer className="border-t bg-background/50 backdrop-blur-sm mt-auto py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        {showCopyright && (
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {companyName}. All rights reserved.
          </p>
        )}
        {links.length > 0 && (
          <nav className="flex items-center gap-6">
            {links.map((link, idx) => (
              <React.Fragment key={idx}>
                {link.href.startsWith("http") ? (
                  <a 
                    href={link.href} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link 
                    to={link.href} 
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}
