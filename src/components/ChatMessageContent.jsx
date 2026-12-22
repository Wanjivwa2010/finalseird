import React from 'react'
import { AlertTriangle, HelpCircle } from 'lucide-react'

// Safe, zero-dependency React Markdown renderer for chat responses.
// Renders strictly React JSX elements (never uses dangerouslySetInnerHTML).

function isSafeHref(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'tel:'
  } catch {
    return false
  }
}

function renderInline(text, keyPrefix = 'in') {
  if (!text) return null
  const nodes = []
  // Order matters: code, links, bold-italic, bold, italic
  const tokenRe =
    /(`[^`]+`)|(\[[^\]]+\]\([^)]+\))|(\*\*\*[^*]+\*\*\*)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(__[^_]+__)/g
  let lastIndex = 0
  let match
  let idx = 0

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    const key = `${keyPrefix}-${idx++}`

    if (token.startsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[0.85em] text-[var(--text)]"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const href = linkMatch[2].trim()
        const external = href.startsWith('http://') || href.startsWith('https://')
        nodes.push(
          <a
            key={key}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="text-[var(--accent)] font-medium underline underline-offset-2 hover:text-[var(--accent-hover)]"
          >
            {linkMatch[1]}
          </a>
        )
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token)
      }
    } else if (token.startsWith('***')) {
      nodes.push(
        <strong key={key} className="font-semibold italic text-[var(--text)]">
          {token.slice(3, -3)}
        </strong>
      )
    } else if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--text)]">
          {token.slice(2, -2)}
        </strong>
      )
    } else if (token.startsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      )
    }

    lastIndex = tokenRe.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }
  return nodes
}

function classifyHeading(title) {
  const lower = title.toLowerCase()
  if (
    /red[- ]flag|emergency|urgent care|warning sign|seek immediate|danger sign|call 991|go to a hospital immediately/.test(
      lower
    )
  ) {
    return 'danger'
  }
  if (/clarifying question|quick question|questions to help|before i advise|a few quick questions/.test(lower)) {
    return 'questions'
  }
  return 'default'
}

function parseBlocks(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push({ type: 'code', text: codeLines.join('\n') })
      continue
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    // Markdown heading (# ## ### ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+?)\s*#*$/)
    if (headingMatch) {
      const cleanTitle = headingMatch[2].replace(/^\*\*(.+)\*\*$/, '$1').replace(/:$/, '')
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: cleanTitle })
      i++
      continue
    }

    // Standalone bold line acting as section heading (e.g. **Quick clarifying questions**)
    const boldHeadingMatch = trimmed.match(/^\*\*([^*\n]{2,90})\*\*:?$/)
    if (boldHeadingMatch) {
      blocks.push({ type: 'heading', level: 3, text: boldHeadingMatch[1].replace(/:$/, '') })
      i++
      continue
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]+\s*$/.test(lines[i + 1])
    ) {
      const parseRow = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim())
      const header = parseRow(trimmed)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]))
        i++
      }
      blocks.push({ type: 'table', header, rows })
      continue
    }

    // Ordered list (1. item)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length) {
        const line = lines[i].trim()
        const m = line.match(/^(\d+)[.)]\s+(.+)$/)
        if (!m) break
        items.push({ num: m[1], text: m[2] })
        i++
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    // Unordered list (- / * / • item)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length) {
        const line = lines[i].trim()
        const m = line.match(/^[-*•]\s+(.+)$/)
        if (!m) break
        items.push(m[1])
        i++
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') })
      continue
    }

    // Regular paragraph (merge consecutive non-special lines)
    const paraLines = [trimmed]
    i++
    while (i < lines.length) {
      const next = lines[i].trim()
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('```') ||
        next.startsWith('>') ||
        /^[-*•]\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        /^\*\*[^*\n]{2,90}\*\*:?$/.test(next) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next)
      ) {
        break
      }
      paraLines.push(next)
      i++
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') })
  }

  return blocks
}

function groupSections(blocks) {
  const sections = []
  let i = 0

  while (i < blocks.length) {
    const b = blocks[i]
    if (b.type === 'heading') {
      const tone = classifyHeading(b.text)
      if (tone === 'danger' || tone === 'questions') {
        const children = []
        i++
        while (i < blocks.length && blocks[i].type !== 'heading' && blocks[i].type !== 'hr') {
          children.push(blocks[i])
          i++
        }
        sections.push({ type: 'callout', tone, title: b.text, children })
        continue
      }
    }
    sections.push(b)
    i++
  }

  return sections
}

