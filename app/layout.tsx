import { Plus_Jakarta_Sans, Geist_Mono } from 'next/font/google';
import { Providers } from '@/components/Providers';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${geistMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="antialiased min-h-screen bg-background text-foreground"
      >
        <Providers>{children}</Providers>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){function c(r){if(!r||r.nodeType!==1)return;if(r.hasAttribute('bis_skin_checked'))r.removeAttribute('bis_skin_checked');if(r.hasAttribute('bis_register'))r.removeAttribute('bis_register');}document.querySelectorAll('[bis_skin_checked],[bis_register]').forEach(c);if(typeof MutationObserver!=='undefined'){var o=new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='attributes')c(m.target);else if(m.addedNodes){for(var j=0;j<m.addedNodes.length;j++){var n=m.addedNodes[j];c(n);if(n.querySelectorAll)n.querySelectorAll('[bis_skin_checked],[bis_register]').forEach(c);}}}});o.observe(document.documentElement,{attributes:true,attributeFilter:['bis_skin_checked','bis_register'],childList:true,subtree:true});setTimeout(function(){o.disconnect();},3000);}})();`,
          }}
        />
      </body>
    </html>
  );
}
