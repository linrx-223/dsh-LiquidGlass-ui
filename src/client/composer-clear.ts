/**
 * GlassInput's clear droplet, adapted to DSH's composer (a Lexical
 * contenteditable, not a native <input>).
 *
 * The droplet is injected as a plain DOM button inside the composer's
 * trailing row, just left of the send key, and only appears while the draft
 * has text (same fade / scale / blur entrance as the reference GlassInput,
 * driven by `data-on` in global-ui.module.css). Clicking clears the draft
 * through a real selection + `execCommand('delete')`, which Lexical observes
 * exactly like a user deleting the text — no host internals are touched.
 */

/** Poll cadence (matches the thinking-orb enhancer; cheap querySelector scan). */
const POLL_MS = 160

function labels(): { clear: string } {
  const lang = (document.documentElement.lang || navigator.language || 'zh').toLowerCase()
  return lang.startsWith('zh') ? { clear: '清空输入' } : { clear: 'Clear input' }
}

/** Draft text without zero-width placeholder characters. */
function draftText(editor: HTMLElement): string {
  return (editor.textContent ?? '').replace(/\u200b/g, '').trim()
}

/** Minimal face of the Lexical editor instance Lexical itself attaches to its root. */
interface LexicalLike {
  update?: (fn: () => void) => void
  getEditorState?: () => { _nodeMap?: Map<string, unknown> } | undefined
  _nodes?: Map<string, { klass?: new () => unknown }>
}

interface LexicalRoot {
  clear?: () => void
  append?: (node: unknown) => void
}

/**
 * Empty the draft through the Lexical instance attached to the contenteditable
 * (`__lexicalEditor`). execCommand writes straight to the DOM and Lexical's
 * reconciler immediately restores its own state, so the editor's own update
 * API is the reliable path; it also keeps the draft machine (placeholder,
 * send-button enablement) in sync. Returns false when unavailable.
 */
function clearWithLexical(editor: HTMLElement): boolean {
  const lexical = (editor as unknown as { __lexicalEditor?: LexicalLike }).__lexicalEditor
  if (lexical === undefined || typeof lexical.update !== 'function' || typeof lexical.getEditorState !== 'function') return false
  try {
    lexical.update(() => {
      const root = lexical.getEditorState?.()?._nodeMap?.get('root') as LexicalRoot | undefined
      if (typeof root?.clear !== 'function' || typeof root.append !== 'function') return
      root.clear()
      // Lexical requires the root to hold at least one block element.
      const Paragraph = lexical._nodes?.get('paragraph')?.klass
      if (typeof Paragraph === 'function') root.append(new Paragraph())
    })
    return draftText(editor) === ''
  } catch {
    return false
  }
}

/**
 * Empty one contenteditable draft: Lexical's update API first, browser editing
 * commands as a fallback (plain contenteditable / tests).
 * @param editor - the composer's contenteditable element.
 * @returns whether the visible draft is empty afterwards.
 */
export function clearDraft(editor: HTMLElement): boolean {
  editor.focus({ preventScroll: true })
  if (clearWithLexical(editor)) {
    editor.focus({ preventScroll: true })
    return true
  }
  const selection = window.getSelection()
  if (selection === null) return false
  const range = document.createRange()
  range.selectNodeContents(editor)
  selection.removeAllRanges()
  selection.addRange(range)
  try {
    document.execCommand('delete')
  } catch {
    /* execCommand is deprecated; used only as a fallback outside Lexical. */
  }
  // Some editors keep an empty paragraph behind: fall back to a full select-all delete.
  if (draftText(editor) !== '') {
    try {
      document.execCommand('selectAll', false)
      document.execCommand('delete')
    } catch {
      /* give up; the next sync pass reflects whatever the editor kept */
    }
  }
  editor.focus({ preventScroll: true })
  return draftText(editor) === ''
}

function createButton(): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('data-dsu-clear', '')
  button.setAttribute('aria-hidden', 'true')
  button.tabIndex = -1
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>'
  // Keep the caret in the editor while clicking (like the host's keepFocus).
  button.addEventListener('mousedown', (event) => { event.preventDefault() })
  button.addEventListener('click', () => {
    const card = button.closest('[data-composer-card]')
    if (card === null) return
    const editor = card.querySelector<HTMLElement>('[contenteditable="true"][role="textbox"]')
    if (editor === null) return
    clearDraft(editor)
    syncCard(card)
  })
  return button
}

/**
 * Sync one composer card: make sure the droplet exists in the right place and
 * matches the current draft emptiness.
 * @param card - the `[data-composer-card]` element.
 */
function syncCard(card: Element): void {
  const primary = card.querySelector<HTMLButtonElement>("button[class*='_primary']")
  const trailing = primary?.parentElement ?? card.querySelector<HTMLElement>("[class*='_trailing']")
  if (trailing === null || trailing === undefined) return
  let button = card.querySelector<HTMLButtonElement>('button[data-dsu-clear]')
  if (button === null) button = createButton()
  if (button.parentElement !== trailing || (primary !== null && button.nextElementSibling !== primary)) {
    if (primary !== null && primary.parentElement === trailing) trailing.insertBefore(button, primary)
    else trailing.append(button)
  }
  const { clear } = labels()
  if (button.getAttribute('aria-label') !== clear) {
    button.setAttribute('aria-label', clear)
    button.title = clear
  }
  const editor = card.querySelector<HTMLElement>('[contenteditable="true"][role="textbox"]')
  const filled = editor !== null && draftText(editor) !== ''
  const on = filled ? '1' : '0'
  if (button.dataset.on !== on) button.dataset.on = on
  button.tabIndex = filled ? 0 : -1
  button.setAttribute('aria-hidden', filled ? 'false' : 'true')
}

/**
 * Install the composer clear droplet. Returns a disposer.
 * @returns disposer that removes every injected droplet.
 */
export function installComposerClear(): () => void {
  let disposed = false
  const sync = (): void => {
    if (disposed) return
    for (const card of document.querySelectorAll('[data-composer-card]')) syncCard(card)
    // Drop droplets whose composer card disappeared.
    for (const orphan of document.querySelectorAll('button[data-dsu-clear]')) {
      if (!orphan.closest('[data-composer-card]')) orphan.remove()
    }
  }
  const timer = setInterval(sync, POLL_MS)
  sync()
  return () => {
    disposed = true
    clearInterval(timer)
    for (const button of document.querySelectorAll('button[data-dsu-clear]')) button.remove()
  }
}