function renderBlock(block, key, compact) {
  const textSize = compact ? 'text-[13px]' : 'text-sm'

  switch (block.type) {
    case 'heading':
      return (
        <h4
          key={key}
          className={`font-display font-semibold tracking-tight text-[var(--text)] ${
            compact ? 'text-[13px] pt-1' : 'text-[14px] pt-1.5'
          }`}
        >
          {renderInline(block.text, key)}
        </h4>
      )

    case 'p':
      return (
        <p key={key} className={`${textSize} leading-relaxed text-[var(--text)]`}>
          {renderInline(block.text, key)}
        </p>
      )

    case 'ol':
      return (
        <ol key={key} className="space-y-2">
          {block.items.map((item, idx) => (
            <li key={`${key}-ol-${idx}`} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[rgba(var(--accent-rgb),0.22)] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {item.num}
              </span>
              <span className={`${textSize} leading-relaxed text-[var(--text)] min-w-0`}>
                {renderInline(item.text, `${key}-ol-${idx}`)}
              </span>
            </li>
          ))}
        </ol>
      )

    case 'ul':
      return (
        <ul key={key} className="space-y-1.5">
          {block.items.map((item, idx) => (
            <li key={`${key}-ul-${idx}`} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0 mt-2"
              />
              <span className={`${textSize} leading-relaxed text-[var(--text)] min-w-0`}>
                {renderInline(item, `${key}-ul-${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      )

    case 'quote':
      return (
        <blockquote
          key={key}
          className={`rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-2 ${textSize} text-[var(--text-muted)] leading-relaxed`}
        >
          {renderInline(block.text, key)}
        </blockquote>
      )

    case 'code':
      return (
        <pre
          key={key}
          className="overflow-x-auto rounded bg-[#1F3D2B] text-[#EDE6DB] p-3 font-mono text-xs leading-relaxed"
        >
          <code>{block.text}</code>
        </pre>
      )

    case 'table':
      return (
        <div key={key} className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[var(--surface-muted)]">
              <tr>
                {block.header.map((cell, ci) => (
                  <th
                    key={`${key}-th-${ci}`}
                    className="px-3 py-2 font-semibold text-[var(--text)] border-b border-[var(--border)] whitespace-nowrap"
                  >
                    {renderInline(cell, `${key}-th-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={`${key}-tr-${ri}`} className="border-b last:border-b-0 border-[var(--border)]">
                  {row.map((cell, ci) => (
                    <td key={`${key}-td-${ri}-${ci}`} className="px-3 py-2 text-[var(--text-muted)]">
                      {renderInline(cell, `${key}-td-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )

    case 'hr':
      return <hr key={key} className="border-t border-[var(--border)] my-1" />

    default:
      return null
  }
}

export function ChatMessageContent({ content, compact = false }) {
  const sections = groupSections(parseBlocks(content))

  if (sections.length === 0) {
    return null
  }

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {sections.map((section, idx) => {
        const key = `sec-${idx}`
        if (section.type === 'callout') {
          const isDanger = section.tone === 'danger'
          const Icon = isDanger ? AlertTriangle : HelpCircle
          return (
            <div
              key={key}
              className={`rounded-xl border p-3 sm:p-3.5 space-y-2.5 ${
                isDanger
                  ? 'bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.24)]'
                  : 'bg-[var(--surface-muted)] border-[var(--border)]'
              }`}
            >
              <div
                className={`flex items-center gap-2 font-display font-semibold ${
                  compact ? 'text-[12.5px]' : 'text-[13.5px]'
                } ${isDanger ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isDanger ? 'text-[var(--danger)]' : 'text-[var(--accent)]'
                  }`}
                />
                <span>{renderInline(section.title, `${key}-t`)}</span>
              </div>
              <div className="space-y-2">
                {section.children.map((child, ci) => renderBlock(child, `${key}-c-${ci}`, compact))}
              </div>
            </div>
          )
        }
        return renderBlock(section, key, compact)
      })}
    </div>
  )
}
