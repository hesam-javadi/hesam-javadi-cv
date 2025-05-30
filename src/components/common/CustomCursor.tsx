import React, { useEffect, useState, useRef } from 'react';
import styled from 'styled-components';

const CursorRing = styled.div`
  width: var(--cursor-size);
  height: var(--cursor-size);
  background: transparent;
  border: var(--cursor-border) solid var(--primary);
  border-radius: 4px;
  position: fixed;
  pointer-events: none;
  z-index: 9999;
  will-change: transform;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  transform: translate(-50%, -50%) rotate(45deg);
  box-shadow: 0 0 10px rgba(86, 156, 214, 0.2);

  &.hover {
    border-color: var(--secondary);
    box-shadow: 0 0 15px rgba(156, 220, 254, 0.3);
    background: rgba(86, 156, 214, 0.05);
  }

  &.click {
    border-color: var(--accent);
  }

  &.text {
    width: 4px;
    height: 24px;
    border-radius: 1px;
    border: none;
    background: var(--primary);
    box-shadow: 0 0 8px rgba(86, 156, 214, 0.3);
    opacity: 0.8;
    transform: translate(-50%, -50%) rotate(0deg);
  }
`;

const CursorDot = styled.div`
  width: 6px;
  height: 6px;
  background: var(--primary);
  border-radius: 50%;
  position: fixed;
  pointer-events: none;
  z-index: 9999;
  will-change: transform;
  transition: background 0.2s ease, box-shadow 0.2s ease;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 5px var(--primary);

  &.hover {
    background: var(--secondary);
    box-shadow: 0 0 8px var(--secondary);
  }

  &.click {
    background: var(--accent);
  }

  &.text {
    opacity: 0;
  }
`;

