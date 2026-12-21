import React from "react";

function inlineMarkdown(text, keyPrefix) {
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*[^*\n]+\*|_[^_\n]+_)/g;
  const result = [];
  let cursor = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    if (match.index > cursor) result.push(text.slice(cursor, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (token.startsWith("**") || token.startsWith("__")) result.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("`")) result.push(<code key={key}>{token.slice(1, -1)}</code>);
    else if (token.startsWith("*") || token.startsWith("_")) result.push(<em key={key}>{token.slice(1, -1)}</em>);
    else {
      const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      result.push(link ? <a key={key} href={link[2]} target="_blank" rel="noreferrer noopener">{link[1]}</a> : token);
    }
    cursor = match.index + token.length;
  }
  if (cursor < text.length) result.push(text.slice(cursor));
  return result;
}

function specialLine(line) {
  return /^(#{1,6}\s|>\s?|[-*+]\s|\d+\.\s|```|(?:---+|___+|\*\*\*+)$)/.test(line);
}

export default function MarkdownBody({ content = "" }) {
  const lines = content.replace(/\r/g, "").split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trim().startsWith("```")) {
      const language = line.trim().slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<pre key={`code-${i}`} data-language={language || undefined}><code>{code.join("\n")}</code></pre>);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const Tag = `h${heading[1].length}`;
      blocks.push(<Tag key={`heading-${i}`}>{inlineMarkdown(heading[2], `heading-${i}`)}</Tag>);
      i++;
      continue;
    }
    if (/^(---+|___+|\*\*\*+)$/.test(line.trim())) { blocks.push(<hr key={`hr-${i++}`} />); continue; }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={`quote-${i}`}>{quote.map((part, j) => <p key={j}>{inlineMarkdown(part, `quote-${i}-${j}`)}</p>)}</blockquote>);
      continue;
    }
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const items = [];
      while (i < lines.length) {
        const item = lines[i].match(isOrdered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/);
        if (!item) break;
        items.push(item[1]);
        i++;
      }
      const List = isOrdered ? "ol" : "ul";
      blocks.push(<List key={`list-${i}`}>{items.map((item, j) => <li key={j}>{inlineMarkdown(item, `list-${i}-${j}`)}</li>)}</List>);
      continue;
    }
    const paragraph = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !specialLine(lines[i])) paragraph.push(lines[i++]);
    blocks.push(<p key={`paragraph-${i}`}>{paragraph.map((part, j) => <React.Fragment key={j}>{j > 0 && " "}{inlineMarkdown(part, `paragraph-${i}-${j}`)}</React.Fragment>)}</p>);
  }
  return <div className="markdown-body">{blocks}</div>;
}
