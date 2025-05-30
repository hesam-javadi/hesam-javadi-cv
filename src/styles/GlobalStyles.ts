import { createGlobalStyle } from 'styled-components';

const GlobalStyles = createGlobalStyle`
  :root {
    --background: #1e1e1e;
    --foreground: #d4d4d4;
    --primary: #569cd6;
    --secondary: #9cdcfe;
    --accent: #6a9955;
    --error: #f44747;
    --warning: #ce9178;
    --comment: #608b4e;
    --keyword: #c586c0;
    --string: #ce9178;
    --number: #b5cea8;
    --type: #4ec9b0;
    --function: #dcdcaa;
    --variable: #9cdcfe;
    --header-height: 60px;
    --scrollbar-width: 10px;
    --scrollbar-track: #282828;
    --scrollbar-thumb: #3e3e3e;
    --scrollbar-thumb-hover: #505050;
    --cursor-size: 24px;
    --cursor-border: 2px;
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    cursor: none !important; /* Hide default cursor */
  }

  /* Touch device overrides */
  .touch-device * {
    cursor: auto !important;
  }

  /* Media query for touch devices */
  @media (hover: none) and (pointer: coarse) {
    * {
      cursor: auto !important;
    }
    .cursor, .cursor-dot {
      display: none !important;
    }
  }

  html {
    scroll-behavior: auto;
  }

  body {
    font-family: 'JetBrains Mono', 'Fira Code', monospace, 'Segoe UI', 'Roboto', 'Oxygen',
      'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
    background-color: var(--background);
    color: var(--foreground);
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    font-size: 16px;
  }

  /* Custom Scrollbar */
  ::-webkit-scrollbar {
    width: var(--scrollbar-width);
    height: var(--scrollbar-width);
  }

  ::-webkit-scrollbar-track {
    background: var(--scrollbar-track);
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb {
    background: var(--scrollbar-thumb);
    border-radius: 4px;
    border: 2px solid var(--scrollbar-track);
  }

  ::-webkit-scrollbar-thumb:hover {
    background: var(--scrollbar-thumb-hover);
    border: 2px solid rgba(86, 156, 214, 0.3);
  }

  ::-webkit-scrollbar-corner {
    background: var(--scrollbar-track);
  }

  /* Active scrollbar - when user is scrolling */
  ::-webkit-scrollbar-thumb:active {
    background: rgba(86, 156, 214, 0.6);
  }

  /* For Firefox */
  * {
    scrollbar-width: thin;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
  }

  /* Custom Selection Color */
  ::selection {
    background-color: rgba(86, 156, 214, 0.3);
    color: var(--foreground);
  }

  a {
    color: var(--primary);
    text-decoration: none;
    transition: color 0.3s ease;
    
    &:hover {
      color: var(--secondary);
    }
  }

  h1, h2, h3, h4, h5, h6 {
    color: var(--primary);
    margin-bottom: 1rem;
    font-weight: 600;
  }

  h1 {
    font-size: 2.5rem;
    
    @media (max-width: 768px) {
      font-size: 2rem;
    }
  }

  h2 {
    font-size: 2rem;
    
    @media (max-width: 768px) {
      font-size: 1.75rem;
    }
  }

  h3 {
    font-size: 1.75rem;
    
    @media (max-width: 768px) {
      font-size: 1.5rem;
    }
  }

  p {
    margin-bottom: 1rem;
  }

  /* For code-like sections */
  pre, code {
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    background-color: #2d2d2d;
    border-radius: 4px;
    padding: 0.2rem 0.4rem;
  }

  pre {
    padding: 1rem;
    overflow-x: auto;
  }

  /* Container for sections */
  .container {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 1.5rem;
  }

  /* For smooth scrolling with anchor links */
  section {
    padding: 4rem 0;
  }

  button {
    background-color: var(--primary);
    color: var(--background);
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 4px;
    cursor: pointer;
    font-family: inherit;
    transition: background-color 0.3s ease;
    
    &:hover {
      background-color: var(--secondary);
    }
  }

  /* Custom Cursor */
  .cursor {
    width: var(--cursor-size);
    height: var(--cursor-size);
    background: transparent;
    border: var(--cursor-border) solid var(--primary);
    border-radius: 4px;
    position: fixed;
    pointer-events: none;
    z-index: 9999;
    transition: all 0.2s ease;
    transform: translate(-50%, -50%) rotate(45deg);
    box-shadow: 0 0 10px rgba(86, 156, 214, 0.2);
  }

  .cursor-dot {
    width: 6px;
    height: 6px;
    background: var(--primary);
    border-radius: 50%;
    position: fixed;
    pointer-events: none;
    z-index: 9999;
    transition: all 0.2s ease;
    transform: translate(-50%, -50%);
    box-shadow: 0 0 5px var(--primary);
  }

  /* Cursor states */
  .cursor.hover {
    transform: translate(-50%, -50%) rotate(45deg) scale(1.2);
    border-color: var(--secondary);
    box-shadow: 0 0 15px rgba(156, 220, 254, 0.3);
    background: rgba(86, 156, 214, 0.05);
  }

  .cursor.click {
    transform: translate(-50%, -50%) rotate(45deg) scale(0.8);
    border-color: var(--accent);
  }

  .cursor-dot.hover {
    transform: translate(-50%, -50%) scale(0.8);
    background: var(--secondary);
    box-shadow: 0 0 8px var(--secondary);
  }

  .cursor-dot.click {
    transform: translate(-50%, -50%) scale(0.4);
    background: var(--accent);
  }

  /* Interactive elements */
  a, button, [role="button"], input, textarea, select {
    cursor: none !important;
  }
  
  /* Text elements */
  p, h1, h2, h3, h4, h5, h6, span, div:not([role="button"]), li, blockquote, code {
    cursor: none !important; /* Hide default cursor even on text */
  }

  /* Elements with text content should show custom text cursor but hide default */
  .text-content, article, section p, .description, .content {
    cursor: none !important; /* Hide default cursor even on text */
  }

  /* Disable custom cursor on mobile */
  @media (max-width: 768px) {
    * {
      cursor: auto !important;
    }
    .cursor, .cursor-dot {
      display: none;
    }
  }
`;

export default GlobalStyles; 