const CustomCursor: React.FC = () => {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isOverText, setIsOverText] = useState(false);
  
  // Check if device is touch-enabled
  useEffect(() => {
    const detectTouch = () => {
      if (
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (navigator as any).msMaxTouchPoints > 0
      ) {
        setIsTouchDevice(true);
        
        // Remove 'cursor: none' from all elements if touch device
        document.body.classList.add('touch-device');
        const style = document.createElement('style');
        style.textContent = '* { cursor: auto !important; }';
        document.head.appendChild(style);
      }
    };
    
    detectTouch();
  }, []);
  
  // Only set up cursor if not a touch device
  useEffect(() => {
    if (isTouchDevice) return;
    
    const updatePosition = (e: MouseEvent) => {
      // Use requestAnimationFrame for smoother updates
      requestAnimationFrame(() => {
        if (ringRef.current) {
          // Check if cursor is over text element
          const elementUnderCursor = document.elementFromPoint(e.clientX, e.clientY);
          
          // More precise text content detection
          let isActuallyOverText = false;
          
          if (elementUnderCursor) {
            // First check if this element or any parent is a button or interactive element
            // If so, we should NOT show the text cursor
            let isInteractiveElement = false;
            let currentEl: Element | null = elementUnderCursor;
            
            while (currentEl && !isInteractiveElement) {
              const tagName = currentEl.tagName.toUpperCase();
              if (
                tagName === 'BUTTON' || 
                tagName === 'A' || 
                tagName === 'INPUT' || 
                tagName === 'TEXTAREA' || 
                tagName === 'SELECT' ||
                (currentEl.hasAttribute('role') && (
                  currentEl.getAttribute('role') === 'button' ||
                  currentEl.getAttribute('role') === 'link'
                ))
              ) {
                isInteractiveElement = true;
              }
              currentEl = currentEl.parentElement;
            }
            
            // Only proceed with text detection if not an interactive element
            if (!isInteractiveElement) {
              // Check if element has text content directly (not just containing elements)
              const elementText = elementUnderCursor.textContent || '';
              const tagName = elementUnderCursor.tagName.toUpperCase();
              
              // Range and selection to check if cursor is over actual text content
              try {
                // Only proceed with text detection for elements that typically contain text
                if (['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'LI', 'BLOCKQUOTE', 'CODE', 'EM', 'STRONG', 'B', 'I', 'LABEL', 'TD', 'TH', 'FIGCAPTION', 'SMALL'].includes(tagName)) {
                  // 1. Check if element has direct text (not just whitespace)
                  if (elementText.trim().length > 0) {
                    // 2. Try to get the actual text node
                    const textRects = [];
                    
                    // Get all text nodes within this element
                    const walkNodes = document.createTreeWalker(
                      elementUnderCursor,
                      NodeFilter.SHOW_TEXT,
                      null
                    );
                    
                    let textNode;
                    while(textNode = walkNodes.nextNode()) {
                      if (textNode.textContent && textNode.textContent.trim().length > 0) {
                        // Create a range for this text node
                        const range = document.createRange();
                        range.selectNodeContents(textNode);
                        
                        // Get client rects for this text range
                        const rects = Array.from(range.getClientRects());
                        textRects.push(...rects);
                      }
                    }
                    
                    // 3. Check if cursor is within any of these text rectangles
                    isActuallyOverText = textRects.some(rect => 
                      e.clientX >= rect.left && 
                      e.clientX <= rect.right && 
                      e.clientY >= rect.top && 
                      e.clientY <= rect.bottom
                    );
                  }
                }
              } catch (error) {
                // Fallback to simpler detection if the advanced method fails
                isActuallyOverText = false;
              }
            }
          }
          
          const newIsOverText = isActuallyOverText;
          if (newIsOverText !== isOverText) {
            setIsOverText(newIsOverText);
          }
          
          // Apply text cursor style if over text
          if (newIsOverText) {
            ringRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
          } else {
            ringRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%) rotate(45deg) ${
              isHovering ? 'scale(1.2)' : isClicking ? 'scale(0.8)' : 'scale(1)'
            }`;
          }
        }
        
        if (dotRef.current) {
          dotRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%) ${
            isHovering ? 'scale(0.8)' : isClicking ? 'scale(0.4)' : 'scale(1)'
          }`;
        }
      });
    };

    // Use passive: true for better performance
    const handleMouseDown = () => {
      setIsClicking(true);
      
      // Immediately apply click scale transformation
      if (ringRef.current && dotRef.current) {
        const currentRingTransform = ringRef.current.style.transform;
        const currentDotTransform = dotRef.current.style.transform;
        
        // Update transform for click state without waiting for mouse movement
        if (currentRingTransform && !isOverText) {
          ringRef.current.style.transform = currentRingTransform.replace(/scale\([^)]*\)|$/, 'scale(0.8)');
        }
        
        if (currentDotTransform) {
          dotRef.current.style.transform = currentDotTransform.replace(/scale\([^)]*\)|$/, 'scale(0.4)');
        }
      }
    };
    
    const handleMouseUp = () => {
      setIsClicking(false);
      
      // Immediately remove click scale transformation
      if (ringRef.current && dotRef.current) {
        const currentRingTransform = ringRef.current.style.transform;
        const currentDotTransform = dotRef.current.style.transform;
        
        // Update transform for non-click state without waiting for mouse movement
        if (currentRingTransform && !isOverText) {
          ringRef.current.style.transform = currentRingTransform.replace(/scale\([^)]*\)/, isHovering ? 'scale(1.2)' : 'scale(1)');
        }
        
        if (currentDotTransform) {
          dotRef.current.style.transform = currentDotTransform.replace(/scale\([^)]*\)/, isHovering ? 'scale(0.8)' : 'scale(1)');
        }
      }
    };

    const handleMouseEnter = () => {
      if (!isOverText) setIsHovering(true);
    };
    
    const handleMouseLeave = () => {
      if (!isOverText) setIsHovering(false);
    };

    window.addEventListener('mousemove', updatePosition, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });

    // Throttle the event listener attachment 
    const attachInteractiveListeners = () => {
      const interactiveElements = document.querySelectorAll('a, button, [role="button"], input, textarea, select');
      interactiveElements.forEach(element => {
        element.addEventListener('mouseenter', handleMouseEnter, { passive: true });
        element.addEventListener('mouseleave', handleMouseLeave, { passive: true });
      });
    };

    // Delay event attachment to reduce initial load
    setTimeout(attachInteractiveListeners, 500);

    return () => {
      window.removeEventListener('mousemove', updatePosition);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      
      const interactiveElements = document.querySelectorAll('a, button, [role="button"], input, textarea, select');
      interactiveElements.forEach(element => {
        element.removeEventListener('mouseenter', handleMouseEnter);
        element.removeEventListener('mouseleave', handleMouseLeave);
      });
    };
  }, [isHovering, isClicking, isTouchDevice, isOverText]);

  // Don't render cursor components on touch devices
  if (isTouchDevice) return null;

  return (
    <>
      <CursorRing
        ref={ringRef}
        className={`${isHovering ? 'hover' : ''} ${isClicking ? 'click' : ''} ${isOverText ? 'text' : ''}`}
      />
      <CursorDot
        ref={dotRef}
        className={`${isHovering ? 'hover' : ''} ${isClicking ? 'click' : ''} ${isOverText ? 'text' : ''}`}
      />
    </>
  );
};

export default CustomCursor; 