import React from 'react';

export function LessonInline({ text }: { text: string }) {
 const parts = text.split(/(<(?:strong|em|u)>[^<>]+<\/(?:strong|em|u)>)/g);
 return parts.map((part, index) => {
  const mark = /^<(strong|em|u)>([^<>]+)<\/\1>$/.exec(part);
  if (!mark) return part;
  const tag = mark[1] as 'strong' | 'em' | 'u';
  return React.createElement(tag, { key: index }, mark[2]);
 });
}

export function LessonProse({ text, className }: { text: string; className?: string }) {
 return text.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
  <p className={className} key={index}><LessonInline text={paragraph.replace(/\s*\n\s*/g, ' ')} /></p>
 ));
}
