import { useId, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { sanitizeRichText } from '../../services/sanitize.js'
import { safeHttpUrl } from '../../services/urlUtils.js'

// Only what the notebook supports: bold, italic, two heading levels, lists, links.
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      autolink: false,
      defaultProtocol: 'https',
      isAllowedUri: (url) => safeHttpUrl(url, { allowBare: false }) !== null,
    },
  }),
]

function Tool({ label, active = false, onClick }) {
  return (
    <button
      type="button"
      className={'tool' + (active ? ' tool--active' : '')}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()} // keep the text selection
      onClick={onClick}
    >
      {label}
    </button>
  )
}

export default function TextBlockEditor({ html, onChange }) {
  const id = useId()
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState('')

  const editor = useEditor({
    extensions,
    content: sanitizeRichText(html),
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { dir: 'rtl', class: 'rich rich--editing', 'aria-label': 'نص' },
    },
    onUpdate: ({ editor: ed }) => onChange(sanitizeRichText(ed.getHTML())),
  })

  if (!editor) return null

  function openLinkForm() {
    setLinkUrl(editor.getAttributes('link').href ?? '')
    setLinkError('')
    setLinkOpen(true)
  }

  function closeLinkForm() {
    setLinkOpen(false)
    setLinkError('')
    editor.commands.focus()
  }

  function applyLink() {
    const href = safeHttpUrl(linkUrl)
    if (!href) {
      setLinkError('اكتبي رابط صحيح يبدأ بـ http أو https.')
      return
    }
    if (editor.state.selection.empty && !editor.isActive('link')) {
      setLinkError('حددي النص اللي عايزة تحطي عليه الرابط الأول.')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    closeLinkForm()
  }

  function removeLink() {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    closeLinkForm()
  }

  return (
    <div>
      <div className="rich-toolbar" role="toolbar" aria-label="تنسيق النص">
        <Tool
          label="عريض"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <Tool
          label="مائل"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <Tool
          label="عنوان"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        />
        <Tool
          label="عنوان فرعي"
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        />
        <Tool
          label="قائمة نقطية"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <Tool
          label="قائمة مرقمة"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <Tool label="رابط" active={editor.isActive('link')} onClick={openLinkForm} />
      </div>

      {linkOpen && (
        <div className="linkform">
          <label className="field__label" htmlFor={`${id}-url`}>
            الرابط
          </label>
          <input
            id={`${id}-url`}
            className="field__input field__input--ltr"
            type="text"
            inputMode="url"
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
          {linkError && (
            <p className="form-error" role="alert">
              {linkError}
            </p>
          )}
          <div className="form-buttons">
            <button className="btn btn--small btn--primary" type="button" onClick={applyLink}>
              تطبيق
            </button>
            {editor.isActive('link') && (
              <button className="btn btn--small" type="button" onClick={removeLink}>
                إزالة الرابط
              </button>
            )}
            <button className="btn btn--small" type="button" onClick={closeLinkForm}>
              إلغاء
            </button>
          </div>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  )
}
