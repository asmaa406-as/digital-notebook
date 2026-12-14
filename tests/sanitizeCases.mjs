// Unsafe inputs for the HTML sanitizer. Each check receives a DOM element holding the
// sanitized output and returns '' when it passes, or a message when it fails.
// The same cases run in Node (jsdom) and, by hand, in a real browser.

const BANNED_TAGS = 'script, iframe, object, embed, svg, math, style, link, meta, form, input, button, textarea, img, video, audio, base, template'

// Rules that must hold for EVERY input.
export function invariants(root) {
  const banned = root.querySelector(BANNED_TAGS)
  if (banned) return `forbidden element <${banned.tagName.toLowerCase()}> survived`
  for (const el of root.querySelectorAll('*')) {
    for (const attr of el.attributes) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
        return `forbidden attribute "${attr.name}" on <${el.tagName.toLowerCase()}>`
      }
      if (name !== 'href' && name !== 'target' && name !== 'rel') {
        return `unexpected attribute "${attr.name}" on <${el.tagName.toLowerCase()}>`
      }
    }
  }
  for (const a of root.querySelectorAll('a[href]')) {
    if (!/^https?:\/\//i.test(a.getAttribute('href'))) {
      return `link with unsafe href: ${a.getAttribute('href')}`
    }
    if (a.getAttribute('target') !== '_blank' || !/noopener/.test(a.getAttribute('rel') || '')) {
      return 'link is missing target="_blank" rel="noopener noreferrer"'
    }
  }
  return ''
}

const noHref = (root) =>
  root.querySelector('a[href]') ? 'link kept a dangerous href' : ''

export const cases = [
  {
    name: 'removes <script> but keeps surrounding text',
    input: '<p>hi</p><script>alert(1)</script>',
    check: (root) => (root.textContent.includes('hi') ? '' : 'text was lost'),
  },
  { name: 'removes <img onerror>', input: '<img src=x onerror=alert(1)>', check: () => '' },
  { name: 'strips javascript: links', input: '<a href="javascript:alert(1)">click</a>', check: noHref },
  { name: 'strips obfuscated javascript: links', input: '<a href="  JaVaScRiPt:alert(1)">x</a>', check: noHref },
  { name: 'strips javascript: links split by an entity', input: '<a href="java&#x09;script:alert(1)">x</a>', check: noHref },
  {
    name: 'strips data: links',
    input: '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
    check: noHref,
  },
  { name: 'strips relative links', input: '<a href="/admin">x</a>', check: noHref },
  { name: 'strips protocol-relative links', input: '<a href="//evil.example/x">x</a>', check: noHref },
  { name: 'strips links with spaces in the host', input: '<a href="https://exa mple.com">x</a>', check: noHref },
  { name: 'removes inline event handlers', input: '<p onclick="alert(1)" onmouseover="x()">t</p>', check: () => '' },
  { name: 'removes <svg onload>', input: '<svg onload=alert(1)><circle/></svg>', check: () => '' },
  {
    name: 'removes iframe, object and embed',
    input: '<iframe src="https://evil.example"></iframe><object data="x"></object><embed src="x">',
    check: () => '',
  },
  {
    name: 'removes <style> and <link>',
    input: '<style>*{background:url(javascript:alert(1))}</style><link rel="stylesheet" href="x">',
    check: () => '',
  },
  {
    name: 'removes forms and inputs',
    input: '<form action="https://evil.example"><input name="x"><button>go</button></form>',
    check: () => '',
  },
  {
    name: 'survives a known mutation-XSS vector',
    input:
      '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
    check: () => '',
  },
  {
    name: 'keeps a normal link and hardens it',
    input: '<a href="https://example.com/a" onclick="x()" style="color:red">ok</a>',
    check: (root) => {
      const a = root.querySelector('a')
      if (!a || a.getAttribute('href') !== 'https://example.com/a') return 'good link was changed or lost'
      return a.textContent === 'ok' ? '' : 'link text was lost'
    },
  },
  {
    name: 'overrides target and rel set by the author',
    input: '<a href="https://example.com" target="_self" rel="opener">x</a>',
    check: (root) => {
      const a = root.querySelector('a')
      if (a.getAttribute('target') !== '_blank') return 'target was not forced to _blank'
      return a.getAttribute('rel') === 'noopener noreferrer' ? '' : 'rel was not forced'
    },
  },
  {
    name: 'normalizes the link address',
    input: '<a href="HTTPS://EXAMPLE.COM">x</a>',
    check: (root) =>
      root.querySelector('a')?.getAttribute('href') === 'https://example.com/' ? '' : 'href was not normalized',
  },
  {
    name: 'keeps the supported formatting',
    input: '<h2>T</h2><p><strong>b</strong> <em>i</em></p><ul><li>x</li></ul><ol><li>y</li></ol>',
    check: (root) =>
      ['h2', 'strong', 'em', 'ul > li', 'ol > li'].every((sel) => root.querySelector(sel))
        ? ''
        : 'supported formatting was removed',
  },
  {
    name: 'drops unsupported formatting but keeps the text',
    input: '<u>under</u><s>strike</s><blockquote>quote</blockquote>',
    check: (root) => {
      if (root.querySelector('u, s, blockquote')) return 'unsupported tag survived'
      return ['under', 'strike', 'quote'].every((w) => root.textContent.includes(w)) ? '' : 'text was lost'
    },
  },
  {
    name: 'removes class, id, data and style attributes',
    input: '<p class="x" id="y" data-a="1" style="color:red">t</p>',
    check: (root) => (root.querySelector('p')?.attributes.length === 0 ? '' : 'attributes survived'),
  },
]
