import * as cheerio from 'cheerio'

const CHORD_REGEX = /^[A-G][#b]?(?:m|min|maj|dim|aug|sus[24]?|add\d+|M)?(?:\d+)?(?:b\d+)?(?:\([^)]*\))?(?:\/[A-G][#b]?)?$/

const BLOCKED_DOMAINS = ['youtube.com', 'spotify.com', 'apple.com', 'amazon.com', 'youtu.be']

function isBlockedUrl(url: string): boolean {
  return BLOCKED_DOMAINS.some(d => url.includes(d))
}

function extractChordsFromText(text: string): string[] {
  const chords: string[] = []
  const seen = new Set<string>()
  // Split on whitespace/newlines/punctuation but keep chord tokens
  const tokens = text.split(/[\s,|/\\\[\]()]+/)
  for (const token of tokens) {
    const t = token.trim()
    if (t && CHORD_REGEX.test(t) && t.length >= 1 && t.length <= 8) {
      chords.push(t)
    }
  }
  // Return full progression (with repeats), not unique set
  return chords
}

function isChordLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean)
  if (tokens.length < 2) return false
  const chordTokens = tokens.filter(t => CHORD_REGEX.test(t))
  return chordTokens.length / tokens.length > 0.5
}

function extractProgressionFromLines(text: string): string[] {
  const lines = text.split('\n')
  const chords: string[] = []
  for (const line of lines) {
    if (isChordLine(line)) {
      const lineChords = extractChordsFromText(line)
      chords.push(...lineChords)
    }
  }
  return chords
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    })
    return resp
  } finally {
    clearTimeout(timer)
  }
}

async function parseUltimateGuitar(html: string): Promise<string[]> {
  const $ = cheerio.load(html)

  // Method 1: bracket notation [C], [Am], etc.
  const bracketChords: string[] = []
  const fullText = $.text()
  const bracketMatches = fullText.matchAll(/\[([A-G][#b]?[^\]]*)\]/g)
  for (const m of bracketMatches) {
    const candidate = m[1].trim()
    if (CHORD_REGEX.test(candidate) && candidate.length <= 8) {
      bracketChords.push(candidate)
    }
  }
  if (bracketChords.length >= 4) return bracketChords

  // Method 2: look for data-content JSON
  const storeScript = $('script').filter((_, el) => {
    const content = $(el).html() || ''
    return content.includes('"chords"') || content.includes('"tab_view"')
  }).first().html()

  if (storeScript) {
    const jsonMatch = storeScript.match(/window\.UGAPP\.store\.page\s*=\s*(\{.+\});?\s*$/)
    if (jsonMatch) {
      try {
        const data = JSON.parse(jsonMatch[1])
        const tabContent = data?.data?.tab_view?.wiki_tab?.content || ''
        return extractChordsFromText(tabContent)
      } catch {
        // ignore
      }
    }
  }

  // Method 3: pre/span elements
  const preText = $('pre, .chord, [class*="chord"]').text()
  const preChords = extractChordsFromText(preText)
  if (preChords.length >= 4) return preChords

  return extractProgressionFromLines(fullText)
}

async function parseChordie(html: string): Promise<string[]> {
  const $ = cheerio.load(html)
  const chords: string[] = []
  $('.chord, [class*="chord"]').each((_, el) => {
    const text = $(el).text().trim()
    if (text && CHORD_REGEX.test(text) && text.length <= 8) {
      chords.push(text)
    }
  })
  if (chords.length >= 4) return chords
  return extractProgressionFromLines($.text())
}

async function parseGenericChordPage(html: string): Promise<string[]> {
  const $ = cheerio.load(html)
  // Remove nav, header, footer, scripts, styles
  $('nav, header, footer, script, style, [class*="ad"], [class*="advertisement"]').remove()
  const text = $.text()
  const chords = extractProgressionFromLines(text)
  if (chords.length >= 4) return chords
  // Last resort: all chord-like tokens
  return extractChordsFromText(text)
}

async function scrapeUrl(url: string): Promise<string[] | null> {
  try {
    const resp = await fetchWithTimeout(url, 8000)
    if (!resp.ok) return null
    const html = await resp.text()

    if (url.includes('ultimate-guitar.com')) {
      return await parseUltimateGuitar(html)
    } else if (url.includes('chordie.com')) {
      return await parseChordie(html)
    } else {
      return await parseGenericChordPage(html)
    }
  } catch {
    return null
  }
}

export async function scrapeChords(
  song: string,
  artist: string,
): Promise<{ chords: string[]; source: string; error?: string }> {
  const query = `${artist} ${song} chords`.trim()
  const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`

  let searchHtml: string
  try {
    const resp = await fetchWithTimeout(searchUrl, 8000)
    if (!resp.ok) {
      return { chords: [], source: '', error: 'Search request failed' }
    }
    searchHtml = await resp.text()
  } catch (err) {
    return { chords: [], source: '', error: `Search failed: ${String(err)}` }
  }

  const $ = cheerio.load(searchHtml)
  const urls: string[] = []

  // Extract result URLs from DuckDuckGo HTML
  $('.result__url, .result__a, a.result__a').each((_, el) => {
    const href = $(el).attr('href') || ''
    // DuckDuckGo wraps URLs in redirect links
    const uddgMatch = href.match(/uddg=([^&]+)/)
    if (uddgMatch) {
      try {
        const decoded = decodeURIComponent(uddgMatch[1])
        if (!isBlockedUrl(decoded)) urls.push(decoded)
      } catch { /* ignore */ }
    } else if (href.startsWith('http') && !isBlockedUrl(href)) {
      urls.push(href)
    }
  })

  // Also try text that looks like URLs
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || ''
    const uddgMatch = href.match(/uddg=([^&]+)/)
    if (uddgMatch) {
      try {
        const decoded = decodeURIComponent(uddgMatch[1])
        if (!isBlockedUrl(decoded) && !urls.includes(decoded)) urls.push(decoded)
      } catch { /* ignore */ }
    }
  })

  const topUrls = urls.slice(0, 5)

  for (const url of topUrls) {
    const chords = await scrapeUrl(url)
    if (chords && chords.length >= 4) {
      return { chords, source: url }
    }
  }

  return {
    chords: [],
    source: '',
    error: 'Could not find chord charts. Try typing chords manually.',
  }
}
